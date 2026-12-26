// 오프라인 플레이용 서비스 워커
// 코드(html·js·css)는 네트워크 우선: 새 버전이 바로 반영되고, 인터넷이 없으면 저장본으로 실행
// 그림(webp·png·svg)은 저장본 우선: 한 번 본 그림은 빠르게, 오프라인에서도 보여요
// 그림 주소의 ?v= 까지 똑같아야 저장본을 써요. 그림을 바꿀 땐 ?v= 숫자만 올리면 새 그림을 받아요
// (예전엔 ?v= 를 무시해서, 바꾼 그림 대신 예전 그림이 계속 나왔어요)
const CACHE = 'bc-v80';
const SHELL = ['./', './index.html', './manifest.json', './css/style.css', './js/main.js', './img/icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\.(mp4|webm)$/i.test(url.pathname)) return;   // 영상은 브라우저가 나눠 받아요(Range). 서비스 워커를 거치면 아이폰에서 안 나올 수 있어 그대로 둬요
  const isImg = /\.(webp|png|jpg|jpeg|svg|gif)$/i.test(url.pathname);
  if (isImg) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }))));
    return;
  }
  // cache: 'no-cache' — 브라우저가 들고 있는 옛 파일(최대 10분) 대신 서버에 새 버전이 있는지 꼭 확인해요
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))));
});
