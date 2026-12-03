/**
 * 📲 앱처럼 설치하기 — 휴대폰 홈 화면·컴퓨터 바탕화면에 아이콘 만들기 (PWA)
 *
 * - 안드로이드 크롬·삼성 인터넷, 컴퓨터 크롬·엣지·웨일: 버튼 한 번 → 설치 창
 * - 아이폰·아이패드: 브라우저가 설치 창을 열어 주지 않아서 ‘공유 → 홈 화면에 추가’ 그림 안내
 * - 카카오톡 같은 앱 안 브라우저: 설치가 안 되고 저장 공간도 따로라서 크롬·사파리로 열기 안내
 *
 * 서비스 워커(sw.js)는 인터넷 주소(https)로 열었을 때만 씁니다. (파일 하나 버전·개발 중에는 안 씀)
 * 저장된 포트폴리오(IndexedDB)는 건드리지 않습니다.
 */
import { escapeHtml as esc } from '../templates/portfolioRenderer.js';

const BANNER_KEY = 'pwa:banner-hidden-at';
const BANNER_QUIET_MS = 30 * 24 * 60 * 60 * 1000; // ✕를 누르면 30일 동안 안 보임

let deferred = null; // 크롬의 설치 창(beforeinstallprompt)
let installedNow = false;

/** 인터넷 주소로 열었고 manifest가 있을 때만 (단일 파일 버전은 manifest를 빼서 꺼짐) */
export function pwaEnabled() {
  return /^https?:$/.test(location.protocol) && Boolean(document.querySelector('link[rel="manifest"]'));
}

export function isStandalone() {
  try {
    return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true;
  } catch {
    return false;
  }
}

