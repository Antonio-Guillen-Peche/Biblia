import './lista.css';
import { adaptarTeclado } from './Teclado';
import { Component, StrictMode, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import './estilos.css';
import './movil.css';
import './esencial.css';
import './pregunta.css';
import './borde-ios.js';
import './arrastre.js';
import { seguirTemaSistema } from './tema-sistema.js';
import { BotonAa, Fila, Grupo, PanelAa } from './menus/Menus';
import { useDesenfoqueMenus } from './menus/Desenfoque';
import { usePaso, type Paso } from './menus/Transiciones';
import { MenuCristal } from './menus/MenuCristal';
import { Ico, Simbolo } from './comun';
import { useVersion, version } from './version';
import { capitulo, cargarGuia, cargarTextos, existe, fichas, grupos, listaLibros, nombreCap } from './motor.js';
import { guardar, inicial, mismo, tomar, type Ajustes, type Guardado } from './archivo';
import { compartir, type Marcas } from './Pasaje';
import { buscarFicha, FilaFicha, Inicio, Resultado, VistaFicha } from './Pregunta';
import { iniciarCompleto, PanelCompleto, useCompleto } from './Completo';
import './controles.css';
import './gestos-controles.js';

const raiz = document.getElementById('root')!;
function retirarInicio() { raiz.inert = false; document.getElementById('marca-inicial')?.remove(); }
// El mismo arranque que en las demás apps: el logotipo se ve 800 ms y deja paso a la página entera.
function presentar() {
  const marca = document.getElementById('marca-inicial');
  if (!marca || document.hidden) return retirarInicio();
  const comienzo = performance.getEntriesByName('pregunta-inicio')[0]?.startTime ?? performance.now();
  let reloj = window.setTimeout(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return terminar();
    raiz.inert = false;
    marca.addEventListener('transitionend', terminar);
    marca.classList.add('salida');
    reloj = window.setTimeout(terminar, 390);
  }, Math.max(0, 800 - (performance.now() - comienzo)));
  function limpiar() {
    clearTimeout(reloj);
    marca?.removeEventListener('transitionend', terminar);
    marca?.removeEventListener('click', terminar);
    window.removeEventListener('keydown', terminar, true);
    document.removeEventListener('visibilitychange', terminar);
  }
  function terminar() { limpiar(); retirarInicio(); }
  marca.addEventListener('click', terminar);
  window.addEventListener('keydown', terminar, true);
  document.addEventListener('visibilitychange', terminar);
  return limpiar;
}

type Ruta = { v: 'inicio' | 'guardados' | 'ajustes' } | { v: 'explorar'; tipo: 'temas' | 'relatos' | 'personajes' } | { v: 'grupo'; g: number }
  | { v: 'pregunta'; q: string } | { v: 'ficha'; i: number } | { v: 'cap'; b: number; c: number; de?: string; hasta?: string };
function leerRuta(): Ruta {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  const texto = (s = '') => { try { return decodeURIComponent(s); } catch { return ''; } };
  if (p[0] === 'p' && texto(p[1]).trim()) return { v: 'pregunta', q: texto(p[1]).trim() };
  if (p[0] === 'f') { const i = buscarFicha(Number(p[1]), texto(p[2])); if (i >= 0) return { v: 'ficha', i }; }
  if (p[0] === 'explorar') return { v: 'explorar', tipo: p[1] === 'relatos' || p[1] === 'personajes' ? p[1] : 'temas' };
  if (p[0] === 'grupo' && grupos()[Number(p[1])]) return { v: 'grupo', g: Number(p[1]) };
  if (p[0] === 'guardados' || p[0] === 'ajustes') return { v: p[0] };
  if (p[0] === 'l' && existe(Number(p[1]) - 1, Number(p[2]))) { const [de, hasta] = (p[3] || '').split('-'); return { v: 'cap', b: Number(p[1]) - 1, c: Number(p[2]), de: de || undefined, hasta: hasta || de || undefined }; }
  return { v: 'inicio' };
}
const num = (n: string) => n.match(/^\d+[a-z]{0,2}/i)?.[0].toLowerCase() ?? '';

