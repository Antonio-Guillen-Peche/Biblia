// Guarda la página y los textos para usarlos sin conexión. El modelo lo guarda la propia página.
const C = 'asistente-pagina-6', base = self.registration.scope;
const FIJOS = ['./', 'motor.js', 'app.js', 'indice.json', 'manrope.woff2', 'ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', '../v2/libros/indice.json', ...Array.from({ length: 73 }, (_, i) => '../v2/libros/' + String(i + 1).padStart(2, '0') + '.json')];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(FIJOS.map((f) => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('asistente-pagina-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url); u.search = ''; u.hash = '';
  // La página, siempre la última si hay conexión; lo demás, lo guardado.
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(base, k)); } return r; }).catch(() => caches.match(base)));
  else if (/\/(motor\.js|app\.js|indice\.json)$/.test(u.pathname)) e.respondWith(fetch(e.request).catch(() => caches.match(u.href)));
  else e.respondWith(caches.match(u.href).then((r) => r || fetch(e.request)));
});
