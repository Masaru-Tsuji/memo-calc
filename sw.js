// オフライン用：一度開いたら、電波がなくても起動できるようにファイルを端末に保存する
// 更新したら下の版番号を1つ上げる
const C = 'memo-calc-v3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  // GitHub の10分キャッシュを使わず、必ずサーバーから最新を取り直す
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const mine = u.origin === location.origin, font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!mine && !font) return;
  // 保存済みのものをすぐ出し、電波があれば裏で最新に入れ替える（次に開いたときに反映）
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: mine });
    const req = mine ? new Request(u.href, { cache: 'no-cache' }) : e.request;
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (mine ? c.match('./index.html') : Response.error());
  }));
});