function Capitulo({ b, c, de, hasta }: { b: number; c: number; de?: string; hasta?: string }) {
  const vs = capitulo(b, c), a = de ? vs.findIndex((v) => num(v.n) === de) : -1, z = a < 0 ? -1 : vs.findLastIndex((v) => num(v.n) === hasta);
  const primero = useRef<HTMLSpanElement>(null), l = listaLibros()[b];
  useLayoutEffect(() => { primero.current?.scrollIntoView({ block: 'center' }); }, []);
  const bloques: { t: string; vs: typeof vs; desde: number }[] = [];
  vs.forEach((v, i) => { const u = bloques.at(-1); if (u && u.t === v.t) u.vs.push(v); else bloques.push({ t: v.t, vs: [v], desde: i }); });
  return (
    <div className="pq-capitulo">
      <h1 className="pq-titulo">{nombreCap(b, c)}</h1>
      {bloques.map((x) => <section key={x.desde}>{x.t && <h2>{x.t}</h2>}<p className="pq-texto">
        {x.vs.map((v, k) => { const i = x.desde + k; return <span key={i} ref={i === a ? primero : undefined} className={i >= a && i <= z && a >= 0 ? 'elegido' : undefined}><sup>{v.n}</sup>{v.x} </span>; })}
      </p></section>)}
      <nav className="pq-paginas" aria-label="Capítulos">
        {existe(b, c - 1) ? <a href={'#/l/' + (b + 1) + '/' + (c - 1)}><Ico n="izq" />{l.a === 'Sal' ? 'Salmo' : 'Capítulo'} {c - 1 || 'prólogo'}</a> : <span />}
        {existe(b, c + 1) && <a href={'#/l/' + (b + 1) + '/' + (c + 1)}>{l.a === 'Sal' ? 'Salmo' : 'Capítulo'} {c + 1}<Ico n="der" /></a>}
      </nav>
    </div>
  );
}

function Explorar({ tipo }: { tipo: 'temas' | 'relatos' | 'personajes' }) {
  const de = (t: number) => fichas().flatMap((f, i) => (f[1] === t ? [i] : []));
  const AT = (i: number) => fichas()[i][4][0][0] < 46;
  return <>
    <div className="seg testamento" role="navigation" aria-label="Explorar">
      {([['temas', 'Temas'], ['relatos', 'Relatos'], ['personajes', 'Personajes']] as const).map(([k, t]) =>
        <a key={k} href={'#/explorar/' + k} aria-current={k === tipo ? 'page' : undefined} className={k === tipo ? 'on' : ''}>{t}</a>)}
    </div>
    {tipo === 'temas' && <div className="list pq-lista">{grupos().map((n, g) => {
      const x = fichas().filter((f) => f[1] === 0 && f[2] === g);
      return <a className="row" key={n} href={'#/grupo/' + g}><span className="t">{n}<small>{x.slice(0, 3).map((f) => f[0]).join(', ')}…</small></span><span className="ch" /></a>;
    })}</div>}
    {tipo === 'relatos' && <><h2 className="lh">Antiguo Testamento</h2><div className="list">{de(1).filter(AT).map((i) => <FilaFicha key={i} i={i} />)}</div>
      <h2 className="lh">Nuevo Testamento</h2><div className="list">{de(1).filter((i) => !AT(i)).map((i) => <FilaFicha key={i} i={i} />)}</div></>}
    {tipo === 'personajes' && <div className="list pq-lista">{de(2).map((i) => <FilaFicha key={i} i={i} />)}</div>}
  </>;
}

function Guardados({ marcas }: { marcas: Marcas }) {
  const lista = marcas.guardados.filter((g) => existe(g.b, g.c));
  if (!lista.length) return <div className="vacio"><Ico n="marca" /><p>Aquí verás los pasajes que guardes.</p></div>;
  return <div className="list pq-lista">{lista.map((g) => {
    const vs = capitulo(g.b, g.c), a = vs.findIndex((v) => num(v.n) === g.de), rango = ', ' + g.de + (g.hasta !== g.de ? '-' + g.hasta : '');
    return <div className="pq-guardado" key={[g.b, g.c, g.de, g.hasta].join()}>
      <a className="row" draggable={false} href={'#/l/' + (g.b + 1) + '/' + g.c + '/' + g.de + '-' + g.hasta}>
        <span className="t">{nombreCap(g.b, g.c) + rango}<small className="pq-extracto">{vs[a]?.x}</small></span>
      </a>
      <button type="button" className="quitar" aria-label={'Quitar ' + nombreCap(g.b, g.c) + rango} onClick={() => marcas.alternar(g)}><Ico n="cerrar" /></button>
    </div>;
  })}</div>;
}

