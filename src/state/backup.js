/**
 * 자동 백업 (예전 모습으로 되돌리기)
 *
 * ▸ 원래 저장소(StudentPortfolioBuilderDB_v2)와 따로 떨어진 저장소에 보관합니다.
 *   원래 저장소의 구조·버전은 전혀 바꾸지 않습니다.
 * ▸ 언제 백업하나요?
 *   - 앱을 열었을 때, 고치는 동안 5분마다(바뀐 게 있을 때만)
 *   - 지우거나 통째로 바꾸기 직전(활동 지우기, 사진·파일 빼기, 예시 불러오기, 비우기, 포트폴리오 지우기, 되돌리기)
 * ▸ 같은 사진은 한 번만 보관하고 여러 백업이 함께 씁니다.
 * ▸ 포트폴리오마다 최근 6개 + 그 전은 하루에 1개씩, 모두 14개까지 남깁니다.
 * ▸ 백업이 실패해도 원래 저장에는 아무 영향이 없습니다(조용히 넘어감).
 *
 * IndexedDB 구조 (DB: StudentPortfolioBackupDB, version 1)
 *   snaps   자동 번호 → { id, pid, at, reason, name, title, works, media, bytes, sig, partial, blobKeys[] }  (목록용 가벼운 정보)
 *   data    같은 번호 → { state: 글 정보(사진 데이터 뺀 것), media: { 미디어id: blobKey } }
 *   blobs   blobKey   → Blob 또는 data URL 문자열
 */
import { walkMedia, hasData, stripState, mediaBytes } from '../media/model.js';

const DB_NAME = 'StudentPortfolioBackupDB';
const DB_VERSION = 1;
const SNAPS = 'snaps';
const DATA = 'data';
const BLOBS = 'blobs';
const KEEP_RECENT = 6;
const KEEP_MAX = 14;
const ROOM_RATIO = 0.6; // 브라우저 저장 공간의 60%를 넘기면 사진은 새로 백업하지 않음(원래 저장 공간 보호)

export const AUTO_BACKUP_EVERY_MS = 5 * 60 * 1000;

export const BACKUP_REASONS = {
  open: '앱을 열었을 때',
  auto: '자동 백업',
  'before-sample': '예시 불러오기 전',
  'before-reset': '비우기 전',
  'before-import': '파일 열기 전',
  'before-delete-work': '활동 지우기 전',
  'before-remove-media': '사진·파일 빼기 전',
  'before-delete-portfolio': '포트폴리오 지우기 전',
  'before-restore': '되돌리기 전'
};

function req(r) {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('백업이 취소되었습니다.'));
  });
}

