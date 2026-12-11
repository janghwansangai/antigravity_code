/**
 * 프로젝트 파일 저장·열기 (.portfolio)
 *
 * 파일 구조(ZIP 형식)
 *   project.json     글·설정 + 각 미디어의 파일 위치(file)
 *   media/<id>.<ext> 사진·동영상·PDF·쪽 그림·썸네일 원본
 *
 * - 크롬·엣지·웨일(컴퓨터)에서는 저장한(또는 📂 열기로 연) 파일 위치를 기억해(fileLink.js),
 *   그다음부터 고친 내용이 그 파일에 저절로 저장됩니다. 브라우저를 껐다 켜도 이어집니다.
 *   다른 브라우저에서는 '내려받기' 폴더에 저장됩니다.
 * - 예전 버전의 작업 백업(.json)도 그대로 열 수 있습니다.
 */
import JSZip from 'jszip';
import { walkMedia, stripState } from '../media/model.js';
import { dataUrlToBlob, safeFileName, triggerBlobDownload } from '../utils/files.js';
import {
  askPermission,
  checkBeforeWrite,
  fileOpenSupported,
  fileSaveSupported,
  getLink,
  linkHandle,
  markNotGranted,
  noteFileTime,
  setLink
} from './fileLink.js';

export const PROJECT_EXT = '.portfolio';
const FORMAT = 'student-portfolio-project';
const PICKER_ID = 'portfolio-project'; // 저장·열기 창이 지난번에 쓴 폴더(USB 등)에서 열리게
const PICKER_TYPES = [{ description: '포트폴리오 프로젝트 파일', accept: { 'application/zip': [PROJECT_EXT] } }];

const EXT_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov'
};

function extOf(blob, name = '') {
  return EXT_BY_MIME[blob.type] || (name.includes('.') ? name.split('.').pop().replace(/[^a-zA-Z0-9]/g, '').slice(0, 5) : '') || 'bin';
}

/** 저장할 ZIP(아직 압축 전) 만들기 */
export function buildProjectZip(state) {
  const zip = new JSZip();
  const files = new Map();
  walkMedia(state, (m) => {
    const blob = m.blob || (m.dataUrl ? dataUrlToBlob(m.dataUrl) : null);
    if (!blob) return;
    const path = `media/${safeFileName(m.id)}.${extOf(blob, m.name)}`;
    files.set(m.id, path);
    // 사진·동영상은 이미 압축돼 있어 다시 압축하지 않음(빠름)
    zip.file(path, blob, { compression: 'STORE' });
  });
  const light = stripState({ ...state, isSample: false });
  walkMedia(light, (m) => {
    if (files.has(m.id)) m.file = files.get(m.id);
  });
  zip.file('project.json', JSON.stringify({ format: FORMAT, version: 2, savedAt: new Date().toISOString(), state: light }, null, 2));
  return zip;
}

export function projectFileName(state) {
  return `${safeFileName(state.profile?.studentName || '나의')}_포트폴리오${PROJECT_EXT}`;
}

export function canSaveInPlace() {
  return fileSaveSupported();
}

export function canOpenInPlace() {
  return fileOpenSupported();
}

async function writeZipToHandle(zip, handle, onProgress) {
  const writable = await handle.createWritable();
  try {
    await new Promise((resolve, reject) => {
      const stream = zip.generateInternalStream({ type: 'uint8array', streamFiles: true });
      let queue = Promise.resolve();
      stream
        .on('data', (chunk, meta) => {
          stream.pause();
          queue = queue.then(() => writable.write(chunk)).then(() => {
            onProgress?.(meta.percent);
            stream.resume();
          }, reject);
        })
        .on('error', reject)
        .on('end', () => queue.then(resolve, reject))
        .resume();
    });
    await writable.close();
  } catch (err) {
    await writable.abort?.().catch(() => {});
    throw err;
  }
}

function writeErrorReason(err) {
  const n = err?.name;
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'denied';
  if (n === 'NotFoundError' || n === 'NotReadableError' || n === 'InvalidStateError') return 'missing';
  return 'error';
}

/**
 * 기억해 둔 파일에 조용히 덮어쓰기(저절로 저장)
 * @param {{ force?: boolean, onProgress?: (percent)=>void }} opts force: 다른 곳에서 고쳤어도 덮어씀(학생이 고른 경우만)
 * @returns {Promise<{ ok: boolean, name?: string, reason?: 'denied'|'missing'|'changed'|'error', error?: Error }>}
 */
export async function writeLinkedFile(state, portfolioId, { force = false, onProgress } = {}) {
  const link = getLink(portfolioId);
  if (!link) return { ok: false, reason: 'missing' };
  if (!link.granted) return { ok: false, reason: 'denied', name: link.name };
  if (!force) {
    const problem = await checkBeforeWrite(portfolioId);
    if (problem) return { ok: false, reason: problem, name: link.name };
  }
  try {
    await writeZipToHandle(buildProjectZip(state), linkHandle(portfolioId), onProgress);
  } catch (err) {
    const reason = writeErrorReason(err);
    if (reason === 'denied') markNotGranted(portfolioId);
    return { ok: false, reason, name: link.name, error: err };
  }
  await noteFileTime(portfolioId, { wrote: true });
  return { ok: true, name: link.name };
}