export function isIOS() {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

function isAndroid() {
  return /Android/i.test(navigator.userAgent || '');
}

function isPhoneLike() {
  try {
    return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 900;
  } catch {
    return false;
  }
}

/** 앱 안 브라우저 이름 (아니면 '') */
export function inAppBrowser() {
  const ua = navigator.userAgent || '';
  if (/KAKAOTALK/i.test(ua)) return '카카오톡';
  if (/NAVER\(inapp|NAVER\//i.test(ua)) return '네이버 앱';
  if (/Instagram/i.test(ua)) return '인스타그램';
  if (/FBAN|FBAV/i.test(ua)) return '페이스북';
  if (/\bLine\//i.test(ua)) return '라인';
  if (/BAND\//i.test(ua)) return '밴드';
  return '';
}

function quietBanner() {
  try {
    const at = Number(localStorage.getItem(BANNER_KEY) || 0);
    return at && Date.now() - at < BANNER_QUIET_MS;
  } catch {
    return false;
  }
}

/** 지금 상태 → finish.js의 ⚙️ 더 보기, 위쪽 알림 띠에 씀 */
export function installState() {
  const on = pwaEnabled();
  return {
    show: on,
    done: on && (isStandalone() || installedNow),
    canPrompt: Boolean(deferred)
  };
}

/** 휴대폰에서 위쪽에 보여 줄 알림 띠 종류: 'prompt' | 'ios' | 'inapp' | '' */
export function bannerKind() {
  if (!pwaEnabled() || isStandalone() || installedNow || quietBanner()) return '';
  if (inAppBrowser()) return 'inapp';
  if (!isPhoneLike()) return '';
  if (deferred) return 'prompt';
  if (isIOS()) return 'ios';
  return '';
}

export function hideBanner() {
  try {
    localStorage.setItem(BANNER_KEY, String(Date.now()));
  } catch {
    /* 저장이 막혀도 이번에는 닫힘 */
  }
}

export function bannerHtml(kind) {
  if (kind === 'inapp') {
    const app = inAppBrowser();
    return `
      <span class="ib-icon" aria-hidden="true">⚠️</span>
      <span class="ib-text"><b>${esc(app)} 안에서 열렸어요</b><small>여기서 만든 것은 ${esc(app)} 안에만 저장돼요. <b>크롬·사파리</b>로 열어서 쓰는 게 안전해요.</small></span>
      <button type="button" class="btn btn-sm btn-primary" data-action="install-app">방법 보기</button>
      <button type="button" class="ib-close" data-action="install-banner-close" aria-label="닫기">✕</button>`;
  }
  return `
    <span class="ib-icon" aria-hidden="true">📲</span>
    <span class="ib-text"><b>홈 화면에 앱으로 추가할까요?</b><small>다음부터 아이콘 한 번이면 바로 열려요.</small></span>
    <button type="button" class="btn btn-sm btn-primary" data-action="install-app">${kind === 'prompt' ? '추가하기' : '방법 보기'}</button>
    <button type="button" class="ib-close" data-action="install-banner-close" aria-label="닫기">✕</button>`;
}

/**
 * 설치 창 열기 → 'accepted' | 'dismissed' | 'guide'(설치 창이 없어 안내를 보여 줘야 함)
 */
export async function promptInstall() {
  if (!deferred) return 'guide';
  const ev = deferred;
  deferred = null; // 설치 창은 한 번만 쓸 수 있어요
  try {
    await ev.prompt();
    const choice = await ev.userChoice;
    if (choice?.outcome === 'accepted') installedNow = true;
    return choice?.outcome === 'accepted' ? 'accepted' : 'dismissed';
  } catch {
    return 'guide';
  }
}

/** 카카오톡 안 브라우저 → 바깥 브라우저(크롬·사파리)로 열기 주소 */
function openOutsideLink() {
  return /KAKAOTALK/i.test(navigator.userAgent || '') ? `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}` : '';
}

/** 설치 방법 안내 창 (설치 창을 바로 못 열 때) */
export function installGuideHtml() {
  const app = inAppBrowser();
  const head = (title) => `
    <div class="modal-head">
      <h2 id="install-title">${title}</h2>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-install" aria-label="닫기">✕</button>
    </div>`;
  const steps = (items) =>
    `<ol class="phone-steps install-steps">${items.map(([pic, b, s]) => `<li><span class="ps-pic" aria-hidden="true">${pic}</span><b>${b}</b><small>${s}</small></li>`).join('')}</ol>`;
  const projectTip =
    '<p class="install-warn">💾 이미 만들던 포트폴리오가 있다면 먼저 <b>④ 완성! → 💾 다음에 이어서 하기 → 프로젝트 파일로 저장</b>을 해 두고, 새로 연 곳에서 <b>📂 프로젝트 파일 열기</b>로 불러오세요. 원래 있던 것은 그대로 남아 있어요.</p>';

  let body;
  if (isStandalone() || installedNow) {
    body = `${head('📲 앱으로 열려 있어요')}
      <p class="pane-hint">홈 화면(바탕화면)의 🌱 아이콘으로 열었어요. 다음에도 그 아이콘을 누르면 바로 열려요.</p>`;
  } else if (app) {
    const out = openOutsideLink();
    body = `${head(`⚠️ ${esc(app)} 안에서 열렸어요`)}
      <p class="pane-hint">${esc(app)} 안의 브라우저는 <b>저장 공간이 따로</b>라서, 여기서 만든 것은 크롬·사파리에서 안 보여요. 홈 화면에 추가하기도 안 돼요.</p>
      ${out ? `<a class="btn btn-primary btn-lg btn-block" href="${esc(out)}">🌐 크롬·사파리로 열기</a>` : ''}
      ${steps([
        ['⋮', '오른쪽 위·아래의 메뉴', '⋮ 또는 ⋯ 또는 공유 버튼'],
        ['🌐', '‘다른 브라우저로 열기’', '‘Safari로 열기’, ‘Chrome으로 열기’'],
        ['📲', '그다음 홈 화면에 추가', '열린 브라우저에서 ⚙️ 더 보기 → 📲']
      ])}
      ${projectTip}`;
  } else if (isIOS()) {
    body = `${head('📲 홈 화면에 추가하기 (아이폰·아이패드)')}
      ${steps([
        ['⬆️', '공유 버튼 누르기', '사파리 아래쪽 □↑ (안 보이면 ⋯ 먼저)'],
        ['➕', '‘홈 화면에 추가’', '목록을 아래로 내리면 있어요'],
        ['✅', '오른쪽 위 ‘추가’', '홈 화면에 🌱 아이콘이 생겨요']
      ])}
      <p class="install-warn">⚠️ <b>아이폰·아이패드는 홈 화면 앱과 사파리가 저장 공간을 따로 써요.</b> 사파리에서 만들던 포트폴리오는 홈 화면 앱에 저절로 오지 않아요(사파리에는 그대로 남아 있어요).</p>
      ${projectTip}`;
  } else if (isAndroid()) {
    body = `${head('📲 홈 화면에 추가하기 (안드로이드)')}
      ${steps([
        ['⋮', '브라우저 메뉴 열기', '크롬: 오른쪽 위 ⋮ · 삼성 인터넷: 아래 ≡'],
        ['➕', '‘홈 화면에 추가’', '‘앱 설치’ 또는 ‘현재 페이지 추가 → 홈 화면’'],
        ['✅', '‘설치’·‘추가’ 누르기', '홈 화면에 🌱 아이콘이 생겨요']
      ])}
      <p class="pane-hint small">크롬에서 만들던 포트폴리오는 홈 화면 앱에서도 그대로 보여요(같은 브라우저일 때).</p>`;
  } else {
    body = `${head('📲 바탕화면에 앱으로 설치하기 (컴퓨터)')}
      ${steps([
        ['🖥️', '주소창 오른쪽 끝 보기', '설치 아이콘(⊕ 또는 모니터 모양)'],
        ['⋮', '없으면 메뉴에서', '크롬 ⋮ → 전송·저장·공유 → 앱으로 설치 / 엣지 ⋯ → 앱'],
        ['✅', '‘설치’ 누르기', '바탕화면·시작 메뉴에 🌱 아이콘이 생겨요']
      ])}
      <p class="pane-hint small">🍎 맥 사파리는 위쪽 메뉴 <b>파일 → Dock에 추가</b>를 눌러요.</p>
      <p class="pane-hint small">설치해도 지금 브라우저에 저장된 포트폴리오를 그대로 써요. 여러 학생이 함께 쓰는 학교 컴퓨터에서는 설치하지 않아도 돼요.</p>`;
  }
  return `<div class="modal-card install-card" role="dialog" aria-modal="true" aria-labelledby="install-title">${body}</div>`;
}

/**
 * 아이폰·아이패드 홈 화면 앱을 처음 열었을 때 한 번만: 사파리와 저장 공간이 따로라는 안내
 * (사파리에서 만들던 포트폴리오가 ‘사라진’ 것처럼 보여 놀라지 않게) → 안내 문장 또는 ''
 */
export function iosStandaloneFirstRunNote() {
  if (!pwaEnabled() || !isIOS() || !isStandalone()) return '';
  try {
    if (localStorage.getItem('pwa:ios-note-shown')) return '';
    localStorage.setItem('pwa:ios-note-shown', String(Date.now()));
  } catch {
    return '';
  }
  return '📲 홈 화면 앱은 사파리와 저장 공간이 따로예요. 사파리에서 만들던 포트폴리오는 사파리에 그대로 있어요. 옮기려면 사파리에서 💾 프로젝트 파일로 저장 → 여기서 📂 프로젝트 파일 열기!';
}

/**
 * 시작: 설치 창 기다리기 + 서비스 워커 등록
 * @param {(why: 'prompt'|'installed') => void} onChange 화면을 다시 그릴 때
 */
export function initPwa(onChange = () => {}) {
  if (!pwaEnabled()) return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // 브라우저가 멋대로 띄우지 않게, 우리 버튼으로
    deferred = e;
    onChange('prompt');
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    installedNow = true;
    onChange('installed');
  });
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const register = () => navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => console.warn('sw', err));
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }
}
