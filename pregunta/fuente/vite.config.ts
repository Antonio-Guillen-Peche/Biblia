import { arranqueEsencial } from './src/menus/Arranque.mjs';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [arranqueEsencial({
    blanco: ['#fdf3dc', '#fff'], claro: ['#f8eed8', '#f8f2e6'], noche: ['#2b2415', '#151519'],
  })],
  build: {
    target: ['es2022', 'safari16'],
    assetsInlineLimit: 0,
  },
});
