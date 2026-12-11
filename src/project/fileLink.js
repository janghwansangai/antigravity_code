/**
 * 💾 내 컴퓨터 파일에 저절로 저장 — 포트폴리오마다 ‘저장할 파일’ 위치를 기억합니다.
 *
 * ▸ 크롬·엣지·웨일(컴퓨터)에 있는 기능(File System Access API)만 씁니다. 없는 브라우저에서는 아무것도 하지 않습니다.
 * ▸ 파일 위치(FileSystemFileHandle)는 따로 떨어진 작은 저장소에 기억 → 브라우저를 껐다 켜도 이어집니다.
 *   원래 저장소(StudentPortfolioBuilderDB_v2)와 백업 저장소(StudentPortfolioBackupDB)는 건드리지 않습니다.
 *
 *   IndexedDB: StudentPortfolioFileLinkDB (version 1)
 *     links   포트폴리오 id → { handle, name, fileTime, writtenAt, source }
 *       fileTime   우리가 마지막으로 쓰거나 연 때의 파일 ‘수정한 시각’ (다른 곳에서 고쳤는지 알아보는 데 씀)
 *       writtenAt  우리가 마지막으로 쓴 시각 (0이면 아직 한 번도 안 씀)
 *       source     'saved'(저장할 곳을 골라 저장) · 'opened'(📂 열기로 연 파일)
 *
 * ▸ 브라우저를 다시 열면 ‘쓰기 허락’이 풀려 있을 수 있어요 → 학생이 버튼을 한 번 눌러 다시 허락합니다.
 * ▸ 덮어쓰기 전에 그 파일이 다른 곳(집 컴퓨터 등)에서 더 나중에 고쳐졌는지 확인 → 그랬으면 쓰지 않고 멈춥니다.
 * ▸ 이 저장소가 고장 나도 포트폴리오 저장에는 아무 영향이 없습니다(조용히 넘어감).
 */
const DB_NAME = 'StudentPortfolioFileLinkDB';
const STORE = 'links';
const SAME_TIME_MS = 2000; // USB(FAT) 같은 곳은 시각을 2초 단위로 적어서 이만큼은 같은 때로 봄

/** 포트폴리오 id → { handle, name, fileTime, writtenAt, source, granted } */
const links = new Map();

export function fileSaveSupported() {
  return typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';
}

export function fileOpenSupported() {
  return typeof window !== 'undefined' && typeof window.showOpenFilePicker === 'function';
}

/* ---------------- 작은 저장소 ---------------- */
let dbPromise = null;
function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const r = indexedDB.open(DB_NAME, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE);
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => resolve(null);
        r.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

async function withStore(mode, fn) {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, mode);
      const out = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(out instanceof IDBRequest ? (out.result ?? null) : null);
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function record(l) {
  return { handle: l.handle, name: l.name, fileTime: l.fileTime || 0, writtenAt: l.writtenAt || 0, source: l.source || 'saved' };
}

const persist = (pid, l) => withStore('readwrite', (s) => s.put(record(l), pid));
const unpersist = (pid) => withStore('readwrite', (s) => s.delete(pid));
const readRecord = (pid) => withStore('readonly', (s) => s.get(pid));

async function readAll() {
  const out = [];
  await withStore('readonly', (s) => {
    const r = s.openCursor();
    r.onsuccess = () => {
      const c = r.result;
      if (!c) return;
      out.push([c.key, c.value]);
      c.continue();
    };
  });
  return out;
}

/* ---------------- 허락 ---------------- */
async function hasPermission(handle) {
  try {
    return (await handle.queryPermission({ mode: 'readwrite' })) === 'granted';
  } catch {
    return false;
  }
}

/** 앱을 열 때: 기억해 둔 파일 위치를 불러와 지금 쓸 수 있는지(허락) 확인 */
export async function restoreLinks() {
  if (!fileSaveSupported()) return;
  const all = await readAll();
  await Promise.all(
    all.map(async ([pid, v]) => {
      if (!v?.handle || typeof v.handle.createWritable !== 'function') return;
      links.set(String(pid), { ...record(v), granted: await hasPermission(v.handle) });
    })
  );
}

