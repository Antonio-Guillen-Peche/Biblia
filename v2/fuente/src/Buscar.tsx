import { useEffect, useState, useRef } from 'react';
import {
  capitulo,
  buscarLibro,
  idVerso,
  leerCita,
  plano,
  versiculos,
  type Cita,
  type Libro,
} from './datos';
import { buscarTexto, terminosBusqueda, variantesDePalabra, type ResultadoBusqueda, type ResultadosBusqueda } from './busqueda';
import { link, referencia } from './rutas';
import { Ico } from './comun';
function Resaltado({ texto, formas }: { texto: string; formas: Set<string> }) {
  const partes = texto.split(/([\p{L}\p{N}\u00ad]+)/gu);
  return <>{partes.map((parte, i) => formas.has(plano(parte.replace(/\u00ad/g, '')))
    ? <mark key={i}>{parte}</mark>
    : parte)}</>;
}

function GrupoResultados({ titulo, lista, libros, formas }: {
  titulo: string; lista: ResultadoBusqueda[]; libros: Libro[]; formas: Set<string>;
}) {
  if (!lista.length) return null;
  return (
    <section>
      <h2 className="lh" role="status">{titulo}</h2>
      <div className="list resultados">
        {lista.map((r, i) => (
          <a className="row" key={[r.tipo, r.libro, r.cap, r.ver, i].join('/')}
            href={link({ b: r.libro, c: r.cap, ver: r.ver })}>
            <span className="t">
              {r.tipo === 'pasaje' ? (
                <>
                  <strong><Resaltado texto={r.titulo} formas={formas} /></strong>
                  <small>{referencia(libros[r.libro], r.cap, r.ver)}</small>
                </>
              ) : (
                <>
                  <b>{libros[r.libro].a} {r.cap || 'Pról.'},{r.etq}</b>{' '}
                  <Resaltado texto={r.texto} formas={formas} />
                </>
              )}
            </span>
            {r.tipo === 'pasaje' && <span className="ch" />}
          </a>
        ))}
      </div>
    </section>
  );
}

// Para lo que no se encuentra por palabras: «me cuesta perdonar», «el hijo que volvió a casa».
function Preguntar({ consulta = '' }: { consulta?: string }) {
  return (
    <div className="list cita preguntar">
      <a className="row" href={'./asistente/' + (consulta && '#q=' + encodeURIComponent(consulta))}>
        <span className="n"><Ico n="pregunta" /></span>
        <span className="t">Pregunta a la Biblia
          <small>{consulta ? 'Buscar pasajes sobre «' + consulta + '»' : 'Cuenta qué te pasa o qué buscas'}</small></span>
        <span className="ch" />
      </a>
    </div>
  );
}