const TITULOS = { inicio: '', explorar: 'Explorar', grupo: '', pregunta: 'Resultado', ficha: '', cap: '', guardados: 'Guardados', ajustes: 'Ajustes' };
function Aplicacion() {
  const [ruta, navegar] = useState(leerRuta), [aj, ajustar] = useState<Ajustes>(() => ({ ...inicial, ...tomar('ajustes', {}) }));
  const [guardados, poner] = useState<Guardado[]>(() => { const l = tomar<Guardado[]>('guardados', []); return Array.isArray(l) ? l : []; });
  const [panel, abrir] = useState<'aa' | 'completo' | null>(null), [aviso, avisar] = useState('');
  const contenido = useRef<HTMLElement>(null), alturas = useRef(new Map<string, number>()), camino = useRef<string[]>([location.hash]), intencion = useRef<Paso | null>(null);
  const { estado } = useCompleto();
  useDesenfoqueMenus();
  const avisos = useVersion();
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => avisar(''), 2200); return () => clearTimeout(t); }, [aviso]);
  useLayoutEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)');
    function aplicar() {
      const html = document.documentElement;
      html.className = [aj.fondo === 'auto' ? (m.matches ? 'noche' : 'blanco') : aj.fondo, aj.justificado ? 'justificado' : ''].join(' ').trim();
      html.style.setProperty('--fs', String(aj.escala));
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(html).getPropertyValue('--cielo').trim());
    }
    aplicar();
    return seguirTemaSistema(aplicar);
  }, [aj]);
  useEffect(() => {
    history.scrollRestoration = 'manual';
    const cambio = (e: HashChangeEvent) => {
      const antes = new URL(e.oldURL).hash, ahora = location.hash, c = camino.current;
      if (c.length > 1 && c.at(-2) === ahora && intencion.current !== 'tab') { c.pop(); intencion.current ??= 'back'; }
      else { c.push(ahora); if (c.length > 60) c.shift(); alturas.current.delete(ahora); }
      alturas.current.set(antes, altura.current);
      abrir(null); avisar(''); navegar(leerRuta());
    };
    const altura = { current: scrollY };
    const anotar = () => { altura.current = scrollY; };
    addEventListener('scroll', anotar, { passive: true });
    addEventListener('hashchange', cambio);
    return () => { removeEventListener('hashchange', cambio); removeEventListener('scroll', anotar); };
  }, []);
  const clave = ruta.v === 'explorar' ? 'explorar' : location.hash || '#/';
  useLayoutEffect(() => {
    const y = alturas.current.get(location.hash);
    if (ruta.v === 'cap' && y === undefined && ruta.de) return;
    scrollTo(0, y ?? 0);
    if (!y) return;
    // El resultado puede pintarse un instante después.
    const o = new ResizeObserver(() => { if (document.documentElement.scrollHeight - innerHeight >= y) { scrollTo(0, y); o.disconnect(); } });
    o.observe(document.body);
    const t = setTimeout(() => o.disconnect(), 900);
    return () => { clearTimeout(t); o.disconnect(); };
  }, [ruta]);
  usePaso(contenido, ruta, (desde, hasta) => {
    const paso = intencion.current ?? 'forward';
    intencion.current = null;
    return desde.v === 'explorar' && hasta.v === 'explorar' ? 'tab' : paso;
  });
  const marcas: Marcas = {
    guardados, avisar,
    alternar(g) {
      const esta = guardados.some(mismo(g)), nuevos = esta ? guardados.filter((x) => !mismo(g)(x)) : [{ b: g.b, c: g.c, de: g.de, hasta: g.hasta, t: Date.now() }, ...guardados];
      if (!guardar('guardados', nuevos)) return avisar('No se ha podido guardar');
      poner(nuevos); avisar(esta ? 'Quitado de Guardados' : 'Guardado');
    },
  };
  const principal = ruta.v === 'inicio' || ruta.v === 'explorar' || ruta.v === 'guardados' || ruta.v === 'ajustes';
  const titulo = ruta.v === 'grupo' ? grupos()[ruta.g] : ruta.v === 'cap' ? listaLibros()[ruta.b].n : ruta.v === 'ficha' ? ['Tema', 'Relato', 'Personaje'][fichas()[ruta.i][1]] : TITULOS[ruta.v];
  const pestana = ruta.v === 'guardados' ? 2 : ruta.v === 'ajustes' ? 3 : ruta.v === 'explorar' || ruta.v === 'grupo' ? 1 : 0;
  const capDe = ruta.v === 'cap' ? capitulo(ruta.b, ruta.c) : null;
  return <>
    <header className="bar">
      {!principal ? <a className="back" href={ruta.v === 'grupo' ? '#/explorar' : '#/'} aria-label="Volver" onClick={(e) => {
        intencion.current = 'back';
        if (camino.current.length > 1) { e.preventDefault(); history.back(); }
      }}><Ico n="atras" /></a>
        : ruta.v === 'inicio' ? <a className="marca" href="#/" aria-label="Pregunta a la Biblia, inicio"><Simbolo /><span>Pregunta <b>a la Biblia</b></span></a> : <span />}
      {titulo && <div className="bt">{titulo}</div>}
      <div className="acciones">
        {ruta.v === 'cap' && capDe && <button type="button" className="icono" aria-label="Compartir capítulo" onClick={() => compartir(nombreCap(ruta.b, ruta.c), capDe.map((v) => v.x).join(' '), avisar)}><Ico n="compartir" /></button>}
        <BotonAa abierto={panel === 'aa'} abrir={() => abrir('aa')} />
      </div>
    </header>
    {panel === 'aa' && <PanelAa tamano={Math.round(aj.escala * 20)} fondo={aj.fondo} justificado={aj.justificado} cerrar={() => abrir(null)}
      aplicar={({ tamano, fondo, justificado }) => { const s = { fondo, justificado, escala: tamano / 20 }; ajustar(s); if (!guardar('ajustes', s)) avisar('No se ha podido guardar'); }} />}
    {panel === 'completo' && <PanelCompleto cerrar={() => abrir(null)} />}
    <main ref={contenido} key={clave} data-vista={ruta.v}>
      {ruta.v === 'inicio' && <Inicio marcas={marcas} />}
      {ruta.v === 'pregunta' && <Resultado q={ruta.q} marcas={marcas} />}
      {ruta.v === 'ficha' && <VistaFicha i={ruta.i} marcas={marcas} />}
      {ruta.v === 'explorar' && <Explorar tipo={ruta.tipo} />}
      {ruta.v === 'grupo' && <div className="list pq-lista">{fichas().map((f, i) => f[1] === 0 && f[2] === ruta.g && <FilaFicha key={i} i={i} />)}</div>}
      {ruta.v === 'cap' && <Capitulo {...ruta} />}
      {ruta.v === 'guardados' && <Guardados marcas={marcas} />}
      {ruta.v === 'ajustes' && <div className="em-menu em-ajustes">
        <Grupo titulo="Lectura"><Fila icono="libro" texto="Letra y fondo" abrir={() => abrir('aa')} /></Grupo>
        <Grupo titulo="Aplicación">
          <Fila icono="instalar" texto="Buscador completo" detalle={estado === 'si' ? 'Descargado' : estado === 'bajando' ? 'Descargando…' : estado === 'mirando' ? 'Comprobando…' : 'Sin descargar · 58 MB'} abrir={() => abrir('completo')} />
          <Fila icono="actualizar" texto="Buscar actualizaciones" abrir={() => avisos.abrir()} />
        </Grupo>
        <p className="em-pie">Texto: Sagrada Biblia. Facultad de Teología de la Universidad de Navarra, EUNSA.<br />Versión {version}</p>
      </div>}
    </main>
    <MenuCristal className="tabs" aria-label="Navegación" activa={pestana}>
      {([['Inicio', '#/', 'inicio'], ['Explorar', '#/explorar', 'explorar'], ['Guardados', '#/guardados', 'marca'], ['Ajustes', '#/ajustes', 'rueda']] as const).map(([t, h, n], i) =>
        <a key={t} href={h} draggable={false} className={pestana === i ? 'on' : ''} aria-current={pestana === i ? 'page' : undefined}
          onClick={() => { if (location.hash !== h) intencion.current = 'tab'; }}><Ico n={n} /><span>{t}</span></a>)}
    </MenuCristal>
    {aviso && <div className="aviso" role="status">{aviso}</div>}
  </>;
}

