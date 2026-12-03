/**
 * ZIP 내보내기: 웹페이지 + 동영상·첨부파일 폴더
 *
 *   index.html          ← 이것을 열어요. 디자인·사진은 이 파일 안에 다 들어 있어요.
 *   assets/videos/      동영상 원본
 *   assets/files/       PDF·첨부파일 원본
 *
 * 휴대폰의 '파일' 앱에서 연 웹페이지는 옆 폴더의 사진·CSS를 못 읽는 경우가 많아서
 * (안드로이드 content:// 주소, 아이폰 미리보기) 사진·디자인은 index.html 안에 넣습니다.
 * 동영상·첨부파일은 너무 커서 폴더에 따로 둡니다.
 *
 * 갤러리에 올리는 가벼운 ZIP(shareBuild)은 inlineImages:false 로 예전처럼 사진도 폴더에 둡니다.
 * 다시 편집하려면 ZIP이 아니라 '프로젝트 파일(.portfolio)'을 저장해 두세요.
 */
import JSZip from 'jszip';
import { BIG_FILE_NOTE, BIG_VIDEO_NOTE, getPortfolioTemplatesCss } from '../templates/portfolioRenderer.js';
import { buildStandaloneHtml, portfolioFileBaseName } from './htmlExporter.js';
import { blobToDataUrl, dataUrlToBlob, triggerBlobDownload } from '../utils/files.js';
import { walkMedia } from '../media/model.js';

const EXT_BY_MIME = {
  'image/svg+xml': 'svg',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'text/csv': 'csv',
  'text/plain': 'txt',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov'
};

const FOLDER_BY_BUCKET = {
  images: 'photos',
  activityPhotos: 'photos',
  'videos.poster': 'photos',
  videos: 'videos',
  attachments: 'files',
  'attachments.pages': 'pages'
};

// ZIP 안 파일 이름은 영문·숫자로만 만듭니다. (한글 이름은 오래된 Windows 압축 풀기에서 깨져
// 페이지의 링크가 끊길 수 있음) 화면에 보이는 이름은 원래 파일 이름 그대로입니다.
function zipFileName(index, name, mimeType, fallback) {
  const ext = (EXT_BY_MIME[mimeType] || (name.includes('.') ? name.split('.').pop() : 'bin')).replace(/[^a-zA-Z0-9]/g, '') || 'bin';
  const stem = name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || fallback;
  return `${String(index).padStart(3, '0')}_${stem}.${ext.toLowerCase()}`;
}

/** 사진처럼 웹페이지 안에 넣는 것들 (동영상·첨부파일 원본은 폴더에) */
const IMAGE_BUCKETS = new Set(['images', 'activityPhotos', 'videos.poster', 'attachments.pages']);

/**
 * ZIP 파일(Blob) 만들기
 * @param {{ onProgress?: (pct:number)=>void, include?: (m, bucket, blob)=>boolean, notes?: { video?: string, file?: string }, inlineImages?: boolean }} opts
 *   include: false를 돌려준 동영상·첨부파일은 넣지 않음(동영상은 썸네일, 파일은 안내만) — 갤러리 공유용 가벼운 ZIP
 *   inlineImages: true면 디자인(CSS)·사진을 index.html 안에 넣음(휴대폰에서도 열리게)
 */
export async function buildPortfolioZip(state, { onProgress, include = null, notes = {}, inlineImages = false } = {}) {
  const zip = new JSZip();
  const assetMap = {};
  const items = [];
  walkMedia(state, (m, w, bucket) => items.push({ m, bucket }));

  let n = 0;
  for (const { m, bucket } of items) {
    const blob = m.blob || (m.dataUrl ? dataUrlToBlob(m.dataUrl) : null);
    if (!blob) continue;
    if (include && !include(m, bucket, blob)) continue;
    if (inlineImages && IMAGE_BUCKETS.has(bucket)) {
      assetMap[m.id] = m.dataUrl || (await blobToDataUrl(blob));
      continue;
    }
    const folder = FOLDER_BY_BUCKET[bucket] || 'files';
    const name = zipFileName(++n, m.name || '', blob.type || m.mimeType || '', folder.replace(/s$/, ''));
    const path = `assets/${folder}/${name}`;
    zip.file(path, blob, { compression: 'STORE' });
    assetMap[m.id] = path;
  }

  let html;
  if (inlineImages) {
    html = buildStandaloneHtml(state, { assetMap });
  } else {
    zip.file('style.css', getPortfolioTemplatesCss());
    html = buildStandaloneHtml(state, { assetMap, cssHref: 'style.css' });
  }
  if (notes.video) html = html.split(BIG_VIDEO_NOTE).join(notes.video);
  if (notes.file) html = html.split(BIG_FILE_NOTE).join(notes.file);
  zip.file('index.html', html);

  return zip.generateAsync({ type: 'blob', streamFiles: true }, (meta) => onProgress?.(meta.percent));
}

export async function generatePortfolioZip(state, onProgress) {
  const blob = await buildPortfolioZip(state, { onProgress, inlineImages: true });
  const fileName = `${portfolioFileBaseName(state)}.zip`;
  triggerBlobDownload(blob, fileName);
  return fileName;
}