/* ---------------- aplicación ---------------- */
const TAMANO_PAGINA = 40;
type Lista = ResultadosBusqueda & { q: string; limite: number };
let previa: Lista | null = null;
function consulta() {
  try {
    return sessionStorage.getItem('biblia:q') || '';
  } catch {
    return '';
  }
}
async function comprobarVersiculos(cita: Cita) {
  if (!cita.ver) return true;
  const ids = versiculos(await capitulo(cita.libro, cita.cap)).map(([, etiqueta]) => idVerso(etiqueta));
  const primero = ids.indexOf(cita.ver);
  return primero >= 0 && ids.indexOf(cita.hasta ?? cita.ver) >= primero;
}
export function Buscar({ libros, inicio }: { libros: Libro[]; inicio?: string }) {
  const [q, setQ] = useState(inicio ?? consulta),
    [res, setRes] = useState(previa);
  const [estado, estadoDe] = useState(''),
    [intento, reintentar] = useState(0),
    [citaValidada, validarCita] = useState('');
  const t = q.trim(),
    cita = leerCita(t),
    nombre = plano(t),
    entrada = useRef<HTMLInputElement>(null);
  const librosAfines =
    nombre.length >= 2 && !/\d/.test(nombre)
      ? libros.flatMap((l, i) => (plano(l.n).includes(nombre) ? [i] : [])).slice(0, 6)
      : [];
  const href = cita ? link({ b: cita.libro, c: cita.cap, ver: cita.ver, hasta: cita.hasta }) : '';
  const directa = cita && /\d/.test(t.replace(/^[1-3]\s*(?=\D)/, ''));
  const exacto = cita && !directa && buscarLibro(t, false) >= 0;
  const palabras = terminosBusqueda(t);
  const explicita = !!directa || !!exacto;
  useEffect(() => {
    let vivo = true;
    validarCita('');
    estadoDe('');
    try {
      sessionStorage.setItem('biblia:q', q);
    } catch {}
    if (!t) return;
    if (directa && cita) {
      if (!cita.ver) return;
      estadoDe('Comprobando la cita…');
      comprobarVersiculos(cita)
        .then((valida) => {
          if (!vivo) return;
          if (valida) validarCita(t);
          estadoDe(valida ? '' : 'Revisa el versículo inicial y el final de la cita.');
        })
        .catch(() => {
          if (vivo) estadoDe('Sin conexión. Vuelve a intentarlo.');
        });
      return () => {
        vivo = false;
      };
    }
    if (exacto) return;
    if (/\d+\s*[,.:]\s*\d+/.test(t)) {
      estadoDe('Comprueba el libro y el capítulo. Por ejemplo, Jn 3,16-18.');
      return;
    }
    if (!palabras.length) {
      estadoDe('Escribe al menos dos letras.');
      return;
    }
    if (previa?.q === t) {
      setRes(previa);
      return;
    }
    estadoDe('Buscando en los 73 libros…');
    const timer = setTimeout(() => {
      buscarTexto(t)
        .then((r) => {
          if (vivo) {
            previa = { ...r, q: t, limite: TAMANO_PAGINA };
            setRes(previa);
            estadoDe('');
          }
        })
        .catch(() => {
          if (vivo) estadoDe('Sin conexión. Vuelve a intentarlo.');
        });
    }, 310);
    return () => {
      vivo = false;
      clearTimeout(timer);
    };
  }, [q, intento]);
  return (
    <>
      <form
        className="sbox"
        role="search"
        aria-label="Buscar en la Biblia"
        onSubmit={async (e) => {
          e.preventDefault();
          const campo = entrada.current;
          campo?.blur();
          if (directa && cita) {
            if (cita.ver && citaValidada !== t) {
              try {
                if (!await comprobarVersiculos(cita)) return;
              } catch {
                return;
              }
            }
            if (campo?.isConnected && campo.value === q) location.hash = href;
          } else if (exacto && cita) location.hash = '#/l/' + (cita.libro + 1);
        }}
      >
        <Ico n="buscar" />
        <input
          type="search"
          ref={entrada}
          id="consulta"
          aria-label="Buscar una cita, palabra o pasaje"
          placeholder="Cita, palabra o pasaje"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          value={q}
          maxLength={160}
          onChange={(e) => setQ(e.target.value)}
        />
        {directa && <button type="submit">Ir</button>}
      </form>
      <div className="lista-busqueda" key={t} role="region" aria-label="Resultados de búsqueda" tabIndex={0}>
        {!t && (
          <>
            <h2 className="lh">Buscar en la Biblia</h2>
            <p className="intro">Busca por cita, libro, palabras o nombre de un pasaje.</p>
            <Preguntar />
            <div className="list ejemplos">
              {['Jn 3,16', 'Hijo pródigo', 'Salmos', 'misericordia'].map((z) => (
                <button className="row" key={z} onClick={() => setQ(z)}>
                  <Ico n="buscar" />
                  <span className="t">{z}</span>
                  <span className="ch" />
                </button>
              ))}
            </div>
          </>
        )}
        {directa && cita && (!cita.ver || citaValidada === t) && !estado && (
          <div className="list cita">
            <a className="row" href={href}>
              <span className="t">Ir a {referencia(libros[cita.libro], cita.cap, cita.ver, cita.hasta)}</span>
              <span className="ch" />
            </a>
          </div>
        )}
        {!directa && (librosAfines.length > 0 || cita) && (
          <div className="list cita">
            {Array.from(new Set([...(cita ? [cita.libro] : []), ...librosAfines])).map((i) => (
              <a key={i} className="row" href={'#/l/' + (i + 1)}>
                <span className="n">{libros[i].a}</span>
                <span className="t">{libros[i].n}</span>
                <span className="ch" />
              </a>
            ))}
          </div>
        )}
        {estado && (
          <p role="status" className="intro">
            {estado}
          </p>
        )}
        {estado.startsWith('Sin conexión') && (
          <button className="alterno" onClick={() => reintentar((x) => x + 1)}>
            Reintentar
          </button>
        )}
        {!explicita && !estado && res && res.q === t && (
          <>
            {!res.exactos.length && (palabras.length > 1 || !res.variantes.length) && <Preguntar consulta={t} />}
            {!res.exactos.length && !res.variantes.length && !librosAfines.length && !cita && (
              <p className="lh" role="status">Sin resultados para «{t}»</p>
            )}
            <GrupoResultados titulo={res.exactos.length === 1 ? '1 coincidencia exacta' : res.exactos.length + ' coincidencias exactas'}
              lista={res.exactos.slice(0, res.limite)} libros={libros} formas={new Set(palabras)} />
            {res.exactos.length > 0 && palabras.length > 1 && <Preguntar consulta={t} />}
            <GrupoResultados titulo="Variantes" lista={res.variantes.slice(0, Math.max(0, res.limite - res.exactos.length))}
              libros={libros} formas={new Set(palabras.flatMap(palabra => [palabra, ...variantesDePalabra(palabra)]))} />
            {res.exactos.length + res.variantes.length > res.limite && (
              <button className="alterno" onClick={() => {
                previa = { ...res, limite: res.limite + TAMANO_PAGINA };
                setRes(previa);
              }}>
                Ver más resultados
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
