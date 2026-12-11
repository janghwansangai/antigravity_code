/**
 * ④ 완성! — “이제 무엇을 할까요?” 하고 싶은 일 세 가지만 크게 보여 줍니다.
 *
 *   🌈 우리 반 갤러리에 올리기   선생님·친구들이 봐요
 *   📱 파일로 저장하기           내 컴퓨터·휴대폰에 갖고 가요 (ZIP · 웹페이지 · PDF · 휴대폰에서 여는 법)
 *   💾 다음에 이어서 하기         자동 저장 · 자동 백업(되돌리기) · 프로젝트 파일
 *
 * 카드를 누르면 그 카드만 펼쳐집니다(한 번에 하나). 자주 쓰지 않는 것(앱 설치, 용량 줄이기,
 * 예시, 비우기, 오류 신고)은 맨 아래 ‘⚙️ 더 보기’ 안에 넣었습니다.
 * 같은 일을 하는 버튼은 한 곳에만 둡니다.
 * 버튼의 data-action 이름은 예전과 같아서 기능은 그대로입니다.
 */
import { escapeHtml as esc } from '../templates/portfolioRenderer.js';
import { BACKUP_REASONS } from '../state/backup.js';

/** primary: true(분홍 강조) 또는 'big'(크게 강조) · after: 설명 아래 덧붙일 HTML */
export function exportItemHtml(action, icon, title, desc, primary = false, extra = '', after = '') {
  const cls = primary === 'big' ? ' is-primary is-big' : primary ? ' is-primary' : '';
  return `<button type="button" class="export-item${cls}" data-action="${action}"${extra}>
      <span class="export-icon" aria-hidden="true">${icon}</span>
      <span class="export-text"><b>${title}</b><small>${desc}</small>${after}</span>
    </button>`;
}

/** ‘3분 전’, ‘어제 오후 3:12’ 처럼 쉬운 말로 */
export function whenText(ts, now = Date.now()) {
  if (!ts) return '';
  const diff = Math.max(0, now - ts);
  if (diff < 60 * 1000) return '방금';
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)}분 전`;
  const d = new Date(ts);
  const time = d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  const today = new Date(now);
  const yesterday = new Date(now - 86400000);
  if (d.toDateString() === today.toDateString()) return `오늘 ${time}`;
  if (d.toDateString() === yesterday.toDateString()) return `어제 ${time}`;
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${time}`;
}

function goalHtml(id, open, icon, title, desc, badge, body) {
  return `
    <section class="goal goal-${id}${open ? ' is-open' : ''}" id="goal-${id}">
      <button type="button" class="goal-head" data-action="toggle-goal" data-goal="${id}" aria-expanded="${open}" aria-controls="goal-body-${id}">
        <span class="goal-icon" aria-hidden="true">${icon}</span>
        <span class="goal-text"><b>${title}</b><small>${desc}</small></span>
        ${badge ? `<span class="goal-badge">${badge}</span>` : ''}
        <span class="goal-caret" aria-hidden="true"></span>
      </button>
      <div class="goal-body" id="goal-body-${id}"${open ? '' : ' hidden'}>${open ? body() : ''}</div>
    </section>`;
}

/**
 * @param {{
 *   open: string|null,                 펼친 카드 id
 *   gallery: { connected: boolean, html: () => string },
 *   save: { fileName: string, canSaveInPlace: boolean, projectExt: string, fileAutoAt: number, fileAutoError: string },
 *   backup: { available: boolean, count: number, lastAt: number },
 *   storage: { canCompressVideo: boolean },
 *   file: { bigVideos: string[], bigFiles: string[] },   웹페이지 파일 하나에 다 못 넣는 큰 동영상·첨부파일 이름
 *   install: { show: boolean, done: boolean }             📲 앱처럼 설치하기 버튼
 * }} o
 */
