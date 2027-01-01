// Archivos propios del buscador y texto de la Biblia, que ya está publicado en la app de lectura.
const PAGINA = location.href.split(/[?#]/)[0], MOTOR = new URL('motor/', PAGINA).href, BIBLIA = new URL('../v2/libros/', PAGINA).href;
// Buscador por sentido. No redacta nada: elige pasajes y devuelve el texto literal de la Biblia.
const json = async (u) => { const r = await fetch(u); if (!r.ok) throw Error('Sin conexión'); return r.json(); };
const plano = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ——— Texto de la Biblia, leído de los mismos archivos que usa la app ———
let libros, textos, datos;
const cacheVersos = new Map();
export const listaLibros = () => libros;
export const nombreCap = (b, c) => c === 0 ? libros[b].n + ' · Prólogo' : libros[b].a === 'Sal' ? 'Salmo ' + c : libros[b].n + ' ' + c;
export const capitulo = (b, c) => versos(b, c);
export const existe = (b, c) => !!libros[b] && c >= (libros[b].pr ? 0 : 1) && c <= libros[b].c;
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
  return { b, c, de, hasta: a, titulo: vs[0].t, versos: vs.map((v) => [v.n, v.x]),
    cita: (libros[b].a === 'Sal' ? 'Salmo ' + c : libros[b].n + ' ' + c) + ', ' + de + (a !== de ? '-' + a : ''),
    enlace: '#/l/' + (b + 1) + '/' + c + '/' + de + (a !== de ? '-' + a : '') };
}

// El apartado al que pertenece, si tiene algo más que el pasaje elegido.
export function apartado([b, c, desde, cuantos]) {
  const vs = versos(b, c), t = vs[desde].t, u = vs[desde + cuantos - 1].t; let i = desde, f = desde + cuantos;
  while (i > 0 && vs[i - 1].t === t && desde - i < 12) i--;
  while (f < vs.length && vs[f].t === u && f - desde - cuantos < 12) f++;
  return f - i > cuantos ? { de: desde - i, versos: vs.slice(i, f).map((v) => [v.n, v.x]) } : null;
}

// ——— Citas: «Jn 3,16», «salmo 23», «primera a los corintios 13» ———
const LIBRO = { Gn: 'gen', Ex: 'exo', Lv: 'lev', Nm: 'num', Dt: 'deut', Jc: 'jue', Rt: 'ruth', '1S': '1sam', '2S': '2sam', '1R': '1re 1rey', '2R': '2re 2rey', '1Cro': '1cr 1cron', '2Cro': '2cr 2cron', Ne: 'neh', Tb: 'tob tobit', '1M': '1mac', '2M': '2mac', Sal: 'sl salmo', Pr: 'prov proverbio', Qo: 'ecl qohelet cohelet', Ct: 'cant cantar cantares', Sb: 'sab', Si: 'eclo sir siracida', Is: 'isa', Jr: 'jer', Lm: 'lam', Ba: 'bar', Ez: 'eze', Dn: 'dan', Ha: 'hab', So: 'sof', Za: 'zac', Ml: 'mal', Mt: 'mat', Mc: 'mar', Lc: 'luc', Jn: 'jua', Hch: 'hechos act', Rm: 'rom', '1Co': '1cor', '2Co': '2cor', Ga: 'gal', Ef: 'efe', Flp: 'fil filip', '1Ts': '1tes', '2Ts': '2tes', '1Tm': '1tim', '2Tm': '2tim', Flm: 'filem', Hb: 'heb', St: 'sant', '1P': '1pe 1ped', '2P': '2pe 2ped', '1Jn': '1jua', '2Jn': '2jua', '3Jn': '3jua', Jds: 'jud', Ap: 'apoc' };
let nombresLibro;
function libroDe(t) {
  nombresLibro ??= new Map(libros.flatMap((l, i) => [l.a, l.n, ...(LIBRO[l.a] ?? '').split(' ')].filter(Boolean).map((x) => [plano(x).replace(/ /g, ''), i])));
  const x = plano(t).replace(/\b(primera|1ª|1a|i)\b(?=.)/, '1').replace(/\b(segunda|2ª|2a|ii)\b(?=.)/, '2').replace(/\b(tercera|3ª|3a|iii)\b(?=.)/, '3')
    .replace(/\b(san|santo|carta|epistola|evangelio|libro|segun|profeta|de|del|a|al|los|las|el|la|apostol|capitulo|cap)\b/g, '').replace(/[^a-z0-9]/g, '');
  return nombresLibro.get(x) ?? -1;
}
export const libroSolo = (t) => { const i = /^[\p{L}\d\sª.]{2,40}$/u.test(t) ? libroDe(t) : -1; return i < 0 ? null : { i, n: libros[i].n }; };
export function leerCita(t) {
  const m = t.trim().match(/^((?:[1-3]\s*ª?\s*)?[^\d]+?)[\s.]*(?:cap[ií]tulo\s*)?(\d{1,3})(?:\s*(?:[,.:]|\s|vers[ií]culos?)\s*(\d{1,3})(?:\s*(?:[-–—]|al?)\s*(\d{1,3}))?)?[.\s]*$/i); if (!m) return null;
  const b = libroDe(m[1]), c = +m[2]; if (b < 0) return null;
  if (c < 1 || c > libros[b].c) return { mal: libros[b].n + ' tiene ' + libros[b].c + (libros[b].c === 1 ? ' capítulo.' : ' capítulos.') };
  const vs = versos(b, c), de = m[3] ? vs.findIndex((v) => parseInt(v.n) === +m[3]) : 0;
  if (de < 0) return { mal: 'Ese capítulo llega hasta el versículo ' + parseInt(vs.at(-1).n) + '.' };
  const a = m[4] ? vs.findLastIndex((v) => parseInt(v.n) === +m[4]) : m[3] ? vs.findLastIndex((v) => parseInt(v.n) === +m[3]) : vs.length - 1;
  return { pasaje: [b, c, de, Math.max(1, (a < de ? vs.length - 1 : a) - de + 1)], capitulo: !m[3] };
}

// ——— Búsqueda por palabras ———
const VACIAS = new Set('el la los las un una unos unas de del al a en y o que se lo le su sus por para con no es son me mi mis yo tu te como cuando donde cual quien este esta ha he hay mas muy si ya ser sobre dice ante ese esa eso esto nos'.split(' '));
const RELLENO = new Set('biblia pasaje pasajes texto textos lectura lecturas leer leo leo versiculo versiculos cita citas habla hablan hablar historia relato cuento episodio busco buscar quiero quisiera necesito ayudame dime algo alguna algun palabra palabras dios jesus señor senor evangelio fue era cuenta cuentame ahora hoy estoy tengo puedo hacer'.split(' '));
const raiz = (w) => w.length > 4 ? w.replace(/(ciones|cion|mente|amos|aron|eron|ando|iendo|ados|adas|idos|idas|ado|ada|ido|ida|es|os|as|ar|er|ir|an|en|o|a|e|s)$/, '') : w.length === 4 ? w.replace(/[oa]$/, '') : w; // «solo» y «sola», iguales
const raices = (s) => (plano(s).match(/[a-z0-9]+/g) ?? []).filter((w) => !VACIAS.has(w)).map(raiz);
let inverso, largos, media, corrido, inicioVerso;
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
  const s = new Float32Array(datos.p.length); let max = 0; const ws = [...new Set(raices(q))]; let hay = 0;
  for (const w of ws) {
    const e = inverso.get(w) ?? inverso.get(parecida(w, inverso)); if (!e) continue; hay++;
    const n = e.length / 2, idf = Math.log(1 + (s.length - n + .5) / (n + .5));
    for (let j = 0; j < e.length; j += 2) { const i = e[j], k = e[j + 1]; s[i] += idf * k * 2.2 / (k + 1.2 * (.25 + .75 * largos[i] / media)); if (s[i] > max) max = s[i]; }
  }
  return { s: max ? s.map((x) => x / max) : s, hay: ws.length ? hay / ws.length : 0 };
}
// Una letra de más, de menos, cambiada o bailada.
function parecida(w, mapa) {
  if (w.length < 4 || mapa.has(w)) return w;
  for (const o of mapa.keys()) {
    if (o.length < 4 || Math.abs(o.length - w.length) > 1 || o[0] !== w[0]) continue;
    const [l, c] = w.length >= o.length ? [w, o] : [o, w]; let i = 0; while (i < c.length && l[i] === c[i]) i++;
    if (l.length > c.length ? l.slice(i + 1) === c.slice(i) : l.slice(i + 1) === c.slice(i + 1) || l[i] === c[i + 1] && l[i + 1] === c[i] && l.slice(i + 2) === c.slice(i + 2)) return o;
  }
  return w;
}