/**
 * 프로젝트 파일 저장 (학생이 버튼을 눌렀을 때)
 *  - 기억해 둔 파일이 있으면 그 파일에(허락이 풀렸으면 다시 허락받고) 덮어씀
 *  - 파일이 없어졌거나(USB를 뺌) 처음이면 저장할 곳을 고름 → 그 뒤로 저절로 저장
 * @param {{ portfolioId, saveAs?: boolean, force?: boolean, ask?: boolean, onProgress?: (percent)=>void }} opts
 *   ask: 허락이 풀린 파일이면 여기서 다시 허락받음(false: 부르는 쪽에서 이미 물어봄)
 * @returns {Promise<{ name, inPlace, conflict? } | null>} 사용자가 취소하면 null.
 *   conflict: 그 파일이 다른 곳에서 더 나중에 고쳐져 덮어쓰지 않았음(force로 다시 부르면 덮어씀)
 */
export async function saveProjectFile(state, { portfolioId, saveAs = false, force = false, ask = true, onProgress } = {}) {
  if (canSaveInPlace()) {
    const link = getLink(portfolioId);
    if (link && !saveAs && (link.granted || (ask && (await askPermission(portfolioId))))) {
      const r = await writeLinkedFile(state, portfolioId, { force, onProgress });
      if (r.ok) return { name: r.name, inPlace: true };
      if (r.reason === 'changed') return { name: r.name, inPlace: true, conflict: true };
      // 파일을 찾을 수 없거나 쓸 수 없으면 → 저장할 곳을 새로 고름
    }
    let handle = null;
    try {
      handle = await window.showSaveFilePicker({ id: PICKER_ID, suggestedName: projectFileName(state), types: PICKER_TYPES });
    } catch (err) {
      if (err?.name === 'AbortError') return null;
      handle = null; // 지원하지만 막힌 경우(iframe 등) → 내려받기로
    }
    if (handle) {
      await writeZipToHandle(buildProjectZip(state), handle, onProgress);
      await setLink(portfolioId, handle, { granted: true, source: 'saved' });
      await noteFileTime(portfolioId, { wrote: true });
      return { name: handle.name, inPlace: true };
    }
  }
  const blob = await buildProjectZip(state).generateAsync({ type: 'blob', streamFiles: true }, (m) => onProgress?.(m.percent));
  const name = projectFileName(state);
  triggerBlobDownload(blob, name);
  return { name, inPlace: false };
}

/**
 * 📂 열기 창으로 프로젝트 파일 고르기(파일 위치까지 받아 와서, 연 파일에 그대로 저절로 저장할 수 있게)
 * @returns {Promise<{ file: File, handle } | null | 'fallback'>} 취소하면 null, 창을 못 열면 'fallback'(파일 고르기 칸 사용)
 */
export async function pickProjectFile() {
  try {
    const [handle] = await window.showOpenFilePicker({
      id: PICKER_ID,
      multiple: false,
      types: [{ description: '포트폴리오 프로젝트 파일', accept: { 'application/zip': [PROJECT_EXT], 'application/json': ['.json'] } }]
    });
    if (!handle) return null;
    return { handle, file: await handle.getFile() };
  } catch (err) {
    if (err?.name === 'AbortError') return null;
    return 'fallback';
  }
}

/**
 * 프로젝트 파일(.portfolio) 또는 예전 백업(.json) 열기
 * @returns {Promise<object>} 포트폴리오 상태(검사 전 원본)
 */
export async function readProjectFile(file) {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const isZip = head[0] === 0x50 && head[1] === 0x4b; // 'PK'
  if (!isZip) {
    const data = JSON.parse(await file.text());
    if (data?.format === FORMAT && data.state) return data.state;
    return data; // 예전 버전 작업 백업(.json): 사진이 dataUrl로 들어 있음
  }
  const zip = await JSZip.loadAsync(file);
  const json = zip.file('project.json');
  if (!json) {
    // ZIP 내보내기 파일 안의 예전 백업도 받아 줌
    const legacy = zip.file('project-backup.json');
    if (legacy) return JSON.parse(await legacy.async('string'));
    throw new Error('프로젝트 파일이 아니에요.');
  }
  const data = JSON.parse(await json.async('string'));
  const state = data.state || data;
  const jobs = [];
  walkMedia(state, (m) => {
    if (!m.file) return;
    const entry = zip.file(m.file);
    delete m.file;
    if (!entry) return;
    jobs.push(
      entry.async('blob').then((b) => {
        const type = m.mimeType || Object.keys(EXT_BY_MIME).find((k) => entry.name.endsWith(`.${EXT_BY_MIME[k]}`)) || '';
        m.blob = type ? new Blob([b], { type }) : b;
      })
    );
  });
  await Promise.all(jobs);
  return state;
}
