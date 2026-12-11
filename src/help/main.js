/**
 * 📖 도움말 (help.html) — 초등학생 눈높이
 *
 *  - 장면마다 실제 화면 사진 + 눌러야 할 곳에 분홍 동그라미와 번호
 *  - ⚡ 간단히: 한 줄 요약만 / 🐣 아주 쉽게: 번호 순서대로 따라 하는 설명
 *  - 📱 휴대폰으로 가져가기: 컴퓨터 → QR 찍기 → 휴대폰 그림 안내
 *  사진은 public/help/*.jpg (scratchpad의 capture.cjs로 실제 앱을 찍어 만듦)
 */
import '../style.css';
import '../guide/guide.css';
import './help.css';
import { setBugScreen } from '../utils/bugReport.js';

const root = document.getElementById('help-app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const img = (name) => `./help/${name}.jpg`;

/** 장면들 — steps의 번호는 사진 속 분홍 번호와 같습니다. 글 안의 **굵게**는 버튼 이름 */
const CHAPTERS = [
  {
    id: 'start',
    icon: '🌱',
    title: '시작하기',
    scenes: [
      {
        title: '내 포트폴리오 시작하기',
        short: '처음엔 예시가 보여요. 분홍 버튼을 누르면 내 것을 만들어요.',
        shots: [{ src: '01-start', alt: '처음 화면. 노란 안내 상자 안에 내 포트폴리오 시작하기 버튼이 있어요.', wide: true }],
        steps: ['**✨ 내 포트폴리오 시작하기**를 눌러요.'],
        tip: '예시를 구경하고 싶으면 오른쪽 미리보기를 먼저 봐도 좋아요.'
      },
      {
        title: '저장 버튼은 없어요!',
        short: '쓰는 대로 저절로 저장돼요.',
        shots: [{ src: '17-header', alt: '화면 오른쪽 위. 자동 저장됨 글자, 내 컴퓨터에 자동 저장 단추, 완성하기 버튼', strip: true }],
        steps: [
          '**✓ 자동 저장됨**이 보이면 이 브라우저에 잘 저장된 거예요.',
          '**💾 내 컴퓨터에 자동 저장**을 누르고 저장할 곳(USB 추천)을 한 번 고르면, 고칠 때마다 그 파일에도 저절로 저장돼요.',
          '다 만들었으면 언제든 **🎁 완성하기**를 눌러요.'
        ],
        tip: '창을 닫았다가 다시 열어도 그대로 있어요. (같은 컴퓨터, 같은 브라우저에서) 💾 파일 저장은 컴퓨터의 크롬·엣지·웨일에서 돼요.'
      }
    ]
  },
  {
    id: 'profile',
    icon: '🙋',
    title: '① 내 소개',
    scenes: [
      {
        title: '이름과 제목 쓰기',
        short: '내 이름과 포트폴리오 제목을 써요.',
        shots: [
          { src: '02-profile', alt: '내 소개 화면. 이름 칸과 포트폴리오 제목 칸' },
          { src: '02b-profile-next', alt: '내 소개 화면 아래쪽. 다음 활동 기록하기 버튼' }
        ],
        steps: ['**이름**을 써요. 별명도 괜찮아요.', '**포트폴리오 제목**을 써요. 예: ‘쑥쑥 자란 나의 1년’', '아래로 내려가 **다음: 활동 기록하기 →**를 눌러요.'],
        tip: '자기소개, 꿈, 좋아하는 것도 쓰면 더 멋져요.'
      }
    ]
  },
  {
    id: 'works',
    icon: '✏️',
    title: '② 활동 기록',
    scenes: [
      {
        title: '활동 만들기',
        short: '수업·체험 하나가 활동 하나예요.',
        shots: [{ src: '03-works', alt: '활동 기록 화면. 새 활동, 사진부터 올리기, 카메라로 찍기 버튼' }],
        steps: ['위쪽 **② 활동 기록**을 눌러요.', '**＋ 새 활동**을 눌러요.', '사진이 먼저 있으면 **🖼️ 사진부터 올리기**를 눌러도 돼요.', '**📷 카메라로 찍기**로 바로 찍을 수도 있어요.']
      },
      {
        title: '활동 내용 쓰기',
        short: '제목 → 사진 → 글 순서로 채워요.',
        shots: [
          { src: '04-work-edit', alt: '활동 편집 화면. 활동 제목 칸과 사진 올리기 칸' },
          { src: '04b-work-write', alt: '활동 편집 화면 아래쪽. 활동 내용 칸과 느낀 점 칸' }
        ],
        steps: [
          '**활동 제목**을 써요.',
          '**작품 사진 · 활동 사진 · 동영상 · PDF** 중 알맞은 칸을 눌러 올려요.',
          '무엇을 했는지 **활동 내용**에 써요.',
          '무엇을 배우고 느꼈는지 **느낀 점**에 써요.'
        ],
        tip: '사진만 먼저 올리고, 글은 나중에 써도 돼요.'
      },
      {
        title: '사진 고치기',
        short: '돌리기 · 자르기 · 얼굴 가리기 · 대표 사진 · 빼기',
        shots: [{ src: '05-photo-tools', alt: '올린 사진 아래의 작은 버튼들' }],
        steps: ['**↻** 누를 때마다 사진이 옆으로 돌아요.', '**✂️** 필요한 부분만 잘라요.', '**✏️ 고치기**로 친구 얼굴을 모자이크나 스티커로 가려요.', '**☆ 대표로**를 누르면 표지 사진이 돼요.', '**✕** 이 사진을 빼요.'],
        tip: '친구 얼굴이 나온 사진은 꼭 가려 주세요. 실수로 뺐다면 ‘⏪ 예전 모습으로 되돌리기’로 되찾을 수 있어요.'
      },
      {
        title: '다 썼으면 목록으로',
        short: '활동 하나가 끝나면 목록으로 돌아가요.',
        shots: [{ src: '04c-work-done', alt: '활동 편집 화면 맨 위의 목록으로 버튼', strip: true }],
        steps: ['**← 활동 목록**을 눌러요. 다음 활동도 같은 방법으로 만들어요.']
      }
    ]
  },
  {
    id: 'design',
    icon: '🎨',
    title: '③ 꾸미기',
    scenes: [
      {
        title: '디자인 고르기',
        short: '마음에 드는 디자인을 눌러요. 오른쪽에 바로 보여요.',
        shots: [
          { src: '06-design', alt: '꾸미기 화면. 왼쪽 디자인 목록과 오른쪽 미리보기', wide: true },
          { src: '06b-design-next', alt: '꾸미기 화면 아래쪽. 다음 완성하기 버튼' }
        ],
        steps: ['마음에 드는 **디자인**을 눌러요. (15가지)', '**오른쪽 미리보기**에서 어떻게 보이는지 확인해요.', '**다음: 완성하기 🎁**를 눌러요.'],
        tip: '디자인은 언제든 다시 바꿀 수 있어요.'
      }
    ]
  },
  {
    id: 'finish',
    icon: '🎁',
    title: '④ 완성!',
    scenes: [
      {
        title: '하고 싶은 것 하나 고르기',
        short: '보여 주기 · 갖고 가기 · 이어서 하기 중 하나!',
        shots: [{ src: '07-finish', alt: '완성 화면. 세 개의 큰 카드' }],
        steps: ['**🌈 우리 반 갤러리에 올리기** — 선생님과 친구들이 봐요.', '**📱 파일로 저장하기** — 내 컴퓨터·휴대폰에 갖고 가요.', '**💾 다음에 이어서 하기** — 다른 컴퓨터에서 계속 고쳐요.']
      },
      {
        title: '🌈 우리 반 갤러리에 연결하기 (처음 한 번만)',
        short: '선생님이 알려 준 주소를 붙여 넣고 ‘연결’!',
        shots: [{ src: '08-gallery-connect', alt: '갤러리 주소 칸과 연결 버튼' }],
        steps: ['선생님이 알려 준 **갤러리 주소**를 칸에 붙여 넣어요. (Ctrl + V)', '**연결**을 눌러요.'],
        tip: '선생님이 보여 준 QR로 갤러리를 한 번 열었다면 저절로 연결돼 있어요.'
      },
      {
        title: '🚀 갤러리에 올리기',
        short: '버튼 하나로 우리 반 갤러리에 올라가요.',
        shots: [
          { src: '09-gallery-share', alt: '연결된 갤러리와 갤러리에 올리기 버튼' },
          { src: '10-share-form', alt: '올리기 창. 형식, 이름, 올리기 버튼' }
        ],
        steps: ['**🚀 갤러리에 올리기**를 눌러요.', '**👀 갤러리 구경하기**로 친구들 작품도 볼 수 있어요.'],
        steps2: ['**📄 PDF**(추천)나 **🌐 웹페이지** 중 하나를 골라요.', '**이름 · 작품 제목 · 학급 코드**를 확인해요.', '**🚀 올리기**를 누르면 끝!'],
        tip: '고친 뒤 다시 올리면 전에 올린 것이 새것으로 바뀌어요. 친구들 댓글은 그대로예요.'
      },
      {
        title: '📱 파일로 저장하기',
        short: '다른 곳으로 옮길 때는 📦 ZIP이 가장 확실해요!',
        shots: [{ src: '12-file', alt: '파일로 저장하기 카드. ZIP 파일로 저장(가장 확실해요), 웹페이지 파일 하나로 저장, PDF, 휴대폰으로 옮겨서 열려면' }],
        steps: [
          '**📦 ZIP 파일로 저장** — 사진·동영상·첨부파일 원본이 하나도 빠짐없이 담겨요. 열 때는 압축을 풀고 **index.html**을 눌러요.',
          '**🌐 웹페이지 파일 하나로 저장** — 파일 하나라 열기 쉬워요. 단, **큰 동영상(15MB 넘게)은 사진(썸네일)으로만** 들어가요.',
          '**🖨️ PDF로 저장 · 인쇄** — 인쇄 창에서 ‘PDF로 저장’을 골라요.',
          '**📲 휴대폰으로 옮겨서 열려면?** — 눌러 보면 ZIP 푸는 법이 나와요.'
        ],
        tip: '지금 포트폴리오에 큰 동영상이 있으면 웹페이지 항목 아래에 ⚠️ 노란 안내가 나와요. 그럴 땐 ZIP으로 저장하세요.'
      },
      {
        title: '💾 다음에 이어서 하기',
        short: '이 컴퓨터에선 저절로 저장! 다른 컴퓨터에선 파일로!',
        shots: [{ src: '14-continue', alt: '다음에 이어서 하기 카드' }],
        steps: [
          '이 브라우저에 **저절로 저장**되고, 5분마다 **자동 백업**도 돼요.',
          '**💾 내 컴퓨터에 저절로 저장하기**를 누르고 저장할 곳(USB 추천)을 한 번 고르면, 그다음부터 고칠 때마다 그 파일에 저장돼요.',
          '다른 컴퓨터(집)에서는 **📂 프로젝트 파일 열기**로 그 파일을 열고 **이 파일에 저장하기**를 누르면 그 파일에 이어서 저장돼요.',
          '실수했다면 **⏪ 예전 모습으로 되돌리기**!'
        ],
        tip: '학교 컴퓨터는 껐다 켜면 바탕화면·문서 폴더가 지워지기도 해요. USB에 저장하면 가장 안전해요. (크롬·엣지·웨일 컴퓨터. 다른 브라우저는 ‘다운로드’ 폴더에 저장돼요)'
      }
    ]
  },
  {
    id: 'phone',
    icon: '📱',
    title: '휴대폰으로 가져가기',
    special: 'phone'
  },
  {
    id: 'oops',
    icon: '⏪',
    title: '실수했을 때',
    scenes: [
      {
        title: '예전 모습으로 되돌리기',
        short: '걱정 마세요! 지운 것도 되찾을 수 있어요.',
        shots: [{ src: '15-backups', alt: '예전 모습으로 되돌리기 창. 백업 목록과 되돌리기 버튼' }],
        steps: ['돌아가고 싶은 때를 골라 **되돌리기**를 눌러요.'],
        tip: '④ 완성! → 💾 다음에 이어서 하기 → ⏪ 예전 모습으로 되돌리기 에 있어요. 되돌리기 전 모습도 백업되니 마음 놓고 눌러 보세요.'
      },
      {
        title: '📁 파일 저장 띠가 나왔어요',
        short: '내 컴퓨터(USB) 파일 저장에 도움이 필요할 때 나와요.',
        shots: [{ src: '25-file-banner', alt: '위쪽의 파란 띠. 파일에 이어서 저절로 저장할까요? 계속 저장하기 버튼', strip: true }],
        steps: [
          '**계속 저장하기** — 브라우저를 다시 열었을 때 한 번 눌러요. 그동안 고친 것도 바로 저장돼요.',
          '**📂 그 파일 내용 열기** — 집에서 더 나중에 고친 파일이 있을 때. 덮어쓰지 않고 먼저 물어봐요.',
          '**다시 저장하기** — USB를 뺐다면 다시 꽂고 눌러요. 안 되면 저장할 곳을 새로 골라요.'
        ],
        tip: '그 파일 내용으로 바꿔도 바꾸기 전 모습은 ⏪ 예전 모습으로 되돌리기에 남아요.'
      },
      {
        title: '친구와 같은 컴퓨터를 쓸 때',
        short: '위쪽 이름표를 눌러 내 이름을 골라요.',
        shots: [{ src: '16-switcher', alt: '누구의 포트폴리오인가요 창', wide: true }],
        steps: ['위쪽 **이름표(🙂 이름)**를 눌러요.', '**내 이름**을 눌러 이어서 해요.', '처음이면 **＋ 새 친구 포트폴리오 만들기**를 눌러요.'],
        tip: '친구 포트폴리오를 실수로 지웠다면 이 창 아래 ‘🗑️ 지운 포트폴리오 되살리기’를 눌러요.'
      }
    ]
  }
];

const FAQ = [
  ['저장 버튼이 어디 있어요?', '없어요! 쓰는 대로 이 브라우저에 저절로 저장돼요. 오른쪽 위 <b>✓ 자동 저장됨</b>을 확인하세요. USB(내 컴퓨터 파일)에도 저장하려면 <b>💾 내 컴퓨터에 자동 저장</b>을 한 번 눌러요.'],
  ['USB에 저절로 저장되게 할 수 있어요?', '네! 위쪽 <b>💾 내 컴퓨터에 자동 저장</b>을 눌러 USB에 저장할 곳을 한 번 고르면, 그다음부터 고칠 때마다 그 파일에 저장돼요. 브라우저를 다시 열면 <b>계속 저장하기</b>를 한 번 눌러요. (컴퓨터의 크롬·엣지·웨일)'],
  ['실수로 지웠어요!', '<b>④ 완성! → 💾 다음에 이어서 하기 → ⏪ 예전 모습으로 되돌리기</b>에서 되찾아요.'],
  ['집에서 이어서 하고 싶어요.', '학교에서 <b>💾 내 컴퓨터에 자동 저장</b>으로 USB에 저장 → 집에서 <b>📂 프로젝트 파일 열기</b> → <b>이 파일에 저장하기</b>. 다음 날 학교에서도 그 USB 파일을 열면 이어져요. 집에서 더 나중에 고친 파일은 덮어쓰지 않고 먼저 물어봐요.'],
  ['사진이 너무 많아서 느려요.', '<b>④ 완성! → ⚙️ 더 보기 → 🗜️ 사진 용량 줄이기</b>를 눌러요.'],
  ['휴대폰으로도 만들 수 있어요?', '네! 아래 <b>✏️ 편집 / 👀 미리보기</b> 버튼으로 바꿔 가며 만들어요. 카메라로 바로 찍을 수도 있어요.'],
  ['선생님께 어떻게 내요?', '<b>🌈 갤러리에 올리기</b>가 가장 쉬워요. 파일로 낼 때는 <b>🌐 웹페이지 파일</b>이나 <b>PDF</b>를 내요. 동영상까지 보여 주려면 <b>📦 ZIP</b>!'],
  ['다른 컴퓨터·휴대폰으로 옮길 때 뭐가 제일 확실해요?', '<b>📦 ZIP 파일</b>이에요. 사진·동영상·첨부파일 원본이 하나도 빠짐없이 들어가요. 압축을 풀고 <b>index.html</b>을 열어요. (다시 고치려면 ZIP이 아니라 <b>💾 프로젝트 파일</b>이 필요해요.)'],
  ['웹페이지 파일에서 동영상이 사진으로 나와요.', '15MB가 넘는 큰 동영상(또는 다 합쳐 50MB가 넘을 때)은 웹페이지 파일 하나에 못 넣어서 <b>사진(썸네일)</b>으로만 들어가요. 동영상까지 담으려면 <b>📦 ZIP</b>으로 저장하거나, <b>⚙️ 더 보기 → 🎬 동영상 용량 줄이기</b>를 먼저 해 보세요.'],
  ['휴대폰에서 ZIP 파일은 어떻게 열어요?', '<b>‘파일’ 앱</b>(아이폰) 또는 <b>‘내 파일’·‘Files’ 앱</b>(안드로이드)에서 ZIP을 눌러 압축을 풀고, 풀린 폴더의 <b>index.html</b>을 눌러요. 동영상이 안 열리면 <b>assets → videos</b> 폴더의 파일을 직접 눌러요.'],
  ['휴대폰에 앱처럼 아이콘을 만들 수 있어요?', '네! 위의 <a href="#install">📲 홈 화면에 앱으로 추가하기</a>를 보세요. 안드로이드·컴퓨터는 버튼 한 번, 아이폰은 공유 → 홈 화면에 추가.']
];

const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

function stepsHtml(steps, start = 1) {
  const items = steps.map((t, i) => (t ? `<li><span class="hp-n">${start + i}</span><span>${md(t)}</span></li>` : '')).join('');
  return items ? `<ol class="hp-steps hp-easy">${items}</ol>` : '';
}

function sceneHtml(s, chapterNum, i) {
  const wide = s.shots.some((x) => x.wide);
  const shots = s.shots
    .map(
      (x, k) => `<figure class="hp-shot${x.strip ? ' is-strip' : ''}">
        <button type="button" class="hp-zoom" data-zoom="${img(x.src)}" aria-label="크게 보기: ${esc(x.alt)}">
          <img src="${img(x.src)}" alt="${esc(x.alt)}" loading="${chapterNum === 1 && i === 0 && k === 0 ? 'eager' : 'lazy'}" decoding="async" />
          ${x.strip ? '' : '<span class="hp-zoom-hint" aria-hidden="true">🔍 크게 보기</span>'}
        </button>
        ${k === 1 && s.steps2 ? stepsHtml(s.steps2, 1) : ''}
      </figure>`
    )
    .join('');
  return `
    <article class="hp-scene${wide ? ' is-wide' : ''}">
      <div class="hp-shots">${shots}</div>
      <div class="hp-text">
        <h3>${esc(s.title)}</h3>
        <p class="hp-short"><span class="hp-short-tag">한 줄로</span>${md(s.short)}</p>
        ${stepsHtml(s.steps)}
        ${s.tip ? `<p class="hp-tip hp-easy">💡 ${md(s.tip)}</p>` : ''}
      </div>
    </article>`;
}

/** 📱 휴대폰으로 가져가기 — 그림으로 */
function phoneHtml() {
  return `
    <p class="hp-lead">컴퓨터에서 만든 포트폴리오를 <b>내 휴대폰</b>에서 보고 싶나요? <b>QR 찍기</b>가 가장 쉬워요!</p>
    <ol class="hp-comic" aria-label="휴대폰으로 가져가는 3단계">
      <li class="hp-panel">
        <span class="hp-panel-num">1</span>
        <div class="hp-art hp-monitor" aria-hidden="true">
          <div class="hp-monitor-screen"><img src="${img('09-gallery-share')}" alt="" loading="lazy" /></div>
          <div class="hp-monitor-stand"></div>
        </div>
        <b>컴퓨터에서 🚀 갤러리에 올리기</b>
        <small>④ 완성! → 🌈 우리 반 갤러리에 올리기</small>
      </li>
      <li class="hp-panel">
        <span class="hp-panel-num">2</span>
        <div class="hp-art hp-scan" aria-hidden="true">${scanSvg()}</div>
        <b>휴대폰 카메라로 QR 찍기</b>
        <small>화면에 나온 QR에 카메라를 대면 주소가 떠요. 그걸 눌러요!</small>
      </li>
      <li class="hp-panel">
        <span class="hp-panel-num">3</span>
        <div class="hp-art hp-phone" aria-hidden="true">
          <div class="hp-phone-screen"><img src="${img('20-phone-viewer')}" alt="" loading="lazy" /></div>
        </div>
        <b>내 작품이 휴대폰에서 열려요</b>
        <small><b>⬇️ 저장</b>을 누르면 휴대폰에 간직할 수 있어요.</small>
      </li>
    </ol>

    <div class="hp-two">
      <article class="hp-card">
        <h3>🌈 올린 뒤에 나오는 QR</h3>
        <button type="button" class="hp-zoom" data-zoom="${img('11-share-done')}" aria-label="크게 보기: 올리기 끝 화면"><img src="${img('11-share-done')}" alt="갤러리에 올렸어요 화면. 휴대폰으로 보기 QR" loading="lazy" /></button>
        <ol class="hp-steps hp-easy"><li><span class="hp-n">1</span><span>이 <b>QR</b>을 휴대폰 카메라로 찍어요.</span></li></ol>
        <p class="hp-tip hp-easy">💡 지난번에 올린 작품 QR은 <b>🌈 우리 반 갤러리에 올리기</b> 카드를 열면 언제든 다시 볼 수 있어요.</p>
      </article>
      <article class="hp-card">
        <h3>📦 ZIP 파일로 옮기기</h3>
        <ul class="hp-ways">
          <li><span aria-hidden="true">📦</span><div><b>📱 파일로 저장하기 → ZIP 파일로 저장</b></div></li>
          <li><span aria-hidden="true">💬</span><div><b>카카오톡 ‘나와의 채팅’</b> · <b>구글 드라이브·클래스룸</b> · <b>이메일</b>로 휴대폰에 보내요.</div></li>
          <li><span aria-hidden="true">🗂️</span><div>휴대폰 <b>‘파일’ 앱</b>에서 ZIP을 눌러 <b>압축 풀기</b> (아이폰은 누르면 저절로 풀려요)</div></li>
          <li><span aria-hidden="true">📄</span><div>풀린 폴더의 <b>index.html</b>을 눌러요. <b>assets</b> 폴더는 지우지 마세요.</div></li>
        </ul>
        <button type="button" class="hp-zoom" data-zoom="${img('13-phone-guide')}" aria-label="크게 보기: 휴대폰으로 옮겨서 열려면"><img src="${img('13-phone-guide')}" alt="휴대폰으로 옮겨서 열려면 안내. 4단계 그림과 index.html을 누르라는 폴더 그림" loading="lazy" /></button>
        <p class="hp-tip hp-easy">💡 휴대폰에서 동영상이 안 열리면 <b>assets → videos</b> 폴더의 동영상을 직접 눌러요. 압축 풀기가 어려우면 <b>🌐 웹페이지 파일 하나로 저장</b>해서 보내도 돼요.</p>
      </article>
    </div>

    <article class="hp-scene" id="install">
      <div class="hp-shots hp-phones">
        <div class="hp-phone hp-phone-sm"><div class="hp-phone-screen"><img src="${img('23-install-banner')}" alt="휴대폰 위쪽의 홈 화면에 앱으로 추가할까요 띠와 추가하기 버튼" loading="lazy" /></div></div>
        <div class="hp-phone hp-phone-sm"><div class="hp-phone-screen"><img src="${img('24-install-ios')}" alt="아이폰 홈 화면에 추가하기 안내 창. 공유 버튼, 홈 화면에 추가, 추가" loading="lazy" /></div></div>
      </div>
      <div class="hp-text">
        <h3>📲 홈 화면에 앱으로 추가하기</h3>
        <p class="hp-short"><span class="hp-short-tag">한 줄로</span>한 번 추가하면 🌱 아이콘만 누르면 바로 열려요.</p>
        ${stepsHtml([
          '**안드로이드·컴퓨터(크롬·엣지·웨일)** — 위쪽 띠의 **추가하기** 또는 **④ 완성! → ⚙️ 더 보기 → 📲 앱처럼 설치하기**를 누르고 **설치**!',
          '**아이폰·아이패드** — 사파리 아래쪽 **공유 버튼(□↑)** → **‘홈 화면에 추가’** → **추가**',
          '홈 화면(바탕화면)에 생긴 **🌱 내 포트폴리오** 아이콘을 눌러요.'
        ])}
        <p class="hp-tip hp-easy">⚠️ <b>아이폰·아이패드</b>는 홈 화면 앱과 사파리가 저장 공간을 따로 써요. 사파리에서 만들던 것은 💾 프로젝트 파일로 저장 → 홈 화면 앱에서 📂 프로젝트 파일 열기로 옮겨요. (안드로이드·컴퓨터는 그대로 이어져요.)</p>
        <p class="hp-tip hp-easy">⚠️ <b>카카오톡 안에서</b> 열면 저장 공간이 카카오톡 안에 따로 생겨요. 위쪽 노란 띠의 <b>방법 보기 → 크롬·사파리로 열기</b>를 눌러요.</p>
      </div>
    </article>

    <article class="hp-scene">
      <div class="hp-shots hp-phones">
        <div class="hp-phone hp-phone-sm"><div class="hp-phone-screen"><img src="${img('22-phone-app')}" alt="휴대폰에서 연 포트폴리오 만들기 화면. 아래쪽 편집, 미리보기 버튼" loading="lazy" /></div></div>
      </div>
      <div class="hp-text">
        <h3>휴대폰으로도 만들 수 있어요</h3>
        <p class="hp-short"><span class="hp-short-tag">한 줄로</span>아래 버튼으로 편집과 미리보기를 바꿔요.</p>
        ${stepsHtml(['**✏️ 편집** — 글을 쓰고 사진을 올려요.', '**👀 미리보기** — 어떻게 보이는지 확인해요.'])}
        <p class="hp-tip hp-easy">💡 휴대폰에서 만든 것도 그 휴대폰에만 저장돼요. 컴퓨터로 옮기려면 💾 프로젝트 파일로 저장하세요.</p>
      </div>
    </article>`;
}

function scanSvg() {
  // 손에 든 휴대폰이 컴퓨터 화면의 QR을 찍는 그림
  return `<svg viewBox="0 0 220 170" role="img" aria-label="휴대폰으로 QR 찍기">
    <rect x="8" y="14" width="120" height="86" rx="10" fill="#3A3247"/>
    <rect x="15" y="21" width="106" height="72" rx="6" fill="#FFFFFF"/>
    <g fill="#3A3247">
      <rect x="44" y="30" width="16" height="16"/><rect x="47" y="33" width="10" height="10" fill="#fff"/><rect x="50" y="36" width="4" height="4"/>
      <rect x="76" y="30" width="16" height="16"/><rect x="79" y="33" width="10" height="10" fill="#fff"/><rect x="82" y="36" width="4" height="4"/>
      <rect x="44" y="62" width="16" height="16"/><rect x="47" y="65" width="10" height="10" fill="#fff"/><rect x="50" y="68" width="4" height="4"/>
      <rect x="64" y="50" width="4" height="4"/><rect x="70" y="56" width="4" height="4"/><rect x="64" y="62" width="4" height="4"/><rect x="76" y="62" width="4" height="4"/>
      <rect x="82" y="70" width="4" height="4"/><rect x="70" y="72" width="4" height="4"/><rect x="88" y="54" width="4" height="4"/><rect x="58" y="50" width="4" height="4"/>
    </g>
    <rect x="52" y="100" width="32" height="8" fill="#B9AEC6"/><rect x="40" y="108" width="56" height="6" rx="3" fill="#B9AEC6"/>
    <g transform="translate(120 34) rotate(8)">
      <rect x="0" y="0" width="70" height="128" rx="14" fill="#3A3247"/>
      <rect x="5" y="10" width="60" height="104" rx="8" fill="#E7FAF4"/>
      <path d="M14 22v-6h6M50 16h6v6M56 98v6h-6M20 104h-6v-6" stroke="#3CC6A4" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="20" y="40" width="30" height="30" rx="3" fill="#fff" stroke="#3A3247" stroke-width="2"/>
      <path d="M25 45h7v7h-7zM38 45h7v7h-7zM25 58h7v7h-7z" fill="#3A3247"/>
      <rect x="13" y="80" width="44" height="12" rx="6" fill="#FF7A8A"/>
      <text x="35" y="89" font-size="8" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">열기</text>
    </g>
    <path d="M112 60 C 104 64, 104 70, 112 76" stroke="#FF2E7A" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="3 5"/>
  </svg>`;
}

function render() {
  const toc = CHAPTERS.map((c, i) => `<a href="#${c.id}"><span aria-hidden="true">${c.icon}</span>${esc(c.title)}</a>`).join('');
  const chapters = CHAPTERS.map(
    (c, i) => `
      <section class="hp-chapter" id="${c.id}">
        <h2><span class="hp-ch-icon" aria-hidden="true">${c.icon}</span>${esc(c.title)}</h2>
        ${c.special === 'phone' ? phoneHtml() : c.scenes.map((s, k) => sceneHtml(s, i + 1, k)).join('')}
      </section>`
  ).join('');
  root.innerHTML = `
    <header class="gd-top hp-top">
      <a class="gd-brand" href="./"><span aria-hidden="true">🌱</span>나의 포트폴리오 <span class="hp-brand-sub">· 📖 도움말</span></a>
      <nav class="gd-nav" aria-label="바로가기">
        <a href="./">✏️ 만들러 가기</a>
        <a href="./guide.html">👩‍🏫 선생님 안내</a>
      </nav>
    </header>
    <main class="gd-main">
      <section class="gd-hero hp-hero">
        <h1>그림으로 배우는 <em>포트폴리오 만들기</em></h1>
        <p class="gd-lead">사진 속 <b class="hp-pink">분홍 동그라미</b>가 누를 곳이에요. <b class="hp-pink">번호</b> 순서대로 따라 하면 돼요!</p>
        <div class="hp-mode" role="group" aria-label="설명 보기 방법">
          <button type="button" data-mode="easy" aria-pressed="true">🐣 아주 쉽게</button>
          <button type="button" data-mode="simple" aria-pressed="false">⚡ 간단히</button>
        </div>
      </section>
      <nav class="hp-toc" aria-label="차례">${toc}</nav>
      ${chapters}
      <section class="hp-chapter" id="faq">
        <h2><span class="hp-ch-icon" aria-hidden="true">❓</span>궁금해요</h2>
        <div class="hp-faq">${FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>
      </section>
      <p class="hp-end"><a class="btn btn-primary btn-lg" href="./">✏️ 이제 만들러 가 볼까요?</a></p>
    </main>
    <div class="hp-lightbox" id="hp-lightbox" hidden><img alt="" /><button type="button" class="btn" data-close>✕ 닫기</button><span class="hp-pan-hint">👈 옆으로 밀어서 보세요 👉</span></div>`;
}

function setMode(mode) {
  document.body.classList.toggle('hp-simple', mode === 'simple');
  root.querySelectorAll('.hp-mode button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  try {
    localStorage.setItem('help:mode', mode);
  } catch {
    /* 기억 못 해도 괜찮음 */
  }
}

render();
setBugScreen('도움말');
let saved = 'easy';
try {
  saved = localStorage.getItem('help:mode') || 'easy';
} catch {
  /* 그대로 */
}
setMode(saved === 'simple' ? 'simple' : 'easy');

// 위쪽 메뉴가 두 줄이 되는 좁은 화면에서도 차례(목차)가 그 아래에 붙도록 높이를 알려 줌
const topBar = root.querySelector('.hp-top');
if (topBar && 'ResizeObserver' in window) {
  new ResizeObserver(() => document.documentElement.style.setProperty('--hp-top-h', `${topBar.offsetHeight}px`)).observe(topBar);
}

root.addEventListener('click', (e) => {
  const mode = e.target.closest('[data-mode]');
  if (mode) setMode(mode.dataset.mode);
  const zoom = e.target.closest('[data-zoom]');
  const box = document.getElementById('hp-lightbox');
  if (zoom) {
    const small = zoom.querySelector('img');
    box.querySelector('img').src = zoom.dataset.zoom;
    box.querySelector('img').alt = small?.alt || '';
    // 휴대폰에서 가로로 긴 사진은 크게 펼쳐 옆으로 밀어 보게 함
    box.classList.toggle('is-pan', !!small && innerWidth < 700 && small.naturalWidth > small.naturalHeight * 1.2);
    box.hidden = false;
    box.scrollTo(0, 0);
    box.querySelector('[data-close]').focus();
  } else if (e.target.closest('#hp-lightbox')) {
    box.hidden = true;
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.getElementById('hp-lightbox').hidden = true;
});
