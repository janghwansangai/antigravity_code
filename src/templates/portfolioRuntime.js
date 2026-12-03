/**
 * 포트폴리오 화면의 작은 동작들: 분류 버튼 · 슬라이드 넘기기 · 사진 크게 보기
 *
 * 앱 미리보기와 내보낸 HTML 파일(ZIP/단일 파일)이 이 함수 하나를 함께 씁니다.
 * 내보낼 때는 이 파일의 소스 텍스트가 그대로 <script> 안에 들어가므로
 * import나 바깥 변수 없이 이 함수 안에서만 완결되게 작성해야 합니다.
 *
 * root: .pf 요소를 담고 있는 상자. 미리보기를 다시 그린 뒤에 다시 호출하면
 *       고른 분류와 보고 있던 슬라이드 위치가 그대로 유지됩니다.
 */
export function attachPortfolioInteractions(root) {
  if (!root) return;

  var st = root.__pfState;
  if (!st) {
    st = root.__pfState = { filter: 'all', slide: 0 };
    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
  }
  apply();
  watchVideos();

  function pf() {
    return root.querySelector('.pf');
  }

  function visibleWorks(el) {
    return Array.prototype.filter.call(el.querySelectorAll('.pf-work'), function (w) {
      return st.filter === 'all' || w.getAttribute('data-kind') === st.filter;
    });
  }

  function apply() {
    var el = pf();
    if (!el) return;

    if (st.filter !== 'all' && !el.querySelector('[data-pf-filter="' + st.filter + '"]')) {
      st.filter = 'all';
    }
    el.setAttribute('data-filter', st.filter);

    // 같은 사진을 두 번 넣지 않으려고 비워 둔 그림(data-pf-same)을 원래 사진 주소로 채움
    var byId = {};
    Array.prototype.forEach.call(el.querySelectorAll('[data-pf-id]'), function (m) {
      // 동영상은 표지 그림(poster) 주소, 그림은 src 주소
      byId[m.getAttribute('data-pf-id')] = m.tagName === 'VIDEO' ? m.getAttribute('poster') : m.getAttribute('src');
    });
    Array.prototype.forEach.call(el.querySelectorAll('[data-pf-same]'), function (m) {
      var src = byId[m.getAttribute('data-pf-same')];
      if (src && m.getAttribute('src') !== src) m.setAttribute('src', src);
    });
    Array.prototype.forEach.call(el.querySelectorAll('[data-pf-filter]'), function (b) {
      var on = b.getAttribute('data-pf-filter') === st.filter;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    if (!el.classList.contains('pf-t-showcase')) return;
    var list = visibleWorks(el);
    var count = el.querySelector('.pf-slide-count');
    Array.prototype.forEach.call(el.querySelectorAll('.pf-work'), function (w) {
      w.classList.remove('is-current');
    });
    if (!list.length) {
      if (count) count.textContent = '0 / 0';
      return;
    }
    st.slide = ((st.slide % list.length) + list.length) % list.length;
    list[st.slide].classList.add('is-current');
    if (count) count.textContent = st.slide + 1 + ' / ' + list.length;
  }

  // 압축을 푼 폴더의 동영상(assets/videos/…)은 휴대폰 '파일' 앱에서 연 페이지에서
  // 못 트는 경우가 있어요. 그때는 썸네일을 보여 주고 파일 위치를 알려 줍니다.
  function watchVideos() {
    Array.prototype.forEach.call(root.querySelectorAll('video[src]'), function (v) {
      var src = v.getAttribute('src') || '';
      if (v.__pfWatch || /^(blob|data|https?):/i.test(src)) return;
      v.__pfWatch = true;
      if (v.error || v.networkState === 3) videoBroken(v);
      else v.addEventListener('error', function () { videoBroken(v); });
    });
  }

  function videoBroken(v) {
    var fig = v.closest('.pf-video');
    if (!fig || fig.classList.contains('is-broken')) return;
    fig.classList.add('is-still', 'is-broken');
    var src = v.getAttribute('src') || '';
    var name = src.split('/').pop();
    var folder = src.split('/').slice(0, -1).join(' → ');
    var note = document.createElement('small');
    note.className = 'pf-video-help';
    note.textContent = '📂 여기서는 동영상이 바로 안 열려요. 압축을 푼 폴더에서 ' + (folder ? '‘' + folder + '’ 폴더의 ' : '') + '‘' + name + '’ 파일을 눌러 보세요.';
    var cap = fig.querySelector('figcaption');
    if (!cap) {
      cap = document.createElement('figcaption');
      fig.appendChild(cap);
    }
    cap.appendChild(note);
  }

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var fb = t.closest('[data-pf-filter]');
    if (fb && root.contains(fb)) {
      st.filter = fb.getAttribute('data-pf-filter');
      st.slide = 0;
      apply();
      return;
    }

    var sb = t.closest('[data-pf-slide]');
    if (sb && root.contains(sb)) {
      st.slide += sb.getAttribute('data-pf-slide') === 'next' ? 1 : -1;
      apply();
      return;
    }

    // 모아 보기의 동영상 썸네일 → 그 활동의 동영상으로 이동해 재생
    var thumb = t.closest('.pf-album .pf-video img[data-pf-same]');
    if (thumb && root.contains(thumb)) {
      var vid = null;
      Array.prototype.forEach.call(root.querySelectorAll('.pf-works video[data-pf-id]'), function (v) {
        if (v.getAttribute('data-pf-id') === thumb.getAttribute('data-pf-same')) vid = v;
      });
      if (vid) {
        st.filter = 'all';
        apply();
        vid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        try { vid.play(); } catch (err) { /* 자동 재생이 막히면 그대로 */ }
        return;
      }
    }

    var img = t.closest('.pf-fig img, .pf-doc-page');
    if (img && root.contains(img)) {
      openLightbox(img);
      return;
    }

    // 내려받기 버튼: 옆의 PDF 링크 주소로 파일을 내려받습니다.
    var dl = t.closest('[data-pf-download]');
    if (dl && root.contains(dl)) {
      var link = dl.parentNode && dl.parentNode.querySelector('a[data-pf-file]');
      if (link) saveFile(link.getAttribute('href'), link.getAttribute('data-name') || 'file.pdf');
      return;
    }

    // 파일 하나로 저장한 페이지 안의 PDF(data: 주소)는 브라우저가 새 창으로 바로 열지 못하므로
    // 잠깐 Blob 주소로 바꿔서 엽니다. 창이 막히면 내려받기로 대신합니다.
    var pdf = t.closest('a[data-pf-file="pdf"]');
    if (pdf && root.contains(pdf) && /^data:/i.test(pdf.getAttribute('href') || '')) {
      e.preventDefault();
      var url = toBlobUrl(pdf.getAttribute('href'));
      var win = url && window.open(url, '_blank');
      if (!win) saveFile(pdf.getAttribute('href'), pdf.getAttribute('data-name') || 'file.pdf');
    }
  }

  function toBlobUrl(href) {
    if (!/^data:/i.test(href || '')) return href;
    try {
      var comma = href.indexOf(',');
      var mime = href.slice(5, comma).split(';')[0] || 'application/octet-stream';
      var bin = atob(href.slice(comma + 1));
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([bytes], { type: mime }));
      setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
      return url;
    } catch (err) {
      return '';
    }
  }

  function saveFile(href, name) {
    var url = toBlobUrl(href);
    if (!url) return;
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function onKey(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var tag = (e.target && e.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable)) return;
    if (document.querySelector('.pf-lightbox')) return;
    var el = pf();
    if (!el || !el.classList.contains('pf-t-showcase') || !el.offsetParent) return;
    st.slide += e.key === 'ArrowRight' ? 1 : -1;
    apply();
  }

  function openLightbox(img) {
    var box = document.createElement('div');
    box.className = 'pf-lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '사진 크게 보기');

    var big = document.createElement('img');
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || '';
    box.appendChild(big);

    var fig = img.closest('.pf-fig, .pf-doc');
    var cap = fig && fig.querySelector('figcaption');
    if (cap && cap.textContent.trim()) {
      var p = document.createElement('p');
      p.textContent = cap.textContent.trim();
      box.appendChild(p);
    }

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'pf-lightbox-close';
    close.textContent = '닫기 ✕';
    box.appendChild(close);

    function done() {
      box.remove();
      document.removeEventListener('keydown', esc);
      if (img.focus) img.focus({ preventScroll: true });
    }
    function esc(ev) {
      if (ev.key === 'Escape') done();
    }
    box.addEventListener('click', done);
    document.addEventListener('keydown', esc);
    document.body.appendChild(box);
    close.focus();
  }
}
