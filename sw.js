/* examath PWA 서비스 워커
   - 앱 셸(HTML/CSS/JS/아이콘)을 캐시해 오프라인 실행 + 설치 지원
   - 전략: 앱 셸은 캐시 우선(백그라운드 갱신), 그 외 same-origin GET은 네트워크 우선
   - 앱 업데이트 시 아래 CACHE 버전 숫자만 올리면 됨 */
const CACHE = 'examath-v1';

const SHELL = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './js/audio.js',
  './js/state.js',
  './js/problems.js',
  './js/chara.js',
  './js/blocks.js',
  './js/stairs.js',
  './js/clouds.js',
  './js/stages.js',
  './js/arcade.js',
  './js/main.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // 개별 실패가 전체 설치를 막지 않도록 하나씩 담는다
      .then((c) => Promise.allSettled(SHELL.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // 앱 셸 & 페이지 이동: 캐시 우선 + 백그라운드 갱신(stale-while-revalidate)
  const isShellAsset = /\.(js|css|png|html|json)$/.test(url.pathname);
  if (sameOrigin && (req.mode === 'navigate' || isShellAsset)) {
    e.respondWith(
      caches.match(req).then((cached) => {
        const fetching = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || fetching;
      })
    );
    return;
  }

  // 그 외(외부 폰트 등): 네트워크 우선, 실패 시 캐시
  e.respondWith(fetch(req).catch(() => caches.match(req)));
});
