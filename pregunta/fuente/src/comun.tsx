const ICONOS: Record<string, string> = {
  tema: 'M12 20 4 12C-1 6 6 0 12 6c6-6 13 0 8 6Z',
  persona: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 8 0 0 1 16 0',
  hora: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  enviar: 'M12 20V4m-7 7 7-7 7 7',
  explorar: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM15.5 8.5l-2 5-5 2 2-5z',
  'chevron-right': 'M9 5l7 7-7 7',
  'chevron-left': 'M15 5l-7 7 7 7',
  'calendar-days': 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h.1m3.9 0h.1m3.9 0h.1M8 17h.1m3.9 0h.1',
  'refresh-cw': 'M3 11a9 9 0 0 1 16-5l2 3m0-6v6h-6m6 4a9 9 0 0 1-16 5l-2-3m0 6v-6h6',
  ajustes: 'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  corazon: 'M12 20 4 12C-1 6 6 0 12 6c6-6 13 0 8 6Z',
  paralelo: 'M3 4h7v16H3zM14 4h7v16h-7zM5.5 8h2m9 0h2m-13 4h2m9 0h2',
  olas: 'M3 8q2-3 5 0t5 0t5 0q1 1 3 0M3 13q2-3 5 0t5 0t5 0q1 1 3 0M3 18q2-3 5 0t5 0t5 0q1 1 3 0',
  cruz: 'M10 3h4v5h5v4h-5v9h-4v-9H5V8h5Z',
  perdon: 'M5 10a7.5 7.5 0 1 1 1 7M5 4v6h6',
  brote: 'M12 21v-7C6 14 3 11 3 6c6 0 9 3 9 8Zm0 1q-1-8 9-9-1 9-9 9',
  sol: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  inicio: 'M3 10 12 2l9 8v11h-6v-8H9v8H3Z',
  tomo: 'M5 19a2 2 0 0 1 2-2h12V3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12M18 17v4',
  auriculares: 'M3 15v-3a9 9 0 0 1 18 0v3M3 15a2 2 0 0 1 2-2h2v7H5a2 2 0 0 1-2-2Zm18 0a2 2 0 0 0-2-2h-2v7h2a2 2 0 0 0 2-2Z',
  flecha: 'M4 12h16m-7-7 7 7-7 7',
  rueda: 'M9 4l1-2h4l1 2 2 1 2-.7 2 2.8-.9 2 1 2 1.4.7v3l-2 .7-1 2 .3 2-3 1.7L15 20l-2 .8-.8 1.2H9l-1-2-2-1-1.6.1L2 16l1-2-1-2V9l2-.7 1-2-.2-2L7 3z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  casa: 'M3 11 12 3l9 8m-16-2v11h5v-6h4v6h5V9',
  camino: 'M12 21V3M4 5h14l3 3-3 3H4ZM12 14H6l-3 3 3 3h6',
  luz: 'm12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z',
  mas: 'M5 12h.1m6.9 0h.1m6.9 0h.1',
  cerrar: 'M6 6l12 12M6 18L18 6',
  ampliar: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  reducir: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  papelera: 'M4 6h16M9 6V3h6v3m3 0-1 14H7L6 6m4 4v6m4-6v6',
  nota: 'M13 4H4v16h16v-9M9 15l1-4L19 2l3 3-9 9z',
  compartir: 'M14.5 5.5l6 6-6 6M20 11.5h-7.5A8.5 8.5 0 0 0 4 20',
  visto: 'M4 13l5 5L20 6',
  copia: 'M8 3h12v14h-4m0-10H4v14h12z',
  sonido: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  atras: 'M15 18l-6-6 6-6',
  libro:
    'M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z',
  buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',
  marca: 'M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
  play: 'M7 4l13 8-13 8z',
  pausa: 'M7 4h3v16H7zM14 4h3v16h-3z',
  ant: 'M19 20L9 12l10-8zM5 19V5',
  sig: 'M5 4l10 8-10 8zM19 5v14',
  stop: 'M6 6h12v12H6z',
  izq: 'M15 18l-6-6 6-6',
  der: 'M9 18l6-6-6-6',
};
// Símbolo de la app: un bocadillo con el libro abierto, el mismo del icono.
export const Simbolo = ({ ancho = 32 }: { ancho?: number }) => (
  <svg className="simbolo" viewBox="2 3 60 58" width={ancho} height={(ancho * 58) / 60} aria-hidden="true">
    <path d="M32 7C17 7 6 16.5 6 28.5c0 7.2 4 13.4 10.2 17.3L14 57l12.5-7.2c1.8.3 3.6.4 5.5.4 15 0 26-9.5 26-21.7S47 7 32 7Z" fill="none" stroke="currentColor" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M32 23c-3.4-2.6-7.3-3.4-11.5-3.3v15.6c4.2-.1 8.1.7 11.5 3.3 3.4-2.6 7.3-3.4 11.5-3.3V19.7c-4.2-.1-8.1.7-11.5 3.3Zm0 0v15.3" fill="none" stroke="var(--gold)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export const Ico = ({ n, lleno }: { n: string; lleno?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={lleno ? 'ico lleno' : 'ico'}>
    <path d={ICONOS[n]} />
  </svg>
);

