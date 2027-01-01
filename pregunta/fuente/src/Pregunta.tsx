import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Ico } from './comun';
import { buscar, fichas, leerCita, libroSolo, pasaje, sugerir, type Busqueda, type Ficha } from './motor.js';
import { CajaCrisis, CajaMaltrato, esCrisis, esMaltrato } from './Ayuda';
import { esperarCompleto, OfrecerCompleto, useCompleto } from './Completo';
import { Tarjeta, type Marcas } from './Pasaje';
import { guardar, tomar } from './archivo';

export const TIPOS = ['Tema', 'Relato', 'Personaje'] as const;
export const ICONOS = ['tema', 'libro', 'persona'] as const;
export const rutaPregunta = (q: string) => '#/p/' + encodeURIComponent(q);
export const rutaFicha = (f: Ficha) => '#/f/' + f[1] + '/' + encodeURIComponent(f[0]);
export const buscarFicha = (tipo: number, nombre: string) => fichas().findIndex((f) => f[1] === tipo && f[0] === nombre);
const recientes = () => tomar<string[]>('recientes', []);
function recordar(q: string) {
  if (!esCrisis(q) && !esMaltrato(q)) guardar('recientes', [q, ...recientes().filter((x) => x !== q)].slice(0, 5));
}

export function FilaFicha({ i }: { i: number }) {
  const f = fichas()[i];
  return <a className="row" href={rutaFicha(f)} draggable={false}><span className="n"><Ico n={ICONOS[f[1]]} /></span><span className="t">{f[0]}</span><span className="ch" /></a>;
}
function Fichas({ lista }: { lista: number[] }) {
  return <div className="pq-chips">{lista.map((i) => <a key={i} href={rutaFicha(fichas()[i])}>{fichas()[i][0]}</a>)}</div>;
}

export function Caja({ inicial = '' }: { inicial?: string }) {
  const [q, escribir] = useState(inicial), [abierta, abrir] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null), caja = useRef<HTMLFormElement>(null);
  const t = q.trim(), libro = abierta && t.length > 1 ? libroSolo(t) : null, lista = abierta && t.length > 1 ? sugerir(t).slice(0, libro ? 4 : 5) : [];
  const medir = () => {
    const e = campo.current; if (!e) return;
    e.style.height = '46px';
    const largo = e.scrollHeight > 150;
    e.style.overflowY = largo ? 'auto' : 'hidden';
    e.style.overscrollBehavior = largo ? 'contain' : 'auto';
    e.style.height = Math.min(150, e.scrollHeight) + 'px';
  };
  useLayoutEffect(medir, [q]);
  useEffect(() => {
    document.fonts?.ready.then(medir);
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) abrir(false); };
    // Solo al tocar: si se cerrara al empezar a arrastrar, la página encogería a mitad del gesto.
    document.addEventListener('pointerup', fuera);
    return () => document.removeEventListener('pointerup', fuera);
  }, []);
  // El campo solo recibe toques cuando ya está activo (pregunta.css). Así se entra siempre por aquí, con preventScroll:
  // si lo activara el iPhone por su cuenta, desplazaría la ventana entera y con ella la cabecera.
  const activar = (e: MouseEvent) => {
    const texto = campo.current;
    if (!texto || texto === document.activeElement || (e.target as Element).closest('button')) return;
    texto.focus({ preventScroll: true });
    texto.setSelectionRange(texto.value.length, texto.value.length);
  };
  return (
    <form ref={caja} role="search" className="pq-form" onSubmit={(e) => {
      e.preventDefault(); if (!t) return campo.current?.focus({ preventScroll: true });
      campo.current?.blur(); abrir(false); location.hash = rutaPregunta(t);
    }}>
      <div className="pq-caja" onClick={activar}>
        <textarea ref={campo} rows={1} maxLength={300} value={q} enterKeyHint="search" autoComplete="off" aria-label="Tu pregunta"
          placeholder="¿Qué leo cuando…?" onChange={(e) => { escribir(e.target.value); abrir(true); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); caja.current?.requestSubmit(); }
            if (e.key === 'Escape') abrir(false);
          }} />
        <button type="button" className="borrar" aria-label="Borrar búsqueda" disabled={!q}
          onPointerDown={(e) => { if (document.activeElement === campo.current) e.preventDefault(); }}
          onClick={() => { escribir(''); campo.current?.focus({ preventScroll: true }); }}><Ico n="cerrar" /></button>
        <button type="submit" className="ir" aria-label="Buscar"><Ico n="enviar" /></button>
      </div>
      {(libro || lista.length > 0) && <div className="list pq-sugerencias" data-lista-busqueda="">
        {libro && <a className="row" href={'#/l/' + (libro.i + 1) + '/1'} draggable={false}><span className="n"><Ico n="libro" /></span><span className="t">{libro.n}<small>Libro de la Biblia</small></span><span className="ch" /></a>}
        {lista.map((i) => <FilaFicha key={i} i={i} />)}
      </div>}
    </form>
  );
}

