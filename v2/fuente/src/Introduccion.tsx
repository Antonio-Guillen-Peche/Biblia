import { Fragment, useEffect, useState } from 'react';
import { Ico } from './comun';
import { type Libro } from './datos';

type Trozo = string | ['br'] | ['em' | 'strong' | 'sup' | 'sub', Trozo[]];
type Texto = { titulo: Trozo[]; bloques: ['h2' | 'h3' | 'p', Trozo[]][] };
type Introducciones = { porLibro: Record<string, string>; secciones: Record<string, Texto> };

let datos: Promise<Introducciones> | undefined;
function cargar() {
  if (!datos) {
    datos = fetch(import.meta.env.BASE_URL + 'libros/introducciones.json')
      .then((r): Promise<Introducciones> => {
        if (!r.ok) throw new Error('Introducciones no disponibles');
        return r.json();
      })
      .catch((error) => {
        datos = undefined;
        throw error;
      });
  }
  return datos;
}

function linea(trozos: Trozo[]) {
  return trozos.map((trozo, i) => {
    if (typeof trozo === 'string') return <Fragment key={i}>{trozo}</Fragment>;
    if (trozo[0] === 'br') return <br key={i} />;
    const [estilo, hijos] = trozo;
    const Tag = estilo === 'strong' || estilo === 'sup' || estilo === 'sub' ? estilo : 'em';
    return <Tag key={i}>{linea(hijos)}</Tag>;
  });
}

const textoPlano = (trozos: Trozo[]): string => trozos.map(trozo =>
  typeof trozo === 'string' ? trozo : trozo[0] === 'br' ? ' ' : textoPlano(trozo[1]),
).join('');

export function Introduccion({ libro, escuchar }: { libro: Libro; escuchar: (bloques: string[]) => void }) {
  const [texto, poner] = useState<Texto | null>(null);
  const [fallo, marcarFallo] = useState(false);
  const [intento, reintentar] = useState(0);

  useEffect(() => {
    let vigente = true;
    marcarFallo(false);
    cargar().then(d => {
      const entrada = d.secciones[d.porLibro[libro.a]];
      if (!entrada) throw new Error('No consta la introducción de este libro');
      if (vigente) poner(entrada);
    }).catch(() => {
      if (vigente) marcarFallo(true);
    });
    return () => { vigente = false; };
  }, [libro.a, intento]);

  return <>
    <div className="ph">
      <div className="kk">Introducción</div>
      <h1>{texto ? linea(texto.titulo) : libro.n}</h1>
    </div>
    {fallo ? <div className="vacio">
      <p role="status">No se ha podido abrir la introducción.</p>
      <button className="principal" onClick={() => reintentar(i => i + 1)}>Volver a intentar</button>
    </div> : texto ? <>
      <button className="escuchar" onClick={() => escuchar([
        textoPlano(texto.titulo), ...texto.bloques.map(([, partes]) => textoPlano(partes)),
      ])}>
        <Ico n="play" /> Escuchar introducción
      </button>
      <article className="texto">
        {texto.bloques.map(([tipo, partes], i) => {
          const Tag = tipo === 'h2' || tipo === 'h3' ? tipo : 'p';
          return <Tag key={i} className={Tag === 'p' ? 'pr' : undefined}>{linea(partes)}</Tag>;
        })}
      </article>
    </> : <p className="intro" role="status">Cargando introducción…</p>}
  </>;
}
