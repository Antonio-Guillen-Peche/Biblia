import { useLayoutEffect, useRef, useState } from 'react';
import { Ico } from './comun';
import { apartado, pasaje, type Cita } from './motor.js';
import type { Guardado } from './archivo';

export type Marcas = { guardados: Guardado[]; alternar: (g: Omit<Guardado, 't'>) => void; avisar: (t: string) => void };
type Paso = 'corto' | 'entero' | 'contexto';

export async function compartir(cita: string, texto: string, avisar: (t: string) => void) {
  const text = texto + '\n\n' + cita + ' · Sagrada Biblia, Universidad de Navarra (EUNSA)';
  try {
    if (navigator.share) await navigator.share({ title: cita, text });
    else { await navigator.clipboard.writeText(text); avisar('Copiado'); }
  } catch (e) { if ((e as Error).name !== 'AbortError') avisar('No se ha podido compartir'); }
}

export function Tarjeta({ cita, primera, marcas }: { cita: Cita; primera?: boolean; marcas: Marcas }) {
  const d = pasaje(cita), ctx = apartado(cita);
  const texto = useRef<HTMLParagraphElement>(null);
  const [largo, medir] = useState(false), [paso, cambiar] = useState<Paso>('corto');
  useLayoutEffect(() => {
    const e = texto.current!;
    const revisar = () => { if (e.classList.contains('corto')) medir(e.scrollHeight > e.clientHeight + 4); };
    revisar();
    document.fonts?.ready.then(revisar);
  }, []);
  const g = { b: d.b, c: d.c, de: d.de, hasta: d.hasta };
  const guardado = marcas.guardados.some((x) => x.b === g.b && x.c === g.c && x.de === g.de && x.hasta === g.hasta);
  const siguiente: Paso = paso === 'corto' && largo ? 'entero' : paso !== 'contexto' && ctx ? 'contexto' : 'corto';
  const rotulo = siguiente === 'entero' ? 'Leer entero' : siguiente === 'contexto' ? 'Ver lo que va antes y después' : 'Recoger';
  const versos = paso === 'contexto' && ctx ? ctx.versos : d.versos, desde = paso === 'contexto' && ctx ? ctx.de : 0;
  return (
    <article className={primera ? 'pq-tarjeta primera' : 'pq-tarjeta'}>
      {d.titulo && <small>{d.titulo}</small>}
      <h3>{d.cita}</h3>
      <p ref={texto} className={'pq-texto' + (paso === 'corto' ? ' corto' : '')}>
        {versos.map(([n, t], i) => (
          <span key={n} className={i < desde || i >= desde + d.versos.length ? 'fuera' : undefined}><sup>{n}</sup>{t} </span>
        ))}
      </p>
      {(largo || ctx) && <button type="button" className="pq-mas" onClick={() => cambiar(siguiente)}><span>{rotulo}</span></button>}
      <div className="pq-pie">
        <a href={d.enlace}><span>Leer el capítulo</span></a>
        <button type="button" aria-pressed={guardado} aria-label={guardado ? 'Quitar de Guardados' : 'Guardar'}
          onClick={() => marcas.alternar(g)}><Ico n="marca" lleno={guardado} /></button>
        <button type="button" aria-label="Compartir"
          onClick={() => compartir(d.cita, d.versos.map(([, t]) => t).join(' '), marcas.avisar)}><Ico n="compartir" /></button>
      </div>
    </article>
  );
}
