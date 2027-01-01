import { cargarGuia, cargarTextos, cargarModelo, modeloGuardado, conSentido, buscar, pasaje, apartado, leerCita, libroSolo, fichas, grupos, sugerir } from './motor.js?v=9';
const $ = (i) => document.getElementById(i);
const nuevo = (t, c, ...h) => { const e = document.createElement(t); if (c) e.className = c; e.append(...h.filter((x) => x != null && x !== false)); return e; };
const TRAZOS = { buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3', der: 'M9 18l6-6-6-6', atras: 'M15 18l-6-6 6-6', marca: 'M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z', compartir: 'M8 9H4v12h16V9h-4M12 15V2m-5 5l5-5 5 5', hora: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0', libro: 'M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z', tema: 'M12 20 4 12C-1 6 6 0 12 6c6-6 13 0 8 6Z', persona: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 8 0 0 1 16 0' };
const ico = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', TRAZOS[n]); s.append(p); return s; };
const TIPO = ['Tema', 'Relato', 'Personaje'], ICONO = ['tema', 'libro', 'persona'];
const IDEAS = ['Me cuesta perdonar', 'Estoy agotado y no puedo más', 'El hijo que volvió a casa', '¿Qué hay después de la muerte?', 'Jn 3,16'];
const ir = (h) => { location.hash = h; };
const ruta = (k, v) => '#' + k + '=' + encodeURIComponent(v);
let aviso;
function decir(t) { $('toast').textContent = t; $('toast').classList.add('ver'); clearTimeout(aviso); aviso = setTimeout(() => $('toast').classList.remove('ver'), 1900); }
const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
const poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// ——— Fondo: el elegido en la app. En Auto solo cuenta el que queda fijo con la página a la vista. ———
const oscuro = matchMedia('(prefers-color-scheme: dark)'); let espera, antes = oscuro.matches;
function revisarFondo() {
  clearTimeout(espera); if (document.hidden) return;
  espera = setTimeout(() => {
    if (document.hidden || oscuro.matches === antes) return; antes = oscuro.matches;
    if ((leer('biblia:v2:ajustes', {}).fondo ?? 'auto') !== 'auto') return;
    document.documentElement.className = antes ? 'noche' : 'blanco'; document.querySelector('meta[name=theme-color]').content = antes ? '#282032' : '#fbedff';
  }, 120);
}
oscuro.addEventListener('change', revisarFondo); document.addEventListener('visibilitychange', revisarFondo);

// ——— Guardar en los marcadores de la propia app ———
const PASAJES = 'biblia:v2:pasajes';
const esEste = (d) => (p) => p.b === d.b && p.c === d.c && p.de === d.de && p.hasta === d.hasta && !p.fragmento;
const guardado = (d) => { const l = leer(PASAJES, []); return Array.isArray(l) && !!l.find(esEste(d))?.favorito; };
function alternar(d) {
  const l = leer(PASAJES, []); if (!Array.isArray(l)) return null;
  const k = l.findIndex(esEste(d)), si = !(l[k]?.favorito);
  if (k >= 0) { l[k] = { ...l[k], favorito: si, t: Date.now() }; if (!si && !l[k].nota && !l[k].color) l.splice(k, 1); }
  else l.push({ b: d.b, c: d.c, t: Date.now(), de: d.de, hasta: d.hasta, nota: '', color: '', favorito: true });
  return poner(PASAJES, l) ? si : null;
}

function tarjeta(p, primera) {
  const d = pasaje(p), a = nuevo('article', primera && 'primera'), x = nuevo('p', 'texto corto');
  const pintar = (vs, de, n) => x.replaceChildren(...vs.map(([k, t], i) => nuevo('span', i < de || i >= de + n ? 'fuera' : '', nuevo('sup', '', k), t + ' ')));
  pintar(d.versos, 0, d.versos.length);
  if (d.titulo) a.append(nuevo('small', '', d.titulo));
  a.append(nuevo('h3', '', d.cita), x);
  const mas = nuevo('button', 'mas', 'Leer entero'); mas.type = 'button'; mas.hidden = true;
  const ctx = apartado(p), abrir = nuevo('a', 'abrir', 'Abrir en la Biblia'); abrir.href = d.enlace;
  requestAnimationFrame(() => {
    const largo = x.scrollHeight > x.clientHeight + 4; if (!largo && !ctx) return;
    let paso = largo ? 0 : 1; mas.hidden = false; const rotulo = () => { mas.textContent = ['Leer entero', 'Ver lo que va antes y después', 'Recoger'][paso]; };
    if (!largo) x.classList.remove('corto'); rotulo();
    mas.onclick = () => {
      if (paso === 0) { x.classList.remove('corto'); paso = ctx ? 1 : 2; }
      else if (paso === 1) { pintar(ctx.versos, ctx.de, d.versos.length); paso = 2; }
      else { pintar(d.versos, 0, d.versos.length); if (largo) x.classList.add('corto'); paso = largo ? 0 : 1; a.scrollIntoView({ block: 'nearest' }); }
      rotulo();
    };
  });
  const g = nuevo('button', '', ico('marca')), c = nuevo('button', '', ico('compartir')); g.type = c.type = 'button'; c.ariaLabel = 'Compartir';
  const estado = (si) => { g.setAttribute('aria-pressed', si); g.ariaLabel = si ? 'Quitar de Guardados' : 'Guardar'; }; estado(guardado(d));
  g.onclick = () => { const si = alternar(d); if (si === null) return decir('No se ha podido guardar'); estado(si); decir(si ? 'Guardado en tu Biblia' : 'Quitado de Guardados'); };
  c.onclick = async () => {
    const text = d.versos.map(([, t]) => t).join(' ') + '\n\n' + d.cita + ' · Sagrada Biblia, Universidad de Navarra (EUNSA)';
    try { if (navigator.share) await navigator.share({ title: d.cita, text, url: new URL(d.enlace, location.href).href }); else { await navigator.clipboard.writeText(text); decir('Copiado'); } } catch { /* Se ha cerrado el menú. */ }
  };
  a.append(mas, nuevo('div', 'pie', abrir, g, c)); return a;
}
const chip = (i) => { const a = nuevo('a', 'ficha', fichas()[i][0]); a.href = ruta('f', i); return a; };
const filaFicha = (i) => { const f = fichas()[i], a = nuevo('a', 'fila', ico(ICONO[f[1]]), nuevo('span', '', f[0]), ico('der')); a.href = ruta('f', i); return a; };
function bloqueFicha(i) {
  const f = fichas()[i], s = [nuevo('p', 'tipo', TIPO[f[1]]), nuevo('h2', '', f[0]), ...f[4].map((c, k) => tarjeta(c, !k))];
  return s;
}
const relacionadas = (i) => fichas()[i][5].filter((j) => fichas()[j][0] !== fichas()[i][0]).slice(0, 5);

// ——— Cuando alguien puede estar en peligro, lo primero son personas ———
const CRISIS = /suicid|quitar(me|se) la vida|acabar con (mi vida|todo)|(quiero|ganas de|deseo|prefiero|gustaria|gustaría) (morir|morirme|desaparecer|no despertar|estar muert)|no quiero (seguir )?vivi|no merece la pena vivir|matarme|hacerme daño|autolesi|me corto (los brazos|las venas|cuando)/i;
const MALTRATO = /me (pega|pegan|ha pegado|maltrata|maltratan|viola|ha violado|violaron|amenaza de muerte)\b|maltrat|abus(a|an|o|aron|ó) (de mi|de mí|sexual)|miedo (a|de) mi (marido|pareja|novio|ex|padre)|paliza/i;
function enlace(t, h, suave) { const a = nuevo('a', 'boton' + (suave ? ' suave' : ''), t); a.href = h; return a; }
function cajaCrisis() {
  return nuevo('section', 'aviso-caja', nuevo('p', '', 'Siento que estés pasando por esto. No te quedes a solas con ello: avisa ahora a alguien de confianza y dile cómo estás.'),
    nuevo('p', '', 'En España, el ', nuevo('strong', '', '024'), ' es gratuito y atiende a cualquier hora, también por chat. Si hay peligro inmediato, el ', nuevo('strong', '', '112'), '.'),
    nuevo('div', 'botones', enlace('Llamar al 024', 'tel:024'), enlace('Chat del 024', 'https://www.sanidad.gob.es/linea024/home.htm', 1), enlace('112', 'tel:112', 1)));
}
function cajaMaltrato() {
  return nuevo('section', 'aviso-caja', nuevo('p', '', 'Nadie tiene derecho a hacerte daño, y no es culpa tuya. Si estás en peligro ahora, llama al ', nuevo('strong', '', '112'), '.'),
    nuevo('p', '', 'Si eres mujer, el ', nuevo('strong', '', '016'), ' atiende gratis a cualquier hora, y también por WhatsApp. No sale en la factura, pero borra la llamada del teléfono.'),
    nuevo('div', 'botones', enlace('Llamar al 112', 'tel:112'), enlace('016', 'tel:016', 1), enlace('WhatsApp del 016', 'https://wa.me/34600000016', 1)));
}

// ——— Buscador completo: una mejora que se puede descargar o no ———
let bajando = false;
function cajaModelo(alAcabar) {
  const t = nuevo('p', '', 'Ya puedes buscar. Si escribes frases largas o con tus propias palabras, el buscador completo te entiende mejor. Son unos 58 MB, mejor con wifi, y después funciona sin conexión.');
  const barra = nuevo('div', 'barra', nuevo('i')), b = nuevo('button', 'boton suave', 'Descargar el buscador completo'), c = nuevo('section', 'aviso-caja', t, barra, b); barra.hidden = true; b.type = 'button';
  b.onclick = async () => {
    b.hidden = true; barra.hidden = false; bajando = true;
    try {
      await cargarModelo((x) => { barra.firstChild.style.width = x * 100 + '%'; if (x >= .99) t.textContent = 'Preparando…'; });
      navigator.storage?.persist?.(); c.remove(); decir('Buscador completo listo'); alAcabar?.();
    } catch (e) { console.error(e); t.textContent = 'No se ha podido descargar. Comprueba la conexión y vuelve a intentarlo. Mientras, puedes seguir buscando.'; b.textContent = 'Volver a intentar'; b.hidden = false; barra.hidden = true; }
    bajando = false;
  };
  return c;
}

const RECIENTES = 'biblia:asistente:recientes';
const recordar = (q) => { if (!CRISIS.test(q) && !MALTRATO.test(q)) poner(RECIENTES, [q, ...leer(RECIENTES, []).filter((x) => x !== q)].slice(0, 5)); };
const lista = (...f) => nuevo('div', 'lista', ...f);
function filaIr(icono, t, sub, h) { const a = nuevo('a', 'fila', ico(icono), nuevo('span', '', t, sub && nuevo('small', '', sub)), ico('der')); a.href = h; return a; }
const deGrupo = (g) => fichas().flatMap((f, i) => f[1] === 0 && f[2] === g ? [i] : []);
const AT = (i) => fichas()[i][4][0][0] < 46, deTipo = (t) => fichas().flatMap((f, i) => f[1] === t ? [i] : []);
const LISTAS = () => [...grupos().map((n, g) => [n, deGrupo(g)]), ['Relatos del Antiguo Testamento', deTipo(1).filter(AT)], ['Relatos del Nuevo Testamento', deTipo(1).filter((i) => !AT(i))], ['Personajes', deTipo(2)]];

function inicio() {
  const r = [], rec = leer(RECIENTES, []);
  const ideas = nuevo('div', 'fichas'); for (const t of IDEAS) { const a = nuevo('a', 'ficha', t); a.href = ruta('q', t); ideas.append(a); } r.push(ideas);
  if (rec.length) {
    const b = nuevo('button', 'mas', 'Borrar'); b.type = 'button'; b.onclick = () => { try { localStorage.removeItem(RECIENTES); } catch { /* Nada que borrar. */ } pintar(); };
    const h = nuevo('h2', '', 'Últimas preguntas'); h.style.flex = '1'; const c = nuevo('div', '', h, b); c.style.cssText = 'display:flex;align-items:baseline'; b.style.minHeight = '44px';
    r.push(c, lista(...rec.map((q) => filaIr('hora', q, '', ruta('q', q)))));
  }
  const L = LISTAS(), n = L.length;
  r.push(nuevo('h2', '', 'Explorar por temas'), lista(...L.slice(0, n - 3).map(([t, x], g) => filaIr('tema', t, x.slice(0, 3).map((i) => fichas()[i][0]).join(', ') + '…', ruta('l', g)))),
    nuevo('h2', '', 'Relatos y personajes'), lista(...L.slice(n - 3).map(([t, x], g) => filaIr(g === 2 ? 'persona' : 'libro', t, x.length + (g === 2 ? ' personajes' : ' relatos'), ruta('l', n - 3 + g)))));
  if (!conSentido() && !bajando && !haySentido) r.push(cajaModelo());
  return r;
}

async function resultado(q) {
  if (CRISIS.test(q)) { const i = fichas().findIndex((f) => f[0] === 'Soledad'), c = fichas()[i][4]; return [cajaCrisis(), nuevo('h2', '', 'Dios está contigo'), tarjeta(c[1]), tarjeta(c[0])]; }
  if (MALTRATO.test(q)) { const i = fichas().findIndex((f) => f[0] === 'Maltrato y violencia'); return [cajaMaltrato(), nuevo('h2', '', 'Dios está cerca de quien sufre'), ...fichas()[i][4].map((c) => tarjeta(c))]; }
  const cita = leerCita(q);
  if (cita?.mal) return [nuevo('h2', '', 'Revisa la cita'), nuevo('p', 'nota', cita.mal)];
  if (cita) return [nuevo('p', 'tipo', 'Cita'), nuevo('h2', '', pasaje(cita.pasaje).cita), tarjeta(cita.pasaje, true)];
  const r = [], x = await buscar(q), libro = libroSolo(q);
  if (libro) r.push(lista(filaIr('libro', libro.n, 'Abrir el libro', '../#/l/' + (libro.i + 1))));
  const hayFrase = x.frases.length > 0, [f1, ...otras] = x.fichas;
  if (hayFrase) {
    r.push(nuevo('p', 'tipo', 'Está escrito así'), nuevo('h2', '', x.frases.total === 1 ? 'Lo he encontrado' : 'Aparece ' + x.frases.total + ' veces'), ...x.frases.map((p, k) => tarjeta(p, !k)));
    if (f1 != null) r.push(nuevo('h2', '', 'También puede interesarte'), nuevo('div', 'fichas', ...x.fichas.slice(0, 4).map(chip)));
  } else if (f1 != null) {
    const mas = [...new Set([...otras, ...relacionadas(f1)])].filter((i) => fichas()[i][0] !== fichas()[f1][0] || fichas()[i][1] !== fichas()[f1][1]);
    if (!x.claro && otras.length) r.push(nuevo('h2', '', '¿Cuál se acerca más?'), nuevo('div', 'fichas', ...x.fichas.slice(0, 5).map(chip)));
    r.push(...bloqueFicha(f1));
    if (x.claro && mas.length) r.push(nuevo('h2', '', otras.length ? '¿Buscabas otra cosa?' : 'Sigue por aquí'), nuevo('div', 'fichas', ...mas.slice(0, 5).map(chip)));
  }
  if (x.pasajes.length) {
    const t = x.pasajes.map((p) => tarjeta(p));
    if (r.length) r.push(nuevo('details', '', nuevo('summary', '', 'Otros pasajes que se parecen'), ...t));
    else r.push(nuevo('h2', '', 'No lo tengo claro'), nuevo('p', 'nota', 'Esto es lo más parecido que he encontrado. Prueba a decirlo con otras palabras.'), ...t);
  } else if (!r.length) r.push(nuevo('h2', '', 'No he encontrado nada'), nuevo('p', 'nota', 'Prueba a decirlo con otras palabras, o con una sola: perdón, miedo, Zaqueo…'));
  if (!conSentido() && !bajando && !haySentido) r.push(cajaModelo(() => { if (location.hash === ruta('q', q)) pintar(); }));
  return r;
}

// ——— Cada vista tiene su dirección: al volver de la Biblia se encuentra todo como estaba ———
let turno = 0, listo = false, haySentido = false; const alturas = leer2();
function leer2() { try { return JSON.parse(sessionStorage.getItem('biblia:asistente:alturas')) ?? {}; } catch { return {}; } }
history.scrollRestoration = 'manual';
function anotarAltura() { alturas[location.hash] = scrollY; try { sessionStorage.setItem('biblia:asistente:alturas', JSON.stringify(alturas)); } catch { /* Solo sirve para volver al mismo sitio. */ } }
let conAltura = true, internos = 0, desdeLaApp = !location.hash && document.referrer.startsWith(new URL('../', location.href).href);
addEventListener('pagehide', anotarAltura);
document.addEventListener('click', (e) => { if (e.target.closest?.('a')) { anotarAltura(); conAltura = false; } }, true);
addEventListener('popstate', () => { conAltura = !saltando; saltando = false; }); let saltando = false;
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]');
  // Al salir, la app aparece tal como se dejó, sin volver a arrancar.
  if (!a) { saltando = false; if (e.target.closest?.('#volver') && desdeLaApp && !internos) { e.preventDefault(); history.back(); } return; }
  if (a.id === 'volver' && internos > 0) { e.preventDefault(); internos--; saltando = false; conAltura = true; history.back(); return; }
  if (a.id === 'volver') desdeLaApp = false;
  saltando = true; if (a.id !== 'volver') internos++;
}, true);

