// 離線快取：網頁、雪道資料存在手機裡，山上沒訊號也打得開。
const V = 'ski-v1', RT = V + '-rt';
const CORE = ['./', './index.html', './manifest.json', './icon-180.png',
  './data/pistes-kagura.json', './data/pistes-ishiuchi.json', './data/pistes-kandatsu.json'];
const LEAFLET = ['https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await c.addAll(CORE);
    const rt = await caches.open(RT);          // 地圖程式：抓不到也不影響安裝
    await Promise.all(LEAFLET.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && rt.put(u, r)).catch(() => {})));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== RT).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 自己網站的檔案：先連網路拿最新的，3.5 秒沒回應或沒網路就用手機裡存的
function netFirst(req) {
  return new Promise(resolve => {
    let done = false;
    const fromCache = () => caches.match(req, { ignoreSearch: true }).then(m => m || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
    const finish = r => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => fromCache().then(finish), 3500);
    fetch(req).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); }
      clearTimeout(timer); finish(res);
    }).catch(() => { clearTimeout(timer); fromCache().then(m => finish(m || Response.error())); });
  });
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) { e.respondWith(netFirst(req)); return; }
  if (u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'unpkg.com') {   // Leaflet：存過就用存的
    e.respondWith(caches.open(RT).then(c => c.match(req.url).then(m => m || fetch(req.url, { mode: 'cors' }).then(res => { if (res.ok) c.put(req.url, res.clone()); return res; }))));
  }
});
