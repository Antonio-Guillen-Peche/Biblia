import { useEffect, useState } from 'react';
import { Hoja } from './menus/Menus';
import { borrarModelo, cargarModelo, conSentido, modeloGuardado } from './motor.js';

// El buscador completo es una descarga aparte. Su estado se comparte entre pantallas.
export type Estado = 'mirando' | 'no' | 'bajando' | 'si' | 'fallo';
let estado: Estado = 'mirando', avance = 0;
const oyentes = new Set<() => void>();
function poner(e: Estado, x = avance) { estado = e; avance = x; oyentes.forEach((f) => f()); }
let avisar = () => {};
const comprobado = new Promise<void>((r) => { avisar = r; });
// Si el buscador completo ya está descargado, se le espera un momento para no cambiar el resultado a la vista.
export const esperarCompleto = () => Promise.race([comprobado, new Promise<void>((r) => setTimeout(r, 5000))]);
export async function iniciarCompleto() {
  try {
    if (!await modeloGuardado()) { avisar(); return poner('no'); }
    await cargarModelo(() => {}); poner('si');
  } catch (e) { console.error(e); poner('no'); }
  avisar();
}
export async function descargarCompleto() {
  if (estado === 'bajando') return;
  poner('bajando', 0);
  try { await cargarModelo((x) => poner('bajando', x)); navigator.storage?.persist?.(); poner('si'); }
  catch (e) { console.error(e); poner(conSentido() ? 'si' : 'fallo'); }
}
export function useCompleto() {
  const [, pintar] = useState(0);
  useEffect(() => { const f = () => pintar((n) => n + 1); oyentes.add(f); return () => { oyentes.delete(f); }; }, []);
  return { estado, avance };
}
function Progreso({ x }: { x: number }) {
  return <div className="pq-barra" role="progressbar" aria-valuenow={Math.round(x * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: x * 100 + '%' }} /></div>;
}
export function OfrecerCompleto() {
  const { estado, avance } = useCompleto();
  if (estado === 'si' || estado === 'mirando') return null;
  return (
    <section className="pq-ayuda">
      <p>{estado === 'bajando' ? (avance >= 0.99 ? 'Preparando…' : 'Descargando… Puedes seguir usando la app.') :
        estado === 'fallo' ? 'No se ha podido descargar. Comprueba la conexión.' :
        'Con el buscador completo te entiende mejor cuando escribes con tus palabras. Son 58 MB, mejor con wifi.'}</p>
      {estado === 'bajando' ? <Progreso x={avance} /> :
        <button type="button" className="pq-boton suave" onClick={descargarCompleto}>{estado === 'fallo' ? 'Volver a intentar' : 'Descargar'}</button>}
    </section>
  );
}
export function PanelCompleto({ cerrar }: { cerrar: () => void }) {
  const { estado, avance } = useCompleto();
  return (
    <Hoja titulo="Buscador completo" cerrar={cerrar}>
      <p className="em-nota" role="status">{estado === 'si' ? 'Está descargado y funciona sin conexión.' :
        estado === 'bajando' ? 'Descargando…' : estado === 'fallo' ? 'No se ha podido descargar. Comprueba la conexión.' :
        'Entiende mejor lo que escribes con tus palabras. Son 58 MB, mejor con wifi.'}</p>
      {estado === 'bajando' ? <Progreso x={avance} /> : estado === 'si' ?
        <button type="button" className="em-principal" onClick={async () => { await borrarModelo(); poner('no', 0); }}>Borrar la descarga</button> :
        <button type="button" className="em-principal" onClick={descargarCompleto}>Descargar</button>}
    </Hoja>
  );
}
