// Service Worker: precarga el "shell" y sirve red-primero (siempre datos frescos) con respaldo offline.
const CACHE = 'catalogoexpress-v1';
const SHELL = [
  './', 'index.html', 'config-tienda.js', 'manifest.json', 'css/styles.css',
  'js/main.js', 'js/utils.js', 'js/state.js', 'js/theme.js', 'js/components.js', 'js/cart.js',
  'js/whatsapp.js', 'js/shop.js', 'js/cartui.js', 'js/editor.js', 'icons/icon.svg', 'icons/icon-192.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // imágenes externas y wa.me: red directa
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))),
  );
});
