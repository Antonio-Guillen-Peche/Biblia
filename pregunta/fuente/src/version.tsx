import { useEffect } from 'react';
import { version } from '../package.json';
import { abrirActualizaciones, vigilarActualizaciones } from '../../../fuente/src/actualizaciones.js';
export { version };

export function useVersion() {
  const opciones = {
    nombre: 'Pregunta a la Biblia', version, mensaje: 'INSTALAR_PREGUNTA', confirmarVersion: true,
  };
  useEffect(() => {
    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
    let vigente = true;
    let dejar: (() => void) | undefined;
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(registro => {
      if (vigente) dejar = vigilarActualizaciones(registro, opciones);
    }).catch(() => {});
    return () => { vigente = false; dejar?.(); };
  }, []);
  return { abrir: () => abrirActualizaciones(opciones) };
}
