// 離線快取：網頁、雪道資料存在手機裡，山上沒訊號也打得開。
const V = 'ski-v2', RT = V + '-rt';
const CORE = ['./', './index.html', './manifest.json', './icon-180.png',
  './data/pistes-kagura.json', './data/pistes-ishiuchi.json', './data/pistes-kandatsu.json'];
const LEAFLET = ['https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'];

// 餐廳示意圖（Wikimedia Commons），跟 index.html 的 FOOD_IMG 一樣
const PHOTOS = [
  "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/Shabu-shabu_Sapporo.jpg/330px-Shabu-shabu_Sapporo.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Tonkatsu_Menu%2C_Tonkatsu_Tombo%2C_Paris_6_December_2016.jpg/330px-Tonkatsu_Menu%2C_Tonkatsu_Tombo%2C_Paris_6_December_2016.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/%E5%B3%A0%E3%81%AE%E9%87%9C%E3%82%81%E3%81%9720190519-P1010855.jpg/330px-%E5%B3%A0%E3%81%AE%E9%87%9C%E3%82%81%E3%81%9720190519-P1010855.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Tempura_and_Hegisoba_in_Yuzawa.jpg/330px-Tempura_and_Hegisoba_in_Yuzawa.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Sashimi_(8019630191).jpg/330px-Sashimi_(8019630191).jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Cooking_yakitori.jpg/330px-Cooking_yakitori.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Yakiniku_002.jpg/330px-Yakiniku_002.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Pizza_Margherita_stu_spivack.jpg/330px-Pizza_Margherita_stu_spivack.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Tsukemen_at_a_Tokyo_restaurant.jpg/330px-Tsukemen_at_a_Tokyo_restaurant.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3b/Hakata_Style_48-Hour_Tonkotsu_Ramen.jpg/330px-Hakata_Style_48-Hour_Tonkotsu_Ramen.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/%E3%83%97%E3%83%AC%E3%83%9F%E3%82%A2%E3%83%A0%E3%83%AD%E3%83%BC%E3%83%AB%E3%82%B1%E3%83%BC%E3%82%AD.jpg/330px-%E3%83%97%E3%83%AC%E3%83%9F%E3%82%A2%E3%83%A0%E3%83%AD%E3%83%BC%E3%83%AB%E3%82%B1%E3%83%BC%E3%82%AD.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Big_Timber_Brewing_flight_of_beer.jpg/330px-Big_Timber_Brewing_flight_of_beer.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Ponshu-kan%2C_Echigo-Yuzawa%2C_Niigata%2C_%E8%B6%8A%E5%BE%8C%E6%B9%AF%E6%B2%A2%E9%A7%85%E3%81%AE%E3%81%BD%E3%82%93%E3%81%97%E3%82%85%E9%A4%A8.jpg/330px-Ponshu-kan%2C_Echigo-Yuzawa%2C_Niigata%2C_%E8%B6%8A%E5%BE%8C%E6%B9%AF%E6%B2%A2%E9%A7%85%E3%81%AE%E3%81%BD%E3%82%93%E3%81%97%E3%82%85%E9%A4%A8.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Glowing_cocktail.jpg/330px-Glowing_cocktail.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/01-karaoke-mikro.JPG/330px-01-karaoke-mikro.JPG"
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await c.addAll(CORE);
    const rt = await caches.open(RT);          // 地圖程式：抓不到也不影響安裝
    await Promise.all(LEAFLET.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && rt.put(u, r)).catch(() => {})));
    await Promise.all(PHOTOS.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && rt.put(u, r)).catch(() => {})));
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
  if (u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'unpkg.com' || u.hostname === 'upload.wikimedia.org') {   // Leaflet：存過就用存的
    e.respondWith(caches.open(RT).then(c => c.match(req.url).then(m => m || fetch(req.url, { mode: 'cors' }).then(res => { if (res.ok) c.put(req.url, res.clone()); return res; }).catch(() => fetch(req)))));
  }
});
