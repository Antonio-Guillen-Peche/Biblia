import { useLayoutEffect } from 'react';
import { tomar } from '../archivo';
import './desenfoque.css';

const compatible = CSS.supports('selector(:has(dialog[open]))') && CSS.supports('filter', 'blur(8px)');
const transparencia = matchMedia('(prefers-reduced-transparency: reduce)');

// Se monta con la app para que también cubra los diálogos abiertos fuera de Ajustes.
export function useDesenfoqueMenus() {
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    const activo = tomar<boolean>('desenfoqueMenus', true);
    const aplicar = () => raiz.toggleAttribute('data-em-desenfoque', compatible && activo && !transparencia.matches);
    aplicar();
    transparencia.addEventListener('change', aplicar);
    return () => {
      transparencia.removeEventListener('change', aplicar);
      raiz.removeAttribute('data-em-desenfoque');
    };
  }, []);
}