// ——— Una frase tal como está escrita, aunque pase de un versículo a otro ———
const seguido = (s) => (plano(s).match(/[a-z0-9]+/g) ?? []).join(' ');
function prepararFrases() {
  const t = []; inicioVerso = []; let n = 0;
  libros.forEach((l, b) => textos[b].forEach((_, k) => {
    const c = k + (l.pr ? 0 : 1); versos(b, c).forEach((v, i) => { const x = seguido(v.x) + ' '; inicioVerso.push([n, b, c, i]); t.push(x); n += x.length; });
  }));
  corrido = ' ' + t.join('');
}
function porFrase(q) {
  const f = ' ' + seguido(q) + ' ', ps = f.trim().split(' '); if (ps.length < 3 || ps.filter((w) => !VACIAS.has(w)).length < 2) return [];
  if (!corrido) prepararFrases();
  const verso = (x) => { let a = 0, z = inicioVerso.length - 1; while (a < z) { const m = a + z + 1 >> 1; if (inicioVerso[m][0] <= x) a = m; else z = m - 1; } return a; };
  const sal = []; let n = 0;
  for (let i = corrido.indexOf(f); i >= 0; i = corrido.indexOf(f, i + 1)) {
    if (sal.length >= 12) break;
    const a = inicioVerso[verso(i)], z = inicioVerso[verso(i + f.length - 3)];
    if (a[1] === z[1] && a[2] === z[2] && !sal.some((x) => x[0] === a[1] && x[1] === a[2] && x[2] === a[3]) && ++n) sal.push([a[1], a[2], a[3], z[3] - a[3] + 1]);
  }
  sal.total = n; return sal;
}

