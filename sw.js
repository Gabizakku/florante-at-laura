/* Offline copy of the whole game. Bump CACHE whenever anything in assets/ changes. */
const CACHE = 'fl-game-v7';
const CORE = ['./', './index.html', './style.css', './app.js', './scenes.js', './kabanata.js', './heads.js', './manifest.webmanifest', './assets/icons/icon-192.png', './assets/audio/music_medieval.mp3'];
const ART = [
  './assets/art/adolfo.webp',
  './assets/art/aladin.webp',
  './assets/art/bg_cell.webp',
  './assets/art/bg_dungeon.webp',
  './assets/art/bg_forest.webp',
  './assets/art/bg_gate.webp',
  './assets/art/bg_glade.webp',
  './assets/art/bg_hall.webp',
  './assets/art/bg_hills.webp',
  './assets/art/bg_throne.webp',
  './assets/art/bg_tree.webp',
  './assets/art/burger.webp',
  './assets/art/castle.webp',
  './assets/art/castle_far.webp',
  './assets/art/ch_castle.webp',
  './assets/art/church.webp',
  './assets/art/duke.webp',
  './assets/art/fig_flerida.webp',
  './assets/art/fig_florante.webp',
  './assets/art/fig_laura.webp',
  './assets/art/fig_menandro.webp',
  './assets/art/flerida.webp',
  './assets/art/flerida_kneel.webp',
  './assets/art/flerida_knight.webp',
  './assets/art/florante.webp',
  './assets/art/florante_sad.webp',
  './assets/art/guard.webp',
  './assets/art/kawal.webp',
  './assets/art/king.webp',
  './assets/art/knight_gold.webp',
  './assets/art/knight_purple.webp',
  './assets/art/knight_red.webp',
  './assets/art/laura.webp',
  './assets/art/menandro.webp',
  './assets/art/pic_33_1.webp',
  './assets/art/pic_33_2.webp',
  './assets/art/pic_33_3.webp',
  './assets/art/pic_33_4.webp',
  './assets/art/pic_34_1.webp',
  './assets/art/pic_34_2.webp',
  './assets/art/pic_34_3.webp',
  './assets/art/pic_34_4.webp',
  './assets/art/pic_35_1.webp',
  './assets/art/pic_35_2.webp',
  './assets/art/pic_35_3.webp',
  './assets/art/pic_35_4.webp',
  './assets/art/scroll.webp',
  './assets/art/seq_1.webp',
  './assets/art/seq_2.webp',
  './assets/art/seq_3.webp',
  './assets/art/seq_4.webp',
  './assets/art/seq_5.webp',
  './assets/art/sultan.webp',
  './assets/art/th26.webp',
  './assets/art/th27.webp',
  './assets/art/th28.webp',
  './assets/art/th29.webp',
  './assets/art/th30.webp',
  './assets/art/th31.webp',
  './assets/art/title.webp',
  './assets/art/villager.webp',
  './assets/fonts/Nunito-Italic.woff',
  './assets/fonts/Nunito.woff'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE).then(() => Promise.allSettled(ART.map((a) => c.add(a))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.startsWith('fl-game-')).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const keep = (res) => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; };
  const media = url.pathname.includes('/assets/');
  e.respondWith(media
    ? caches.match(req).then((hit) => hit || fetch(req).then(keep))
    : fetch(req).then(keep).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))));
});