const IDEAS = ['Me cuesta perdonar', 'Estoy agotado y no puedo más', 'El hijo que volvió a casa', 'Jn 3,16'];
export function Inicio({ marcas }: { marcas: Marcas }) {
  const [ultimas, poner] = useState(recientes);
  // Cada día, un tema de «Crecer por dentro» o «Rezar».
  const temas = fichas().flatMap((f, i) => (f[1] === 0 && (f[2] === 4 || f[2] === 5) ? [i] : []));
  const hoy = new Date(), dia = Math.floor(Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) / 86400000);
  const f = fichas()[temas[(dia * 7) % temas.length]];
  return (
    <div className="pq-inicio">
      <h1>¿Qué buscas hoy?</h1>
      <p className="pq-sub">Cuenta lo que te pasa, un relato que recuerdas o una cita.</p>
      <Caja />
      <div className="pq-chips">{IDEAS.map((x) => <a key={x} href={rutaPregunta(x)}>{x}</a>)}</div>
      {ultimas.length > 0 && <section>
        <div className="pq-linea"><h2 className="lh">Últimas preguntas</h2><button type="button" onClick={() => { guardar('recientes', []); poner([]); }}>Borrar</button></div>
        <div className="list">{ultimas.map((q) => <a className="row" key={q} href={rutaPregunta(q)}><span className="n"><Ico n="hora" /></span><span className="t">{q}</span><span className="ch" /></a>)}</div>
      </section>}
      <section>
        <div className="pq-linea"><h2 className="lh">Para hoy: {f[0].toLowerCase()}</h2><a href={rutaFicha(f)}>Ver más</a></div>
        <Tarjeta cita={f[4][Math.floor(dia / temas.length) % f[4].length]} marcas={marcas} />
      </section>
      <OfrecerCompleto />
    </div>
  );
}

const relacionadas = (i: number) => fichas()[i][5].filter((j) => fichas()[j][0] !== fichas()[i][0]).slice(0, 5);
function Cuerpo({ i, marcas }: { i: number; marcas: Marcas }) {
  const f = fichas()[i];
  return <><p className="pq-tipo">{TIPOS[f[1]]}</p><h1 className="pq-titulo">{f[0]}</h1>
    {f[4].map((c, k) => <Tarjeta key={c.join()} cita={c} primera={!k} marcas={marcas} />)}</>;
}
export function VistaFicha({ i, marcas }: { i: number; marcas: Marcas }) {
  const mas = relacionadas(i);
  return <><Cuerpo i={i} marcas={marcas} />{mas.length > 0 && <><h2 className="lh">Sigue por aquí</h2><Fichas lista={mas} /></>}</>;
}