export function finishStepHtml(o) {
  const { open, gallery, save, backup, storage } = o;
  const file = o.file || { bigVideos: [], bigFiles: [] };
  const install = o.install || { show: false, done: false };

  const galleryBody = () => `
    ${gallery.html()}
  `;

  const listNames = (names) => {
    const shown = names.slice(0, 3).map((n) => `‘${esc(n)}’`).join(', ');
    return names.length > 3 ? `${shown} 등 ${names.length}개` : shown;
  };
  const bigWarn =
    file.bigVideos.length || file.bigFiles.length
      ? `<span class="export-warn" id="html-big-warn">⚠️ 지금 ${[
          file.bigVideos.length ? `동영상 ${listNames(file.bigVideos)}` : '',
          file.bigFiles.length ? `첨부파일 ${listNames(file.bigFiles)}` : ''
        ]
          .filter(Boolean)
          .join(', ')}은(는) 용량이 커서 웹페이지 파일에는 ${file.bigVideos.length ? '<b>사진(썸네일)으로만</b>' : '<b>이름만</b>'} 들어가요. 원본까지 담으려면 <b>📦 ZIP</b>으로 저장하세요.</span>`
      : '';
  const fileBody = () => `
    <div class="export-list">
      ${exportItemHtml(
        'export-zip',
        '📦',
        'ZIP 파일로 저장 <em class="tag tag-best">가장 확실해요</em>',
        '사진·동영상·첨부파일 <b>원본이 하나도 빠짐없이</b> 담겨요. 다른 컴퓨터나 휴대폰으로 옮길 때는 이걸로 하세요.',
        'big',
        '',
        '<span class="export-how">열 때: 압축 풀기 → <b>📄 index.html</b> 누르기</span>'
      )}
      ${exportItemHtml(
        'export-html',
        '🌐',
        '웹페이지 파일 하나로 저장 <em class="tag tag-soft">열기 쉬워요</em>',
        '파일 하나라 보내고 열기 쉬워요. 단, <b>큰 동영상(15MB 넘게)은 사진(썸네일)으로만</b> 들어가요.',
        false,
        '',
        bigWarn
      )}
      ${exportItemHtml('export-pdf', '🖨️', 'PDF로 저장 · 인쇄', '종이처럼 A4로 정리돼요. 인쇄 창에서 ‘PDF로 저장’을 고르세요. 동영상은 사진으로 들어가요.')}
    </div>
    ${phoneGuideHtml()}
    <p class="goal-note">💡 선생님께 낼 때는 <b>웹페이지 파일</b>이나 <b>PDF</b>를 내면 돼요. 동영상까지 보여 주고 싶으면 <b>ZIP</b>이나 🌈 <b>갤러리</b>로!</p>`;

  const autoLine = backup.available
    ? backup.count
      ? `🕒 자동 백업 ${backup.count}개 · 마지막 ${esc(whenText(backup.lastAt))}`
      : '🕒 고치는 동안 5분마다 저절로 백업돼요'
    : '';
  // 💾 내 컴퓨터 파일에 저절로 저장 상태 (main.js fileStatus)
  const fs = save.file || { kind: 'unsupported' };
  const fname = esc(fs.name || '');
  const linked = Boolean(fs.name);
  const fileLine = {
    saved: `<li>📁 ‘${fname}’ 파일에도 저절로 저장돼요${fs.lastAt ? ` · 마지막 ${esc(whenText(fs.lastAt))}` : ''}</li>`,
    waiting: `<li>📁 ‘${fname}’ 파일에도 저절로 저장돼요 · 고친 내용을 곧 저장해요</li>`,
    writing: `<li>📁 ‘${fname}’ 파일에 저장하는 중…</li>`,
    paused: `<li class="is-warn">⏸️ ‘${fname}’ 파일 저장이 멈춰 있어요. <button type="button" class="link-btn" data-action="file-resume">계속 저장하기</button></li>`,
    opened: `<li class="is-warn">📂 방금 연 ‘${fname}’ 파일에 저절로 저장하려면 <button type="button" class="link-btn" data-action="file-resume">이 파일에 저장하기</button></li>`,
    changed: `<li class="is-warn">⚠️ ‘${fname}’ 파일이 다른 곳에서 더 나중에 고쳐져 저장을 멈췄어요. 위쪽 노란 띠에서 골라 주세요.</li>`,
    missing: `<li class="is-warn">⚠️ ‘${fname}’ 파일을 찾을 수 없어요(USB를 뺐나요?). 아래 ‘저장하기’를 눌러 주세요.</li>`,
    error: `<li class="is-warn">⚠️ ‘${fname}’ 파일에 저장하지 못했어요. 아래 ‘저장하기’를 눌러 주세요.</li>`
  }[fs.kind] || '';
  const saveDesc = save.canSaveInPlace
    ? linked
      ? '누르면 지금 바로 저장돼요. 가만히 있어도 고칠 때마다 저절로 저장돼요.'
      : '저장할 곳(USB 추천)을 <b>한 번만</b> 고르면, 그다음부터는 고칠 때마다 그 파일에 저절로 저장돼요. 브라우저를 껐다 켜도 이어져요.'
    : `‘다운로드’ 폴더에 ${esc(save.projectExt)} 파일로 저장돼요. (저절로 저장은 컴퓨터의 크롬·엣지·웨일에서 돼요)`;
  const openDesc = `저장해 둔 ${esc(save.projectExt)} 파일을 열어 이어서 해요. 지금 포트폴리오는 그대로 있어요.${
    save.canOpenInPlace ? ' 연 파일에 그대로 저절로 저장할 수도 있어요.' : ''
  }`;
  const openItem = save.canOpenInPlace
    ? `${exportItemHtml('open-project', '📂', '프로젝트 파일 열기', openDesc)}
      <input type="file" hidden data-upload="project" id="project-file-input" />`
    : `<label class="export-item">
        <input type="file" hidden data-upload="project" id="project-file-input" />
        <span class="export-icon" aria-hidden="true">📂</span>
        <span class="export-text"><b>프로젝트 파일 열기</b><small>${openDesc}</small></span>
      </label>`;
  const extraLinks = [
    save.canSaveInPlace ? '<button type="button" class="link-btn" data-action="save-project-as">🗂️ 다른 이름·다른 곳에 저장하기</button>' : '',
    linked ? '<button type="button" class="link-btn" data-action="file-unlink">🔌 이 파일에 저절로 저장 그만하기</button>' : ''
  ].filter(Boolean);
  const continueBody = () => `
    <ul class="safe-list" id="safe-list">
      <li>✅ 이 컴퓨터(브라우저)에 <b>저절로 저장</b>되고 있어요</li>
      ${autoLine ? `<li id="backup-line">${autoLine}</li>` : ''}
      ${fileLine}
    </ul>
    <p class="goal-note">🏫 다른 컴퓨터(집·다른 교실)에서 이어서 하려면 <b>프로젝트 파일</b>을 USB나 드라이브에 담아 가세요. 학교 컴퓨터는 껐다 켜면 바탕화면·문서 폴더가 지워지기도 해서 <b>USB</b>가 가장 안전해요.</p>
    <div class="export-list">
      ${exportItemHtml(
        'save-project',
        '💾',
        linked ? `저장하기 <small class="inline">(‘${fname}’에 덮어쓰기)</small>` : save.canSaveInPlace ? '내 컴퓨터에 저절로 저장하기' : '프로젝트 파일로 저장',
        saveDesc,
        !linked
      )}
      ${openItem}
      ${backup.available ? exportItemHtml('open-backups', '⏪', '예전 모습으로 되돌리기', '실수로 지웠나요? 자동 백업에서 골라 되찾아요.') : ''}
    </div>
    ${extraLinks.length ? `<p class="goal-note goal-links">${extraLinks.join('')}</p>` : ''}`;

  return `
    <h2 class="pane-title" id="export-section">🎁 다 만들었나요?</h2>
    <p class="pane-hint">하고 싶은 것을 하나 눌러 보세요.</p>
    <div class="goals">
      ${goalHtml('gallery', open === 'gallery', '🌈', '우리 반 갤러리에 올리기', '선생님과 친구들이 내 작품을 봐요', gallery.connected ? '연결됨' : '', galleryBody)}
      ${goalHtml('file', open === 'file', '📱', '파일로 저장하기', '내 컴퓨터·휴대폰에 갖고 가요', '', fileBody)}
      ${goalHtml('continue', open === 'continue', '💾', '다음에 이어서 하기', '다른 컴퓨터에서도 계속 고쳐요', '', continueBody)}
    </div>

    <details class="more-tools" id="more-tools">
      <summary><span>⚙️ 더 보기</span><small>${install.show ? '앱 설치 · ' : ''}용량 줄이기 · 예시 · 비우기 · 오류 신고</small></summary>
      <div class="more-body">
        ${
          install.show
            ? `<div class="export-list">
                 ${exportItemHtml(
                   'install-app',
                   '📲',
                   install.done ? '앱으로 열려 있어요 ✓' : '앱처럼 설치하기 <small class="inline">(휴대폰 홈 화면 · 컴퓨터 바탕화면)</small>',
                   install.done ? '홈 화면(바탕화면)의 아이콘으로 열었어요. 다음에도 그 아이콘을 누르면 돼요.' : '아이콘을 한 번 누르면 바로 열려요. 인터넷 주소를 다시 찾지 않아도 돼요.'
                 )}
               </div>`
            : ''
        }
        <h3 class="sub-title">📦 저장 공간</h3>
        <div class="storage-box">
          <p id="storage-info" class="pane-hint">계산 중…</p>
          <div class="storage-actions">
            <button type="button" class="btn btn-sm" data-action="shrink-photos">🗜️ 사진 용량 줄이기 (긴 변 1280px로)</button>
            <button type="button" class="btn btn-sm" data-action="shrink-videos"${storage.canCompressVideo ? '' : ' disabled'}>🎬 동영상 용량 줄이기</button>
          </div>
          <p class="pane-hint small">${
            storage.canCompressVideo
              ? '휴대폰으로 옮기거나 친구에게 보낼 때 가벼워져요. 동영상은 ‘새로 올릴 동영상 크기’(없으면 720p)에 맞춰 MP4로 줄여요. PDF 원본은 그대로예요.'
              : '사진이 많아 무거우면 눌러 보세요. (이 브라우저는 동영상 줄이기를 못 해요. 크롬·엣지·웨일·최신 사파리에서 해 주세요.)'
          }</p>
        </div>
        <div class="danger-row">
          <button type="button" class="btn btn-ghost btn-sm" data-action="bug-report">🐞 오류 신고</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="load-sample">예시로 채워 보기</button>
          <button type="button" class="btn btn-danger-text btn-sm" data-action="reset-current">이 포트폴리오 비우기</button>
        </div>
      </div>
    </details>`;
}

