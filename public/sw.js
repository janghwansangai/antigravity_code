/*
 * 서비스 워커: 홈 화면 앱으로 설치할 수 있게 하고, 인터넷이 잠깐 끊겨도 앱 화면이 열리게 합니다.
 *
 * - 페이지(html): 언제나 인터넷에서 새로 받고, 끊겼을 때만 저장해 둔 것을 씀 → 새 버전이 바로 보임
 * - /assets/ (이름에 해시가 붙은 JS·CSS): 한 번 받으면 저장해 둔 것을 씀
 * - 그 밖의 같은 사이트 파일(도움말 그림 등): 인터넷 먼저, 끊기면 저장해 둔 것
 * - 다른 사이트(글꼴, 갤러리 서버 등)와 GET이 아닌 요청은 손대지 않음
 *
 * 학생이 만든 포트폴리오(IndexedDB)는 전혀 건드리지 않습니다.
 */
const CACHE = 'portfolio-app-v1';
const ASSET_MAX = 80;

const okToKeep = (res) => res && res.ok && res.type === 'basic' && !res.redirected;

// 처음 설치될 때: 첫 화면(포트폴리오 만들기)과 그 화면이 쓰는 JS·CSS를 미리 저장
// (처음 열 때는 서비스 워커가 아직 없어서 저절로 저장되지 않음)
async function precacheApp() {
  const cache = await caches.open(CACHE);
  const appUrl = new URL('./', self.registration.scope).href;
  const res = await fetch(appUrl, { cache: 'no-cache' });
  if (!okToKeep(res)) return;
  const html = await res.clone().text();
  await cache.put(appUrl, res);
  const urls = new Set();
  for (const m of html.matchAll(/(?:src|href)="((?:\.\/|\/)?assets\/[^"]+)"/g)) urls.add(new URL(m[1], appUrl).href);
  await Promise.all(
    [...urls].map(async (u) => {
      try {
        const r = await fetch(u);
        if (okToKeep(r)) await cache.put(u, r);
      } catch {
        /* 하나 못 받아도 괜찮아요 — 다음에 열 때 저장돼요 */
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheApp().catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('portfolio-app-') && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

async function trimAssets(cache) {
  const keys = (await cache.keys()).filter((r) => new URL(r.url).pathname.includes('/assets/'));
  for (const r of keys.slice(0, Math.max(0, keys.length - ASSET_MAX))) await cache.delete(r);
}

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (okToKeep(res)) cache.put(request, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = (await cache.match(request, { ignoreSearch: true })) || (fallbackUrl && (await cache.match(fallbackUrl)));
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (okToKeep(res)) {
    await cache.put(request, res.clone()).catch(() => {});
    trimAssets(cache).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (request.mode === 'navigate') {
    // 포트폴리오 만들기 화면(첫 화면)은 끊겼을 때 저장해 둔 첫 화면으로 열어요
    const isApp = /\/(index(\.html)?)?$/.test(url.pathname);
    event.respondWith(networkFirst(request, isApp ? new URL('./', self.registration.scope).href : ''));
    return;
  }
  if (url.pathname.includes('/assets/')) {
    event.respondWith(cacheFirst(request));
    return;
  }
  event.respondWith(networkFirst(request));
});