/** 이 포트폴리오의 저장 파일 정보 (없으면 null) */
export function getLink(pid) {
  const l = links.get(pid);
  return l ? { name: l.name, granted: l.granted, source: l.source, writtenAt: l.writtenAt } : null;
}

export function linkHandle(pid) {
  return links.get(pid)?.handle || null;
}

/**
 * 파일을 이 포트폴리오에 연결 (다른 포트폴리오가 같은 파일을 쓰고 있었다면 그쪽 연결은 끊음 → 서로 덮어쓰지 않게)
 * @param {{ granted?: boolean, source?: 'saved'|'opened', fileTime?: number, writtenAt?: number }} info
 */
export async function setLink(pid, handle, info = {}) {
  for (const [other, l] of links) {
    if (other === pid) continue;
    let same = false;
    try {
      same = await l.handle.isSameEntry(handle);
    } catch {
      same = false;
    }
    if (same) await removeLink(other);
  }
  const l = {
    handle,
    name: handle.name,
    fileTime: info.fileTime || 0,
    writtenAt: info.writtenAt || 0,
    source: info.source || 'saved',
    granted: info.granted ?? (await hasPermission(handle))
  };
  links.set(pid, l);
  await persist(pid, l);
}

/** 연결만 끊음(컴퓨터에 있는 파일은 그대로) */
export async function removeLink(pid) {
  links.delete(pid);
  await unpersist(pid);
}

/** 쓰기 허락 다시 받기 — 반드시 학생이 버튼을 누른 그 순간에 불러야 해요 */
export async function askPermission(pid) {
  const l = links.get(pid);
  if (!l) return false;
  let ok = await hasPermission(l.handle);
  if (!ok) {
    try {
      ok = (await l.handle.requestPermission({ mode: 'readwrite' })) === 'granted';
    } catch {
      ok = false;
    }
  }
  l.granted = ok;
  return ok;
}

/** 허락이 풀렸을 때(쓰다가 NotAllowedError 등) */
export function markNotGranted(pid) {
  const l = links.get(pid);
  if (l) l.granted = false;
}

/**
 * 덮어써도 되는지 확인
 * @returns {Promise<null | 'missing' | 'changed'>} null이면 써도 됨
 *   missing: 파일을 찾을 수 없음(USB를 뺐거나 파일을 옮김·지움)
 *   changed: 우리가 쓴 뒤에 다른 곳에서 더 나중에 고쳐짐(집 컴퓨터 등)
 */
export async function checkBeforeWrite(pid) {
  const l = links.get(pid);
  if (!l) return 'missing';
  // 다른 창(탭)에서 같은 파일에 쓴 경우: 저장소의 최신 기록을 기준으로
  const saved = await readRecord(pid);
  if (saved?.fileTime > l.fileTime) {
    l.fileTime = saved.fileTime;
    l.writtenAt = Math.max(l.writtenAt, saved.writtenAt || 0);
  }
  let file;
  try {
    file = await l.handle.getFile();
  } catch {
    return 'missing';
  }
  if (l.fileTime && file.lastModified > l.fileTime + SAME_TIME_MS) return 'changed';
  return null;
}

/** 썼거나 연 뒤: 파일의 ‘수정한 시각’을 기억 */
export async function noteFileTime(pid, { wrote = false, fileTime } = {}) {
  const l = links.get(pid);
  if (!l) return;
  if (fileTime) l.fileTime = fileTime;
  else {
    try {
      l.fileTime = (await l.handle.getFile()).lastModified;
    } catch {
      l.fileTime = Date.now();
    }
  }
  if (wrote) {
    l.writtenAt = Date.now();
    l.source = 'saved';
  }
  await persist(pid, l);
}

/** 연결된 파일 읽기(다른 곳에서 더 나중에 고친 내용을 불러올 때) */
export async function readLinkedFile(pid) {
  const l = links.get(pid);
  if (!l) return null;
  return l.handle.getFile();
}
