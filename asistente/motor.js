// Buscador por sentido. No redacta nada: elige pasajes y devuelve el texto literal de la Biblia.
import * as ort from './ort.wasm.min.mjs';
const json = async (u) => { const r = await fetch(u); if (!r.ok) throw Error('Sin conexión'); return r.json(); };
const plano = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ——— Texto de la Biblia, leído de los mismos archivos que usa la app ———
let libros, textos, datos;
const cacheVersos = new Map();
export const nombres = () => libros;
function versos(b, c) {
  const clave = b + '/' + c;
  if (cacheVersos.has(clave)) return cacheVersos.get(clave);
  const sal = []; let titulo = '', actual = null;
  for (const [tipo, cuerpo] of textos[b][c - (libros[b].pr ? 0 : 1)]) {
    if (tipo === 'T' || tipo === 't') { titulo = cuerpo; continue; }
    if (!Array.isArray(cuerpo)) continue;
    for (const x of cuerpo) {
      if (typeof x === 'number' || Array.isArray(x)) sal.push(actual = { n: String(Array.isArray(x) ? x[0] : x), t: titulo, x: '' });
      else if (actual) actual.x += (actual.x && !actual.x.endsWith(' ') ? ' ' : '') + x;
    }
  }
  for (const v of sal) v.x = v.x.replaceAll('\u00ad', '').replace(/\s+/g, ' ').trim();
  const llenos = sal.filter((v) => v.x);
  cacheVersos.set(clave, llenos);
  return llenos;
}
const id = (n) => n.match(/^\d+[a-z]{0,2}/i)?.[0].toLowerCase() ?? '';
export function pasaje([b, c, desde, cuantos]) {
  const vs = versos(b, c).slice(desde, desde + cuantos), de = id(vs[0].n), a = id(vs.at(-1).n);
  return { b, c, titulo: vs[0].t, versos: vs.map((v) => [v.n, v.x]),
    cita: (libros[b].a === 'Sal' ? 'Salmo ' + c : libros[b].n + ' ' + c) + ', ' + de + (a !== de ? '-' + a : ''),
    enlace: '../v2/#/l/' + (b + 1) + '/' + c + '/' + de + (a !== de ? '-' + a : '') };
}

// ——— Búsqueda por palabras ———
const VACIAS = new Set('el la los las un una unos unas de del al a en y o que se lo le su sus por para con no es son me mi mis yo tu te como cuando donde cual quien este esta ha he hay mas muy si ya ser sobre dice'.split(' '));
const raices = (s) => (plano(s).match(/[a-z0-9]+/g) ?? []).filter((w) => !VACIAS.has(w)).map((w) => w.length > 4
  ? w.replace(/(ciones|mente|amos|aron|eron|ando|iendo|ados|adas|idos|idas|ado|ada|ido|ida|es|os|as|ar|er|ir|an|en|o|a|e|s)$/, '') : w);
let inverso, largos, media;
function indexar() {
  inverso = new Map(); largos = [];
  datos.p.forEach((p, i) => {
    const vs = versos(p[0], p[1]).slice(p[2], p[2] + p[3]), t = raices(vs[0].t), lista = [...t, ...t, ...raices(vs.map((v) => v.x).join(' '))], n = new Map();
    for (const w of lista) n.set(w, (n.get(w) ?? 0) + 1);
    largos.push(lista.length);
    for (const [w, k] of n) { let e = inverso.get(w); if (!e) inverso.set(w, e = []); e.push(i, k); }
  });
  media = largos.reduce((a, b) => a + b, 0) / largos.length;
}
function porPalabras(q) {
  const s = new Float32Array(datos.p.length); let max = 0;
  for (const w of new Set(raices(q))) {
    const e = inverso.get(w); if (!e) continue;
    const n = e.length / 2, idf = Math.log(1 + (s.length - n + .5) / (n + .5));
    for (let j = 0; j < e.length; j += 2) { const i = e[j], k = e[j + 1]; s[i] += idf * k * 2.2 / (k + 1.2 * (.25 + .75 * largos[i] / media)); if (s[i] > max) max = s[i]; }
  }
  return max ? s.map((x) => x / max) : s;
}

