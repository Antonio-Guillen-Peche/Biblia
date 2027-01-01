// Lo que guarda la app en este dispositivo.
import type { Fondo } from './menus/Menus';
export type Ajustes = { fondo: Fondo; escala: number; justificado: boolean };
export type Guardado = { b: number; c: number; de: string; hasta: string; t: number };
export const inicial: Ajustes = { fondo: 'auto', escala: 1, justificado: false };
const CLAVE = 'pregunta:';
export function tomar<T>(k: string, def: T): T {
  try { return JSON.parse(localStorage.getItem(CLAVE + k) ?? 'null') ?? def; } catch { return def; }
}
export function guardar(k: string, v: unknown) {
  try { localStorage.setItem(CLAVE + k, JSON.stringify(v)); return true; } catch { return false; }
}
export const mismo = (a: Omit<Guardado, 't'>) => (x: Guardado) => x.b === a.b && x.c === a.c && x.de === a.de && x.hasta === a.hasta;