export function Resultado({ q, marcas }: { q: string; marcas: Marcas }) {
  const { estado } = useCompleto();
  const antes = useRef(estado), [descargas, contar] = useState(0);
  useEffect(() => { if (antes.current === 'bajando' && estado === 'si') contar((n) => n + 1); antes.current = estado; }, [estado]);
  const [x, poner] = useState<{ q: string; r: Busqueda } | null>(null);
  const cita = leerCita(q), crisis = esCrisis(q), maltrato = !crisis && esMaltrato(q), directo = !!cita || crisis || maltrato;
  useEffect(() => { recordar(q); }, [q]);
  useEffect(() => {
    if (directo) return;
    let vivo = true;
    esperarCompleto().then(() => buscar(q)).then((r) => { if (vivo) poner({ q, r }); });
    return () => { vivo = false; };
  }, [q, directo, descargas]);
  const abrir = (c: Ficha[4][number], primera = false) => <Tarjeta key={c.join()} cita={c} primera={primera} marcas={marcas} />;
  let cuerpo: ReactNode = <p className="pq-sub pq-buscando" role="status">Buscando…</p>;
  if (crisis || maltrato) {
    const f = fichas()[buscarFicha(0, crisis ? 'Soledad' : 'Maltrato y violencia')];
    cuerpo = <>{crisis ? <CajaCrisis /> : <CajaMaltrato />}<h2 className="lh">{crisis ? 'Dios está contigo' : 'Dios está cerca de quien sufre'}</h2>
      {(crisis ? [f[4][1], f[4][0]] : f[4]).map((c) => abrir(c))}</>;
  } else if (cita) {
    cuerpo = cita.mal !== undefined ? <><h1 className="pq-titulo">Revisa la cita</h1><p className="pq-sub">{cita.mal}</p></>
      : <><p className="pq-tipo">Cita</p><h1 className="pq-titulo">{pasaje(cita.pasaje).cita}</h1>{abrir(cita.pasaje, true)}</>;
  } else if (x?.q === q) {
    const { frases, fichas: lista, claro, pasajes } = x.r, [primera, ...otras] = lista, libro = libroSolo(q), hay = frases.length > 0 || primera !== undefined;
    const mas = primera === undefined ? [] : [...new Set([...otras, ...relacionadas(primera)])].slice(0, 5);
    cuerpo = <>
      {libro && <div className="list pq-sugerencias"><a className="row" href={'#/l/' + (libro.i + 1) + '/1'}><span className="n"><Ico n="libro" /></span><span className="t">{libro.n}<small>Abrir el libro</small></span><span className="ch" /></a></div>}
      {frases.length > 0 ? <>
        <p className="pq-tipo">Está escrito así</p><h1 className="pq-titulo">{frases.total === 1 ? pasaje(frases[0]).cita : 'Aparece ' + frases.total + ' veces'}</h1>
        {frases.map((c, k) => abrir(c, !k))}
        {lista.length > 0 && <><h2 className="lh">También puede interesarte</h2><Fichas lista={lista.slice(0, 4)} /></>}
      </> : primera !== undefined && <>
        {!claro && otras.length > 0 && <><h2 className="lh">¿Cuál se acerca más?</h2><Fichas lista={lista.slice(0, 5)} /></>}
        <Cuerpo i={primera} marcas={marcas} />
        {claro && mas.length > 0 && <><h2 className="lh">{otras.length ? '¿Buscabas otra cosa?' : 'Sigue por aquí'}</h2><Fichas lista={mas} /></>}
      </>}
      {pasajes.length > 0 && (hay ? <details className="pq-otros"><summary>Otros pasajes que se parecen</summary>{pasajes.map((c) => abrir(c))}</details>
        : <><h1 className="pq-titulo pq-parecidos">Lo más parecido</h1><p className="pq-sub">Prueba también a decirlo con otras palabras.</p>{pasajes.map((c) => abrir(c))}</>)}
      {!pasajes.length && !hay && <><h1 className="pq-titulo">No he encontrado nada</h1><p className="pq-sub">Prueba a decirlo con otras palabras, o con una sola: perdón, miedo, Zaqueo…</p></>}
      <OfrecerCompleto />
    </>;
  }
  return <div className="pq-resultado"><Caja key={q} inicial={q} /><div aria-live="polite" key={'r' + q}>{cuerpo}</div></div>;
}