// ——— Búsqueda por sentido: multilingual-e5-small (licencia MIT), con el vocabulario reducido al español ———
let piezas, sesion, vectores, guia, mayor = 1;
export function trocear(texto) { // segmentación Unigram: la partición más probable
  const s = '▁' + texto.normalize('NFKC').replace(/\s+/g, ' ').trim().replaceAll(' ', '▁'), n = s.length;
  const mejor = new Float64Array(n + 1).fill(-Infinity), de = new Int32Array(n + 1), con = new Int32Array(n + 1); mejor[0] = 0;
  for (let i = 0; i < n; i++) {
    if (mejor[i] === -Infinity) continue;
    let una = false;
    for (let l = 1; l <= mayor && i + l <= n; l++) {
      const p = piezas.get(s.slice(i, i + l)); if (!p) continue;
      if (l === 1) una = true;
      if (mejor[i] + p[1] > mejor[i + l]) { mejor[i + l] = mejor[i] + p[1]; de[i + l] = i; con[i + l] = p[0]; }
    }
    if (!una && mejor[i] - 30 > mejor[i + 1]) { mejor[i + 1] = mejor[i] - 30; de[i + 1] = i; con[i + 1] = 3; }
  }
  const ids = [];
  for (let i = n; i > 0; i = de[i]) if (con[i] !== 3 || ids.at(-1) !== 3) ids.push(con[i]);
  return [0, ...ids.reverse(), 2];
}
async function vector(q) {
  const ids = trocear('query: ' + q).slice(0, 200), n = ids.length, t = (v) => new ort.Tensor('int64', BigInt64Array.from(v, BigInt), [1, n]);
  const en = { input_ids: t(ids), attention_mask: t(ids.map(() => 1)), token_type_ids: t(ids.map(() => 0)) };
  const sal = (await sesion.run(Object.fromEntries(sesion.inputNames.map((k) => [k, en[k]]))))[sesion.outputNames[0]].data, v = new Float32Array(384);
  for (let i = 0; i < sal.length; i++) v[i % 384] += sal[i];
  const m = Math.hypot(...v); return v.map((x) => x / m);
}
const producto = (M, f, v) => { let s = 0; for (let j = 0, o = f * 384; j < 384; j++) s += M[o + j] * v[j]; return s; };

export async function cargarTextos() {
  [libros, datos] = await Promise.all([json('../v2/libros/indice.json'), json('indice.json')]);
  textos = await Promise.all(libros.map((_, i) => json('../v2/libros/' + String(i + 1).padStart(2, '0') + '.json')));
  indexar();
}
const PESADOS = ['modelo.onnx', 'ort-wasm-simd-threaded.wasm', 'vectores.bin', 'piezas.json', 'guia.bin'];
const TAMANO = 58329000, ALMACEN = 'asistente-modelo-1';
export async function modeloGuardado() {
  try { const c = await caches.open(ALMACEN); return (await Promise.all(PESADOS.map((f) => c.match(new URL(f, location.href).href)))).every(Boolean); } catch { return false; }
}
export async function cargarModelo(avance) {
  let hecho = 0; const d = {}, cache = await caches.open(ALMACEN).catch(() => null);
  for (const f of PESADOS) {
    const url = new URL(f, location.href).href, guardado = await cache?.match(url);
    if (guardado) { d[f] = await guardado.arrayBuffer(); hecho += d[f].byteLength; avance(hecho / TAMANO); continue; }
    const r = await fetch(url); if (!r.ok) throw Error('Sin conexión');
    const lector = r.body.getReader(), trozos = [];
    for (let x; !(x = await lector.read()).done;) { trozos.push(x.value); hecho += x.value.length; avance(Math.min(.99, hecho / TAMANO)); }
    const blob = new Blob(trozos); d[f] = await blob.arrayBuffer();
    try { await cache?.put(url, new Response(blob)); } catch { /* Sin sitio: se usará sin guardarlo. */ }
  }
  piezas = new Map(JSON.parse(new TextDecoder().decode(d['piezas.json'])).map(([p, x], i) => { if (p.length > mayor) mayor = p.length; return [p, [i, x]]; }));
  vectores = new Int8Array(d['vectores.bin']); guia = new Int8Array(d['guia.bin']);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = d['ort-wasm-simd-threaded.wasm'];
  ort.env.wasm.wasmPaths = new URL('./', location.href).href;
  sesion = await ort.InferenceSession.create(new Uint8Array(d['modelo.onnx']), { executionProviders: ['wasm'] });
}

// El relato se enseña desde su comienzo, salvo que el apartado sea muy largo.
function entero([b, c, desde, cuantos]) {
  const vs = versos(b, c), t = vs[desde].t; let i = desde, f = desde + cuantos;
  while (i > 0 && vs[i - 1].t === t) i--;
  while (f < vs.length && vs[f].t === t) f++;
  return f - i <= 25 ? [b, c, i, f - i] : [b, c, desde, cuantos];
}

export async function buscar(q) {
  const v = await vector(q), b = porPalabras(q), n = datos.p.length, s = new Float32Array(n);
  for (let i = 0; i < n; i++) s[i] = producto(vectores, i, v) * datos.e + .05 * b[i];
  const sit = new Map();
  datos.f.forEach((g, i) => { const x = producto(guia, i, v) * datos.eg; if (x > (sit.get(g) ?? 0)) sit.set(g, x); });
  const situaciones = [...sit].sort((a, c) => c[1] - a[1]).filter(([, x], i, t) => x >= .888 && (!i || x >= .93 && t[0][1] - x < .012)).slice(0, 2)
    .map(([g, x]) => ({ nombre: datos.g[g][0], nota: x, citas: datos.g[g][2] }));
  const vistos = new Set(), pasajes = []; let primero;
  for (const i of [...s.keys()].sort((a, c) => s[c] - s[a])) {
    const p = datos.p[i], k = p[0] + '/' + p[1] + '/' + versos(p[0], p[1])[p[2]].t;
    if (vistos.has(k)) continue;
    primero ??= s[i]; if (pasajes.length > 1 && primero - s[i] > .03) break;
    vistos.add(k); pasajes.push(entero(p)); if (pasajes.length === 5) break;
  }
  return { situaciones, pasajes };
}