async function pintar() {
  const mio = ++turno, h = location.hash, [k, v] = [h.slice(1, 2), decodeURIComponent(h.slice(3))], alto = conAltura ? alturas[h] ?? 0 : 0; conAltura = true;
  let r, titulo = '', enlaceAtras = '#';
  if (k === 'q' && v) { $('q').value = v; if (!listo) $('salida').replaceChildren(nuevo('p', 'nota', 'Abriendo la Biblia…')); await textos; r = await resultado(v); if (mio !== turno) return; recordar(v); }
  else if (k === 'f' && fichas()[+v]) { await textos; r = bloqueFicha(+v); const m = relacionadas(+v); if (m.length) r.push(nuevo('h2', '', 'Sigue por aquí'), nuevo('div', 'fichas', ...m.map(chip))); titulo = fichas()[+v][0]; }
  else if (k === 'l' && LISTAS()[+v]) { const [t, x] = LISTAS()[+v]; r = [nuevo('h2', '', t), lista(...x.map(filaFicha))]; titulo = t; }
  else { r = inicio(); enlaceAtras = ''; }
  if (mio !== turno) return;
  $('cab').hidden = !!enlaceAtras; if (k !== 'q') $('q').value = ''; ajustar(); $('sug').hidden = true;
  $('volver').replaceChildren(ico('atras'), enlaceAtras ? 'Volver' : 'Sagrada Biblia'); $('volver').href = enlaceAtras || '../';
  const vista = nuevo('div', '', ...r, nuevo('p', 'fin', 'Los pasajes los elige un programa a partir de una guía de temas, y a veces no acierta. El texto es siempre el de la Sagrada Biblia de la Universidad de Navarra (EUNSA), sin cambios. Lo que preguntas no sale de tu teléfono.')); vista.id = 'vista';
  $('salida').replaceChildren(vista); document.title = (titulo || v || 'Pregunta a la Biblia').slice(0, 60); requestAnimationFrame(() => scrollTo(0, alto));
}
addEventListener('hashchange', pintar);