// ——— Fichas: temas, relatos y personajes con pasajes escogidos ———
// [nombre, tipo, grupo, maneras de decirlo, citas, relacionadas]
let maneras, pesoRaiz, claves;
function prepararFichas() {
  const n = new Map(); maneras = [];
  datos.f.forEach((f, i) => [f[0], ...f[3]].forEach((t) => { const r = [...new Set(raices(t))]; maneras.push([i, r]); r.forEach((w) => n.set(w, (n.get(w) ?? 0) + 1)); }));
  const debiles = new Set(datos.deb.map(seguido));
  claves = datos.f.flatMap((f, i) => f[6].map((k) => { const x = seguido(k); return [i, ' ' + x + ' ', debiles.has(x) ? .45 : .8]; }));
  pesoRaiz = new Map([...n].map(([w, k]) => [w, Math.log(1 + maneras.length / k)]));
}
const RELLENO_RAIZ = new Set([...RELLENO].map(raiz));
const peso = (w) => (pesoRaiz.get(w) ?? 6.5) * (RELLENO_RAIZ.has(w) ? .25 : 1);
function fichasPorPalabras(q) {
  const s = new Float32Array(datos.f.length), ws = [...new Set(raices(q).map((w) => parecida(w, pesoRaiz)))], Q = ws.reduce((a, w) => a + peso(w), 0); if (!Q) return s;
  for (const [i, r] of maneras) {
    let c = 0, P = 0; for (const w of r) { const x = peso(w); P += x; if (ws.includes(w)) c += x; }
    if (c) s[i] = Math.max(s[i], 2 * c / (Q + P));
  }
  return s;
}
// Palabras que delatan el tema por sí solas. Las corrientes («hijo», «amigo») pesan menos.
function fichasPorClaves(q) {
  const s = new Float32Array(datos.f.length), t = ' ' + seguido(q) + ' ';
  for (const [i, k, x] of claves) if (t.includes(k)) s[i] = s[i] ? Math.min(1, Math.max(s[i], x) + .1) : x;
  return s;
}
export const fichas = () => datos?.f;
export const grupos = () => datos.grupos;
// Lo que se ofrece mientras se escribe.
export function sugerir(t) {
  const x = seguido(t); if (x.length < 2) return [];
  const ps = x.split(' '), dentro = (s) => { const r = ' ' + seguido(s); return ps.every((w) => r.includes(' ' + w)); };
  return datos.f.map((f, i) => { const n = ' ' + seguido(f[0]); return [i, n.startsWith(' ' + x) ? 0 : dentro(f[0]) ? 1 : x.length > 2 && f[3].some(dentro) ? 2 : 9]; })
    .filter(([, n]) => n < 9).sort((a, b) => a[1] - b[1] || datos.f[a[0]][0].length - datos.f[b[0]][0].length).filter(([i], k, t) => t.findIndex(([j]) => datos.f[j][0] === datos.f[i][0]) === k).slice(0, 6).map(([i]) => i);
}

