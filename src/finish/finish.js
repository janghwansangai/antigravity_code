/**
 * ④ 완성! — “이제 무엇을 할까요?” 하고 싶은 일 세 가지만 크게 보여 줍니다.
 *
 *   🌈 우리 반 갤러리에 올리기   선생님·친구들이 봐요
 *   📱 파일로 저장하기           내 컴퓨터·휴대폰에 갖고 가요 (웹페이지 · PDF · 휴대폰으로 보내기)
 *   💾 다음에 이어서 하기         자동 저장 · 자동 백업(되돌리기) · 프로젝트 파일
 *
 * 카드를 누르면 그 카드만 펼쳐집니다(한 번에 하나). 자주 쓰지 않는 것(압축 파일, 용량 줄이기,
 * 예시, 비우기, 오류 신고)은 맨 아래 ‘⚙️ 더 보기’ 안에 넣었습니다.
 * 버튼의 data-action 이름은 예전과 같아서 기능은 그대로입니다.
 */
import { escapeHtml as esc } from '../templates/portfolioRenderer.js';
import { BACKUP_REASONS } from '../state/backup.js';

export function exportItemHtml(action, icon, title, desc, primary = false, extra = '') {
  return `<button type="button" class="export-item${primary ? ' is-primary' : ''}" data-action="${action}"${extra}>
      <span class="export-icon" aria-hidden="true">${icon}</span>
      <span class="export-text"><b>${title}</b><small>${desc}</small></span>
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
 *   canShareFiles: boolean
 * }} o
 */
export function finishStepHtml(o) {
  const { open, gallery, save, backup, storage } = o;

  const galleryBody = () => `
    ${gallery.html()}
  `;

  const fileBody = () => `
    <div class="export-list">
      ${exportItemHtml('export-html', '🌐', '웹페이지로 저장 <em class="tag">추천</em>', '휴대폰·컴퓨터 어디서나 열려요. 사진·동영상까지 파일 하나에 쏙!', true)}
      ${exportItemHtml('export-pdf', '🖨️', 'PDF로 저장 · 인쇄', '종이처럼 A4로 정리돼요. 인쇄 창에서 ‘PDF로 저장’을 고르세요.')}
      ${exportItemHtml('open-phone', '📲', '휴대폰으로 보내기', 'QR을 찍거나 카카오톡 등으로 내 휴대폰에 옮기는 방법이에요.')}
    </div>
    <p class="goal-note">💡 선생님께 제출할 때도 <b>웹페이지</b>나 <b>PDF</b> 파일을 내면 돼요.</p>`;

  const autoLine = backup.available
    ? backup.count
      ? `🕒 자동 백업 ${backup.count}개 · 마지막 ${esc(whenText(backup.lastAt))}`
      : '🕒 고치는 동안 5분마다 저절로 백업돼요'
    : '';
  const fileLine = save.fileName
    ? save.fileAutoError
      ? `<li class="is-warn">⚠️ ‘${esc(save.fileName)}’ 파일에 저절로 저장하지 못했어요. 아래 ‘저장’을 한 번 눌러 주세요.</li>`
      : `<li>📁 ‘${esc(save.fileName)}’ 파일에도 저절로 저장돼요${save.fileAutoAt ? ` · 마지막 ${esc(whenText(save.fileAutoAt))}` : ''}</li>`
    : '';
  const continueBody = () => `
    <ul class="safe-list" id="safe-list">
      <li>✅ 이 컴퓨터(브라우저)에 <b>저절로 저장</b>되고 있어요</li>
      ${autoLine ? `<li id="backup-line">${autoLine}</li>` : ''}
      ${fileLine}
    </ul>
    <p class="goal-note">🏫 다른 컴퓨터(집·다른 교실)에서 이어서 하려면 <b>프로젝트 파일</b>로 저장해서 USB나 드라이브에 담아 가세요.</p>
    <div class="export-list">
      ${exportItemHtml(
        'save-project',
        '💾',
        save.fileName ? `저장하기 <small class="inline">(‘${esc(save.fileName)}’에 덮어쓰기)</small>` : '프로젝트 파일로 저장',
        save.canSaveInPlace
          ? save.fileName
            ? '누르면 같은 파일에 바로 저장돼요.'
            : '처음 한 번 저장할 곳을 고르면, 그다음부터는 저절로 그 파일에 저장돼요.'
          : `‘다운로드’ 폴더에 ${esc(save.projectExt)} 파일로 저장돼요.`,
        !save.fileName
      )}
      <label class="export-item">
        <input type="file" hidden data-upload="project" />
        <span class="export-icon" aria-hidden="true">📂</span>
        <span class="export-text"><b>프로젝트 파일 열기</b><small>저장해 둔 ${esc(save.projectExt)} 파일을 열어 이어서 해요. 지금 포트폴리오는 그대로 있어요.</small></span>
      </label>
      ${backup.available ? exportItemHtml('open-backups', '⏪', '예전 모습으로 되돌리기', '실수로 지웠나요? 자동 백업에서 골라 되찾아요.') : ''}
    </div>
    ${save.canSaveInPlace ? '<p class="goal-note"><button type="button" class="link-btn" data-action="save-project-as">🗂️ 다른 이름·다른 곳에 저장하기</button></p>' : ''}`;

  return `
    <h2 class="pane-title" id="export-section">🎁 다 만들었나요?</h2>
    <p class="pane-hint">하고 싶은 것을 하나 눌러 보세요.</p>
    <div class="goals">
      ${goalHtml('gallery', open === 'gallery', '🌈', '우리 반 갤러리에 올리기', '선생님과 친구들이 내 작품을 봐요', gallery.connected ? '연결됨' : '', galleryBody)}
      ${goalHtml('file', open === 'file', '📱', '파일로 저장하기', '내 컴퓨터·휴대폰에 갖고 가요', '', fileBody)}
      ${goalHtml('continue', open === 'continue', '💾', '다음에 이어서 하기', '다른 컴퓨터에서도 계속 고쳐요', '', continueBody)}
    </div>

    <details class="more-tools" id="more-tools">
      <summary><span>⚙️ 더 보기</span><small>압축 파일 · 용량 줄이기 · 예시 · 비우기 · 오류 신고</small></summary>
      <div class="more-body">
        <div class="export-list">
          ${exportItemHtml('export-zip', '📦', '압축 파일로 저장 (.zip)', '웹페이지와 사진·첨부파일이 폴더로 나뉘어 담겨요.')}
        </div>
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

/* ---------------- 📲 휴대폰으로 보내기 ---------------- */
/**
 * @param {{ gallery: { connected: boolean, myWork: { link, title } | null, qr: (text)=>string }, canShareFiles: boolean }} o
 */
export function phoneModalHtml({ gallery, canShareFiles }) {
  const steps = `
    <ol class="phone-steps" aria-label="갤러리로 휴대폰에 가져가기">
      <li><span class="ps-pic" aria-hidden="true">🚀</span><b>갤러리에 올리기</b><small>버튼 하나면 끝</small></li>
      <li><span class="ps-pic" aria-hidden="true">📷</span><b>휴대폰 카메라로 QR 찍기</b><small>화면에 QR이 나와요</small></li>
      <li><span class="ps-pic" aria-hidden="true">🎉</span><b>내 작품이 열려요</b><small>‘⬇️ 저장’도 돼요</small></li>
    </ol>`;
  let galleryPart;
  if (gallery.connected) {
    galleryPart = `
      ${steps}
      ${
        gallery.myWork
          ? `<div class="phone-qr">
               <div class="phone-qr-img">${gallery.qr(gallery.myWork.link)}</div>
               <div><b>지난번에 올린 ‘${esc(gallery.myWork.title)}’</b><small>지금 바로 휴대폰 카메라로 찍어 보세요. 그 뒤에 고친 내용은 다시 올려야 보여요.</small></div>
             </div>`
          : ''
      }
      <button type="button" class="btn btn-primary btn-lg btn-block" data-action="phone-share-gallery">🚀 ${gallery.myWork ? '새로 고친 것 다시 올리고 QR 받기' : '갤러리에 올리고 QR 받기'}</button>`;
  } else {
    galleryPart = `
      ${steps}
      <p class="pane-hint small">먼저 선생님이 알려 준 <b>우리 반 갤러리</b>에 연결해야 해요.</p>
      <button type="button" class="btn btn-block" data-action="phone-connect-gallery">🌈 갤러리 연결하러 가기</button>`;
  }
  return `
    <div class="modal-card phone-card" role="dialog" aria-modal="true" aria-labelledby="phone-title">
      <div class="modal-head">
        <h2 id="phone-title">📲 휴대폰으로 보내기</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-action="close-phone" aria-label="닫기">✕</button>
      </div>

      <section class="phone-way is-best">
        <h3><span class="way-icon" aria-hidden="true">🌈</span> 갤러리 QR 찍기 <em class="tag">가장 쉬워요</em></h3>
        ${galleryPart}
      </section>

      ${
        canShareFiles
          ? `<section class="phone-way">
               <h3><span class="way-icon" aria-hidden="true">📤</span> 앱으로 바로 보내기</h3>
               <p class="pane-hint small">웹페이지 파일을 만들어 <b>카카오톡 · 에어드롭 · Quick Share</b> 같은 앱으로 내 휴대폰에 보내요.</p>
               <button type="button" class="btn btn-block" data-action="phone-share-file" id="phone-share-file">📤 보낼 파일 만들기</button>
             </section>`
          : ''
      }

      <section class="phone-way">
        <h3><span class="way-icon" aria-hidden="true">💬</span> 파일 옮기기</h3>
        <ol class="phone-mini">
          <li><b>🌐 웹페이지로 저장</b>을 눌러 파일을 만들어요.</li>
          <li>그 파일을 <b>카카오톡 ‘나와의 채팅’</b>, <b>구글 드라이브·클래스룸</b>, <b>이메일</b> 중 하나로 보내요.</li>
          <li>휴대폰에서 그 파일을 눌러 열어요.</li>
        </ol>
        <button type="button" class="btn btn-block" data-action="export-html"><b>🌐 웹페이지로 저장</b></button>
      </section>
    </div>`;
}
