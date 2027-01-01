// Generado por scripts/offline.mjs. No editar.
const CACHE = 'pregunta:app:184b02a61cff';
const EDICION = "1.0.12";
const ARCHIVOS = ["assets/index-CmypX4M1.css","assets/index-DYpBYSaY.js","assets/manrope-cyrillic-ext-wght-normal-CjXd_BBD.woff2","assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","assets/manrope-greek-wght-normal-DYTlBpHj.woff2","assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","manifest.webmanifest","motor/indice.json","motor/ort-wasm-simd-threaded.mjs","motor/ort.wasm.min.mjs"];
// El texto de la Biblia no cambia con cada versión: se guarda aparte y solo una vez.
const TEXTOS = 'pregunta:textos:1';
const LIBROS = ['indice', ...Array.from({ length: 73 }, (_, i) => String(i + 1).padStart(2, '0'))].map(n => new URL('../v2/libros/' + n + '.json', self.registration.scope).href);
const RECURSOS_PORTADA = ["assets/index-DYpBYSaY.js","assets/index-CmypX4M1.css"];

async function descargarPortada() {
  for (const edicion of [CACHE, CACHE + '-' + Date.now()]) {
    const url = new URL('./', self.registration.scope);
    url.searchParams.set('edicion', edicion);
    const respuesta = await fetch(url, {cache:'reload'});
    if (!respuesta.ok) continue;
    const html = await respuesta.clone().text();
    // Durante la publicación puede llegar el HTML de la versión anterior.
    if (RECURSOS_PORTADA.every(archivo => html.includes('./' + archivo + '"'))) return respuesta;
  }
  throw new Error('La portada aún no corresponde a esta edición');
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const portada = await descargarPortada();
    const cache = await caches.open(CACHE);
    const rutas = ARCHIVOS.map(ruta => new Request(new URL(ruta, self.registration.scope), {cache:'reload'}));
    await cache.addAll(rutas);
    await cache.put('./', portada);
    const textos = await caches.open(TEXTOS);
    await Promise.all(LIBROS.map(async u => { if (!await textos.match(u)) await textos.add(u); }));
  })());
});
self.addEventListener('message', e => {
  if (e.data?.type === 'INSTALAR_PREGUNTA') e.waitUntil(self.skipWaiting());
  else if (e.data?.tipo === 'version-activa') e.ports[0]?.postMessage({version: EDICION});
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pregunta:app:') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (LIBROS.includes(url.href)) return e.respondWith(caches.match(url.href, { cacheName: TEXTOS }).then(r => r || fetch(e.request)));
  if (!url.href.startsWith(self.registration.scope)) return;
  const pagina = e.request.mode === 'navigate';
  e.respondWith(
    caches.open(CACHE).then(c=>c.match(pagina ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)),
  );
});
