import { useLayoutEffect, useRef, type RefObject } from 'react';
import './menus.css';

export type Paso = 'tab' | 'forward' | 'back';

function mostrarPantalla(elemento: HTMLElement, paso: Paso) {
  if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const soloFundido = paso === 'tab' || document.documentElement.hasAttribute('data-teclado-en-pagina');
  const inicio: Keyframe = { opacity: .76 };
  const fin: Keyframe = { opacity: 1 };
  if (!soloFundido) {
    inicio.transform = 'translateX(' + (paso === 'back' ? -16 : 16) + 'px)';
    fin.transform = 'none';
  }
  return elemento.animate([inicio, fin], {
    duration: soloFundido ? 190 : 240,
    easing: 'cubic-bezier(.22,.75,.22,1)',
  });
}

export function usePaso<R>(
  ref: RefObject<HTMLElement | null>, ruta: R, sentido: (desde: R, hasta: R) => Paso | null,
) {
  const anterior = useRef(ruta);
  const animacion = useRef<Animation | undefined>(undefined);
  useLayoutEffect(() => {
    const desde = anterior.current;
    anterior.current = ruta;
    if (desde === ruta || !ref.current) return;
    animacion.current?.cancel();
    const paso = sentido(desde, ruta);
    animacion.current = paso ? mostrarPantalla(ref.current, paso) : undefined;
  }, [ref, ruta, sentido]);
  useLayoutEffect(() => () => animacion.current?.cancel(), []);
}

// La posición y el ancho se ajustan a las columnas de cada aplicación.
export function Indicador({ desplazamiento, tab }: { desplazamiento: string; tab?: string }) {
  return <span aria-hidden="true" className="indicador em-indicador" data-tab={tab}
    style={{ transform: 'translateX(' + desplazamiento + ')' }} />;
}