/* ---------------- ⏪ 예전 모습으로 되돌리기 ---------------- */
/**
 * @param {{ name: string, snaps: object[], deleted: object[] }} o
 *   snaps: 지금 포트폴리오의 백업(최근 것부터), deleted: 지운 포트폴리오마다 가장 최근 백업
 */
export function backupModalHtml({ name, snaps, deleted, focusDeleted = false }) {
  const row = (m, action, label) => `
    <li class="bk-item">
      <span class="bk-when"><b>${esc(whenText(m.at))}</b><span class="chip">${esc(BACKUP_REASONS[m.reason] || '백업')}</span></span>
      <small>${action === 'revive-backup' ? `<b>${esc(m.name || '이름 없음')}</b> · ` : ''}활동 ${m.works}개 · 사진·파일 ${m.media}개${m.partial ? ' · 일부 사진은 빠졌어요' : ''}</small>
      <button type="button" class="btn btn-sm${action === 'revive-backup' ? ' btn-primary' : ''}" data-action="${action}" data-id="${m.id}">${label}</button>
    </li>`;
  return `
    <div class="modal-card backup-card" role="dialog" aria-modal="true" aria-labelledby="backup-title">
      <div class="modal-head">
        <h2 id="backup-title">⏪ 예전 모습으로 되돌리기</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-action="close-backups" aria-label="닫기">✕</button>
      </div>
      <p class="pane-hint">되돌리고 싶은 때를 골라 누르세요. <b>지금 모습도 따로 백업</b>해 두니까, 마음이 바뀌면 다시 돌아올 수 있어요.</p>
      ${focusDeleted ? '' : `<h3 class="sub-title">😊 ${esc(name || '이름 없음')}의 백업</h3>`}
      ${
        focusDeleted
          ? ''
          : snaps.length
            ? `<ul class="bk-list">${snaps.map((m) => row(m, 'restore-backup', '되돌리기')).join('')}</ul>`
            : '<p class="bk-empty">아직 백업이 없어요. 고치다 보면 5분마다 저절로 생겨요.</p>'
      }
      ${
        deleted.length
          ? `<h3 class="sub-title" id="bk-deleted">🗑️ 지운 포트폴리오 되살리기</h3>
             <ul class="bk-list">${deleted.map((m) => row(m, 'revive-backup', '되살리기')).join('')}</ul>`
          : ''
      }
      <p class="modal-note">💡 백업은 이 컴퓨터(브라우저) 안에만 있어요. 다른 컴퓨터로 가져가려면 ‘💾 프로젝트 파일로 저장’을 하세요.</p>
    </div>`;
}