/** 짧은 지문(같은 내용이면 같은 값) */
function fingerprint(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${(h >>> 0).toString(36)}.${text.length.toString(36)}`;
}

const blobKey = (m) => `${m.id}|${mediaBytes(m)}`;

/** 백업할 만한 내용이 있는지(예시나 완전히 빈 포트폴리오는 백업하지 않음) */
export function worthBackingUp(state) {
  if (!state || state.isSample) return false;
  const p = state.profile || {};
  return Boolean(state.works?.length || p.studentName?.trim() || p.introduction?.trim() || p.portfolioTitle?.trim());
}

class BackupStore {
  constructor() {
    this.db = null;
    this.ready = null;
    this.queue = Promise.resolve();
    this.lastSig = new Map(); // pid → 가장 최근 백업의 지문
    this.lastAt = new Map(); // pid → 가장 최근 백업 시각
    this.listeners = new Set();
  }

  init() {
    if (this.ready) return this.ready;
    this.ready = (async () => {
      try {
        if (typeof indexedDB === 'undefined') return false;
        this.db = await new Promise((resolve, reject) => {
          const r = indexedDB.open(DB_NAME, DB_VERSION);
          r.onupgradeneeded = () => {
            const db = r.result;
            if (!db.objectStoreNames.contains(SNAPS)) db.createObjectStore(SNAPS, { keyPath: 'id', autoIncrement: true });
            if (!db.objectStoreNames.contains(DATA)) db.createObjectStore(DATA);
            if (!db.objectStoreNames.contains(BLOBS)) db.createObjectStore(BLOBS);
          };
          r.onsuccess = () => {
            r.result.onversionchange = () => r.result.close();
            resolve(r.result);
          };
          r.onerror = () => reject(r.error);
          r.onblocked = () => reject(new Error('백업 저장소를 열 수 없어요.'));
        });
        const metas = await this.list();
        metas.forEach((m) => {
          if (!this.lastAt.has(m.pid)) {
            this.lastAt.set(m.pid, m.at);
            this.lastSig.set(m.pid, m.sig);
          }
        });
        return true;
      } catch (err) {
        console.warn('자동 백업을 쓸 수 없어요(저장은 그대로 됩니다):', err);
        this.db = null;
        return false;
      }
    })();
    return this.ready;
  }

  available() {
    return Boolean(this.db);
  }

  /** 백업 목록이 바뀌면 알림 */
  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  lastBackupAt(pid) {
    return this.lastAt.get(pid) || 0;
  }

  /**
   * 지금 모습을 백업합니다. 글 정보는 바로 복사해 두므로, 이어서 내용을 바꿔도 '바꾸기 전' 모습이 남습니다.
   * @param {{ force?: boolean }} opts force: 같은 내용이어도 새로 남김(쓰지 않음, 시험용)
   * @returns {Promise<boolean>} 새 백업을 만들었는지
   */
  capture(pid, state, reason = 'auto', { force = false } = {}) {
    if (!pid || !worthBackingUp(state)) return Promise.resolve(false);
    let light;
    let json;
    try {
      json = JSON.stringify({ ...stripState(state), isSample: false });
      light = JSON.parse(json);
    } catch (err) {
      console.warn('백업 준비 실패:', err);
      return Promise.resolve(false);
    }
    const sig = fingerprint(json);
    const refs = [];
    walkMedia(state, (m) => {
      if (hasData(m)) refs.push({ id: m.id, key: blobKey(m), data: m.blob || m.dataUrl, bytes: mediaBytes(m) });
    });
    const meta = {
      pid,
      at: Date.now(),
      reason,
      name: String(state.profile?.studentName || ''),
      title: String(state.profile?.portfolioTitle || ''),
      works: state.works?.length || 0,
      media: refs.length,
      bytes: refs.reduce((n, r) => n + r.bytes, 0),
      sig
    };
    const job = this.queue.then(async () => {
      if (!(await this.init())) return false;
      if (!force && this.lastSig.get(pid) === sig) return false; // 지난 백업과 똑같음
      return this.write(meta, light, refs);
    });
    this.queue = job.catch((err) => {
      console.warn('자동 백업 실패(저장은 그대로 됩니다):', err);
      return false;
    });
    return this.queue;
  }

  async roomFor(bytes) {
    try {
      const est = await navigator.storage?.estimate?.();
      if (!est || !est.quota) return true;
      return (est.usage || 0) + bytes < est.quota * ROOM_RATIO;
    } catch {
      return true;
    }
  }

  async write(meta, light, refs) {
    // 아직 보관하지 않은 사진만 새로 넣습니다.
    const check = this.db.transaction(BLOBS, 'readonly').objectStore(BLOBS);
    const have = await Promise.all(refs.map((r) => req(check.count(r.key)).then((n) => n > 0)));
    const missing = refs.filter((_, i) => !have[i]);
    const unique = [...new Map(missing.map((r) => [r.key, r])).values()];
    const newBytes = unique.reduce((n, r) => n + r.bytes, 0);
    const withBlobs = !unique.length || (await this.roomFor(newBytes));

    const kept = withBlobs ? refs : refs.filter((_, i) => have[i]);
    const record = { ...meta, partial: kept.length < refs.length, blobKeys: [...new Set(kept.map((r) => r.key))] };
    const mediaMap = {};
    kept.forEach((r) => (mediaMap[r.id] = r.key));

    const tx = this.db.transaction([SNAPS, DATA, BLOBS], 'readwrite');
    if (withBlobs) unique.forEach((r) => tx.objectStore(BLOBS).put(r.data, r.key));
    const idReq = tx.objectStore(SNAPS).add(record);
    idReq.onsuccess = () => tx.objectStore(DATA).put({ state: light, media: mediaMap }, idReq.result);
    await txDone(tx);

    this.lastSig.set(meta.pid, meta.sig);
    this.lastAt.set(meta.pid, meta.at);
    await this.prune(meta.pid).catch((err) => console.warn('오래된 백업 정리 실패:', err));
    this.listeners.forEach((fn) => fn());
    return true;
  }

  /** 백업 목록(최근 것부터). 사진 데이터는 읽지 않아 가볍습니다. */
  async list(pid) {
    if (!this.db) return [];
    const all = await req(this.db.transaction(SNAPS, 'readonly').objectStore(SNAPS).getAll());
    return all.filter((m) => !pid || m.pid === pid).sort((a, b) => b.at - a.at);
  }

  /** 포트폴리오마다 최근 6개 + 그 전은 하루 1개씩, 모두 14개까지 남기고 정리 */
  async prune(pid) {
    const metas = await this.list(pid);
    const keep = new Set();
    const days = new Set();
    metas.forEach((m, i) => {
      const day = new Date(m.at).toDateString();
      if (i < KEEP_RECENT) {
        keep.add(m.id);
        days.add(day);
      } else if (keep.size < KEEP_MAX && !days.has(day)) {
        keep.add(m.id);
        days.add(day);
      }
    });
    const drop = metas.filter((m) => !keep.has(m.id));
    if (!drop.length) return;
    const tx = this.db.transaction([SNAPS, DATA], 'readwrite');
    drop.forEach((m) => {
      tx.objectStore(SNAPS).delete(m.id);
      tx.objectStore(DATA).delete(m.id);
    });
    await txDone(tx);
    await this.collectGarbage();
  }

  /** 어떤 백업도 쓰지 않는 사진 정리 */
  async collectGarbage() {
    const metas = await this.list();
    const used = new Set(metas.flatMap((m) => m.blobKeys || []));
    const keys = await req(this.db.transaction(BLOBS, 'readonly').objectStore(BLOBS).getAllKeys());
    const unused = keys.filter((k) => !used.has(k));
    if (!unused.length) return;
    const tx = this.db.transaction(BLOBS, 'readwrite');
    unused.forEach((k) => tx.objectStore(BLOBS).delete(k));
    await txDone(tx);
  }

  /**
   * 백업 하나를 읽어 포트폴리오 상태로 돌려줍니다(사진 데이터 포함).
   * 백업에 없는 사진(저장 공간이 모자라 건너뛴 것)은 빈 채로 두고, 부른 쪽에서 지금 데이터로 채웁니다.
   */
  async read(snapId) {
    if (!(await this.init())) return null;
    const tx = this.db.transaction([SNAPS, DATA, BLOBS], 'readonly');
    const meta = await req(tx.objectStore(SNAPS).get(snapId));
    const data = await req(tx.objectStore(DATA).get(snapId));
    if (!meta || !data || !data.state) return null;
    const state = data.state;
    const blobs = tx.objectStore(BLOBS);
    const jobs = [];
    walkMedia(state, (m) => {
      const key = data.media?.[m.id];
      if (!key) return;
      jobs.push(
        req(blobs.get(key)).then((v) => {
          if (typeof v === 'string') m.dataUrl = v;
          else if (v) m.blob = v;
        })
      );
    });
    await Promise.all(jobs);
    return { meta, state };
  }
}

export const backupStore = new BackupStore();