// ——— Búsqueda por sentido: multilingual-e5-small (licencia MIT), con el vocabulario reducido al español ———
let piezas, sesion, vectores, guia, pesos, centro, centroP, largoP, mayor = 1;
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
let ort;
async function vector(q) {
  const ids = trocear('query: ' + q).slice(0, 200), n = ids.length, t = (v) => new ort.Tensor('int64', BigInt64Array.from(v, BigInt), [1, n]);
  const en = { input_ids: t(ids), attention_mask: t(ids.map(() => 1)), token_type_ids: t(ids.map(() => 0)) };
  const sal = (await sesion.run(Object.fromEntries(sesion.inputNames.map((k) => [k, en[k]]))))[sesion.outputNames[0]].data, v = new Float32Array(384);
  for (let i = 0; i < sal.length; i++) v[i % 384] += sal[i];
  const m = Math.hypot(...v); return v.map((x) => x / m);
}
const producto = (M, f, v) => { let s = 0; for (let j = 0, o = f * 384; j < 384; j++) s += M[o + j] * v[j]; return s; };

export async function cargarGuia() {
  [libros, datos] = await Promise.all([json(BIBLIA + 'indice.json'), json(MOTOR + 'indice.json')]); prepararFichas();
}
export async function cargarTextos() {
  textos = await Promise.all(libros.map((_, i) => json(BIBLIA + String(i + 1).padStart(2, '0') + '.json')));
  indexar();
}
const PESADOS = ['modelo.onnx', 'ort-wasm-simd-threaded.wasm', 'vectores.bin', 'piezas.json', 'guia4.bin'];
export const conSentido = () => !!sesion;
const TAMANO = 59435152, ALMACEN = 'pregunta-modelo-1';
const enCache = (c, url) => c.match(url);
export async function modeloGuardado() {
  try { const c = await caches.open(ALMACEN); return (await Promise.all(PESADOS.map((f) => enCache(c, MOTOR + f)))).every(Boolean); } catch { return false; }
}
export async function cargarModelo(avance) {
  let hecho = 0; const d = {}, cache = await caches.open(ALMACEN).catch(() => null);
  for (const f of PESADOS) {
    const url = MOTOR + f, guardado = cache && await enCache(cache, url);
    if (guardado) { d[f] = await guardado.arrayBuffer(); hecho += d[f].byteLength; avance(hecho / TAMANO); continue; }
    const r = await fetch(url); if (!r.ok) throw Error('Sin conexión');
    const lector = r.body.getReader(), trozos = [];
    for (let x; !(x = await lector.read()).done;) { trozos.push(x.value); hecho += x.value.length; avance(Math.min(.99, hecho / TAMANO)); }
    const blob = new Blob(trozos); d[f] = await blob.arrayBuffer();
    try { await cache?.put(url, new Response(blob)); } catch { /* Sin sitio: se usará sin guardarlo. */ }
  }
  piezas = new Map(JSON.parse(new TextDecoder().decode(d['piezas.json'])).map(([p, x], i) => { if (p.length > mayor) mayor = p.length; return [p, [i, x]]; }));
  vectores = new Int8Array(d['vectores.bin']); 
  const g = d['guia4.bin'], n = datos.i.length * 384, k = datos.f.length * 384, N = datos.p.length; // frases, clasificador y centros
  guia = new Int8Array(g, 0, n); pesos = new Int8Array(g, n, k);
  const resto = new Float32Array(g.slice(n + k)); centro = resto.subarray(0, 384); centroP = resto.subarray(384, 768); largoP = resto.subarray(768, 768 + N);
  ort = await import(/* @vite-ignore */ MOTOR + 'ort.wasm.min.mjs');
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = d['ort-wasm-simd-threaded.wasm'];
  ort.env.wasm.wasmPaths = MOTOR;
  sesion = await ort.InferenceSession.create(new Uint8Array(d['modelo.onnx']), { executionProviders: ['wasm'] });
}

// El relato se enseña desde su comienzo, salvo que el apartado sea muy largo.
function entero([b, c, desde, cuantos]) {
  const vs = versos(b, c), t = vs[desde].t; let i = desde, f = desde + cuantos;
  while (i > 0 && vs[i - 1].t === t) i--;
  while (f < vs.length && vs[f].t === t) f++;
  return f - i <= 25 ? [b, c, i, f - i] : [b, c, desde, cuantos];
}