/* ---------------- 📲 휴대폰에서 여는 법 (파일로 저장하기 카드 안) ---------------- */
export function phoneGuideHtml() {
  return `
    <details class="phone-guide" id="phone-guide">
      <summary><span class="pg-icon" aria-hidden="true">📲</span><span><b>휴대폰으로 옮겨서 열려면?</b><small>ZIP 파일 푸는 법 · 어떤 파일을 열까?</small></span></summary>
      <div class="pg-body">
        <ol class="phone-steps pg-steps">
          <li><span class="ps-pic" aria-hidden="true">📦</span><b>ZIP 파일로 저장</b><small>위의 첫 번째 버튼</small></li>
          <li><span class="ps-pic" aria-hidden="true">💬</span><b>휴대폰으로 보내기</b><small>카카오톡 ‘나와의 채팅’ · 구글 드라이브 · 클래스룸 · 이메일</small></li>
          <li><span class="ps-pic" aria-hidden="true">🗂️</span><b>압축 풀기</b><small>휴대폰의 ‘파일’ 앱에서</small></li>
          <li><span class="ps-pic" aria-hidden="true">📄</span><b>index.html 누르기</b><small>내 포트폴리오가 열려요</small></li>
        </ol>
        <div class="pg-unzip">
          <p><b>🍎 아이폰·아이패드</b> ‘파일’ 앱에서 ZIP 파일을 <b>한 번 누르면</b> 같은 이름의 폴더로 저절로 풀려요.</p>
          <p><b>🤖 안드로이드</b> ‘내 파일’ 또는 ‘Files’ 앱에서 ZIP 파일을 누르고 <b>‘압축 풀기’</b>를 눌러요.</p>
          <p class="pg-small">카카오톡으로 받았다면 파일을 눌러 <b>저장</b>한 뒤, ‘파일’ 앱의 <b>다운로드</b> 폴더에서 찾아요.</p>
        </div>
        <div class="pg-tree" aria-label="압축을 풀면 보이는 것">
          <div class="pg-row"><span aria-hidden="true">📁</span> 내이름_포트폴리오</div>
          <div class="pg-row is-open"><span aria-hidden="true">📄</span> <b>index.html</b> <em class="pg-point">← 이것을 눌러요!</em></div>
          <div class="pg-row is-sub"><span aria-hidden="true">📁</span> assets <small>동영상·첨부파일 (지우지 마세요)</small></div>
        </div>
        <ul class="pg-tips">
          <li>🎬 휴대폰에서 동영상이 안 열리면 <b>assets → videos</b> 폴더의 동영상을 직접 눌러요.</li>
          <li>🙋 압축 풀기가 어려우면 <b>🌐 웹페이지 파일 하나로 저장</b>해서 보내요. 누르면 바로 열려요.</li>
          <li>🌈 갤러리에 올렸다면 <b>QR만 찍어도</b> 휴대폰에서 바로 열려요. <button type="button" class="link-btn" data-action="goto-gallery-goal">갤러리 카드로 가기</button></li>
        </ul>
      </div>
    </details>`;
}
