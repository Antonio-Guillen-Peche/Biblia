// Los enlaces internos funcionan como los controles del Misal al mantenerlos pulsados.
const controles = 'a[href^="#"], button';

function protegerControl(evento) {
  if (evento.type === 'contextmenu' && evento.pointerType === 'mouse') return;
  if (evento.target?.closest?.(controles)) evento.preventDefault();
}

window.addEventListener('contextmenu', protegerControl, { capture: true });
window.addEventListener('dragstart', protegerControl, { capture: true });