const PROPIA = .15;
const trozos = [];
function trozosDe(i) { return trozos[i] ??= datos.p.flatMap(([b, c, d, n], k) => datos.f[i][4].some(([x, y, z, w]) => b === x && c === y && d < z + w && z < d + n) ? [k] : []); }
export async function buscar(q) {
  const v = sesion ? await vector(q) : null, { s: b, hay } = porPalabras(q), n = datos.p.length, s = new Float32Array(n), lex = fichasPorPalabras(q), sen = new Float32Array(datos.f.length);
  for (let i = 0; i < n; i++) s[i] = v ? producto(vectores, i, v) * datos.e + .05 * b[i] : b[i];
  const cla = fichasPorClaves(q), txt = datos.f.map((f, i) => f[1] ? Math.max(0, ...trozosDe(i).map((k) => b[k])) * hay : 0);
  if (v) {
    let x = v.map((y, j) => y - centro[j]); const m = Math.hypot(...x); x = x.map((y) => y / m);
    const k = new Float32Array(datos.f.length).fill(-1); datos.i.forEach((g, i) => { const y = producto(guia, i, x) * datos.eg; if (y > k[g]) k[g] = y; });
    let c = 0; for (let j = 0; j < 384; j++) c += centroP[j] * x[j];
    const cerca = (i) => (producto(vectores, i, x) * datos.e - c) / largoP[i];
    datos.f.forEach((f, i) => { sen[i] = k[i] + 1.5 * producto(pesos, i, x) * datos.ew + (f[1] ? .4 * Math.max(...trozosDe(i).map(cerca)) : 0); });
  }
  const quien = /^\W*(qui[eé]n(es)? (fue|era|es|eran|fueron)|vida de|personaje|h[aá]blame de)\b/i.test(q), relato = /par[aá]bola|historia|relato|milagro/i.test(q);
  const suelta = new Set(raices(q)).size < 2; // «el perdón», «la muerte»: se busca el tema, no un relato
  // Quien habla de sí mismo busca un tema; quien cuenta una escena, un relato.
  const propia = /\b(me|mi|mis|conmigo|estoy|soy|tengo|he|quiero|necesito|siento|puedo|nuestr[oa]s?|nos)\b/i.test(q);
  const extra = (i) => (propia && !relato && datos.f[i][1] === 0 ? PROPIA : 0) + (suelta && datos.f[i][1] === 0 && (lex[i] > .5 || cla[i]) ? .15 : 0) + (quien && datos.f[i][1] === 2 || relato && datos.f[i][1] === 1 ? .12 : 0);
  // Un asunto así no se sugiere a quien no lo ha nombrado.
  const callada = (i) => datos.f[i][0] === 'Después de haber abortado' && !/abort/i.test(q);
  const nota = datos.f.map((_, i) => callada(i) ? 0 : (v ? sen[i] + .3 * lex[i] + .2 * cla[i] + .3 * txt[i] : Math.max(lex[i], .75 * cla[i] + .25 * lex[i]) + .25 * txt[i]) + extra(i));
  const orden = nota.map((x, i) => [i, x]).sort((a, c) => c[1] - a[1]), [min, seguro, margen] = v ? [.62, .8, .1] : [.42, .62, .12];
  const fichas = orden.slice(0, 6).filter(([, x], k) => x >= (k ? Math.max(min * .8, orden[0][1] * .55) : min)).map(([i]) => i);
  const vistos = new Set(), pasajes = []; let primero;
  for (const i of [...s.keys()].sort((a, c) => s[c] - s[a])) {
    if (!s[i]) break;
    const p = datos.p[i], k = p[0] + '/' + p[1] + '/' + versos(p[0], p[1])[p[2]].t;
    if (vistos.has(k)) continue;
    primero ??= s[i]; if (pasajes.length > 2 && primero - s[i] > (v ? .035 : .4)) break;
    vistos.add(k); pasajes.push(entero(p)); if (pasajes.length === 6) break;
  }
  return { frases: porFrase(q), fichas, claro: fichas.length > 0 && orden[0][1] >= seguro && orden[0][1] - orden[1][1] >= margen, pasajes, hay, orden: orden.slice(0, 3), sen, lex, cla, txt };
}

export async function borrarModelo() { await caches.delete(ALMACEN); sesion = undefined; }