const ajustar = () => { const q = $('q'); $('borrar').hidden = !q.value; q.style.height = '45px'; q.style.height = Math.min(150, q.scrollHeight) + 'px'; };
function sugerencias() {
  const t = $('q').value.trim(), s = $('sug'), f = [];
  if (t.length > 1) {
    const l = libroSolo(t); if (l) f.push(filaIr('libro', l.n, 'Libro de la Biblia', '../#/l/' + (l.i + 1)));
    f.push(...sugerir(t).slice(0, l ? 4 : 5).map(filaFicha));
  }
  s.replaceChildren(...f); s.hidden = !f.length;
}
$('q').oninput = () => { ajustar(); if (fichas()) sugerencias(); };
$('q').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('f').requestSubmit(); } if (e.key === 'Escape') $('sug').hidden = true; };
$('borrar').onclick = () => { $('q').value = ''; ajustar(); $('sug').hidden = true; $('q').focus(); };
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#f')) $('sug').hidden = true; });
$('f').onsubmit = (e) => { e.preventDefault(); const q = $('q').value.trim(); if (!q) return; $('q').blur(); $('sug').hidden = true; anotarAltura(); conAltura = false; saltando = true; if (location.hash !== ruta('q', q)) internos++; if (location.hash === ruta('q', q)) pintar(); else ir(ruta('q', q)); };

document.fonts?.ready.then(ajustar);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
let textos;
try {
  haySentido = await modeloGuardado(); await cargarGuia();
  textos = cargarTextos().then(() => { listo = true; }); textos.catch(() => {});
  await pintar(); await textos;
  if (haySentido) cargarModelo(() => {}).catch(() => { haySentido = false; });
} catch (e) {
  console.error(e); $('salida').replaceChildren(nuevo('h2', '', 'No se ha podido abrir'), nuevo('p', 'nota', 'Comprueba la conexión y vuelve a intentarlo.')); const b = nuevo('button', 'boton', 'Volver a intentar'); b.onclick = () => location.reload(); $('salida').append(b);
}
