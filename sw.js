// Generado por scripts/offline.mjs. No editar.
const CACHE = 'biblia-ce73049b9e88';
const ARCHIVOS = ["./","adviento.webp","assets/index-Bjo2LkJl.css","assets/index-C5j_kiIS.js","assets/manrope-cyrillic-ext-wght-normal-CjXd_BBD.woff2","assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","assets/manrope-greek-wght-normal-DYTlBpHj.woff2","assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2","cuaresma.webp","emaus.webp","galilea.svg","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","llamada.webp","manifest.webmanifest","navidad.webp","nicodemo.webp","oracion.webp","pascua.webp","samaritana.webp","semana-santa.webp","senor.webp","virgen.webp"];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // La portada no lleva una huella en su nombre. Evitar que HTTP nos devuelva la antigua.
    const rutas = ARCHIVOS.map(ruta => new Request(new URL(ruta === './' ? './?edicion=' + CACHE : ruta, self.registration.scope), {cache:'reload'}));
    await cache.addAll(rutas);
  })());
});
self.addEventListener("message", e => { if(e.data?.type==="INSTALAR_BIBLIA")e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('biblia-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const base = self.registration.scope;
  if (!url.href.startsWith(base)) return;
  const pagina = e.request.mode === 'navigate';
  // Una navegación a otra edición debe llegar a su propio servicio.
  if (pagina && url.pathname !== new URL(base).pathname &&
      url.pathname !== new URL('index.html', base).pathname) return;
  e.respondWith(
    caches.open(CACHE).then(c=>c.match(pagina ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)),
  );
});