function App() {
  const [listo, poner] = useState(false), [error, fallo] = useState(false), [intento, intentar] = useState(0);
  useEffect(() => {
    let vivo = true; fallo(false);
    cargarGuia().then(cargarTextos).then(() => { if (vivo) { poner(true); setTimeout(iniciarCompleto, 900); } }, (e) => { console.error(e); if (vivo) fallo(true); });
    return () => { vivo = false; };
  }, [intento]);
  useLayoutEffect(() => { if (error) return retirarInicio(); if (listo) return presentar(); }, [listo, error]);
  if (listo) return <Aplicacion />;
  return <div className="cargando"><Simbolo ancho={120} /><div className="marca-grande">Pregunta <b>a la Biblia</b></div>
    {error && <><p>Comprueba la conexión para abrir la app por primera vez.</p><button className="probar" onClick={() => intentar((x) => x + 1)}>Reintentar</button></>}</div>;
}
class Protector extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  componentDidCatch(e: unknown) { console.error(e); retirarInicio(); }
  render() {
    return this.state.error ? <div className="cargando"><p>No se ha podido abrir la app.</p><button className="probar" onClick={() => location.reload()}>Volver a intentar</button></div> : this.props.children;
  }
}
adaptarTeclado();
// Sin ampliar con dos dedos ni con doble toque, y sin seleccionar textos por error.
for (const tipo of ['gesturestart', 'gesturechange']) document.addEventListener(tipo, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
createRoot(raiz).render(<StrictMode><Protector><App /></Protector></StrictMode>);
