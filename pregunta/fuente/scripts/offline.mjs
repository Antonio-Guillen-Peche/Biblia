// Genera dist/sw.js con la lista de todos los archivos de la app, para leer sin conexión.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = 'dist';
const archivos = [];
(function recorrer(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) recorrer(p);
    else if (n !== 'sw.js') archivos.push(relative(dist, p).split('\\').join('/'));
  }
})(dist);
archivos.sort();
const h = createHash('sha256');
for (const a of archivos) h.update(a).update(readFileSync(join(dist, a)));
const version = h.digest('hex').slice(0, 12);
const versionApp = JSON.parse(readFileSync('package.json', 'utf8')).version;
const modulo = archivos.find(p => p.startsWith('assets/index-') && p.endsWith('.js'));
const hoja = archivos.find(p => p.startsWith('assets/index-') && p.endsWith('.css'));

writeFileSync(
  join(dist, 'sw.js'),
  `// Generado por scripts/offline.mjs. No editar.
const CACHE = 'pregunta:app:${version}';
const EDICION = ${JSON.stringify(versionApp)};
const ARCHIVOS = ${JSON.stringify(archivos.filter((a) => a !== 'index.html'))};
// El texto de la Biblia no cambia con cada versión: se guarda aparte y solo una vez.
const TEXTOS = 'pregunta:textos:1';
const LIBROS = ['indice', ...Array.from({ length: 73 }, (_, i) => String(i + 1).padStart(2, '0'))].map(n => new URL('../v2/libros/' + n + '.json', self.registration.scope).href);
const RECURSOS_PORTADA = ${JSON.stringify([modulo, hoja])};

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
`,
);
console.log('sw.js: versión', version, '·', archivos.length, 'archivos');

