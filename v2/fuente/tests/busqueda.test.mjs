import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const proyecto = new URL('../', import.meta.url);
const bundle = await build({
  stdin: {
    contents: "export { cargarIndice } from './src/datos'; export { buscarEnTextos, buscarTexto } from './src/busqueda';",
    resolveDir: fileURLToPath(proyecto),
  },
  bundle: true,
  format: 'esm',
  write: false,
  define: { 'import.meta.env.BASE_URL': '"./"' },
});
const codigo = Buffer.from(bundle.outputFiles[0].text).toString('base64');
const { buscarEnTextos, buscarTexto, cargarIndice } = await import('data:text/javascript;base64,' + codigo);

test('las palabras completas preceden a las variantes y el clamor no coincide con amor', () => {
  const entradas = ['El clamor', 'Los amores', 'El amor', 'Clamoroso'];
  assert.deepEqual(buscarEnTextos(entradas, 'amor', texto => texto), ['El amor', 'Los amores']);
  assert.deepEqual(buscarEnTextos(['Pan y vino', 'Los panes', 'Campana'], 'panes', texto => texto), ['Los panes', 'Pan y vino']);
});

test('la frase exacta precede a las mismas palabras en otro orden', () => {
  const entradas = ['Hijo perdido del padre', 'El padre, del hijo perdido', 'El padre del hijo perdido', 'Padre del hijo perdido'];
  assert.deepEqual(buscarEnTextos(entradas, 'padre del hijo perdido', texto => texto),
    ['El padre del hijo perdido', 'Padre del hijo perdido', 'Hijo perdido del padre', 'El padre, del hijo perdido']);
});

test('los resultados de la Biblia mantienen este orden entre títulos y versículos', async (t) => {
  t.mock.method(globalThis, 'fetch', async ruta => new Response(await readFile(new URL(ruta, new URL('public/', proyecto)))));
  await cargarIndice();

  const amor = await buscarTexto('amor');
  assert.ok(amor.exactos.length > 0);
  assert.ok(amor.variantes.length > 0);
  for (const resultado of amor.exactos) {
    const texto = resultado.tipo === 'pasaje' ? resultado.titulo : resultado.texto;
    assert.match(texto.replace(/\u00ad/g, ''), /\bamor\b/i);
  }
  for (const resultado of amor.variantes) {
    const texto = resultado.tipo === 'pasaje' ? resultado.titulo : resultado.texto;
    assert.match(texto.replace(/\u00ad/g, ''), /\bamores\b|\bamoros[ao]s?\b/i);
  }

  const oracion = await buscarTexto('Padre nuestro');
  assert.equal(oracion.exactos[0]?.tipo, 'versiculo');
  assert.equal(oracion.exactos[0]?.cap, 6);
  assert.equal(oracion.exactos[0]?.ver, '9');
  assert.ok(oracion.variantes.some(resultado => resultado.tipo === 'pasaje' && /Padrenuestro/i.test(resultado.titulo)));

  const parabola = await buscarTexto('hijo prodigo');
  assert.equal(parabola.exactos[0]?.titulo, 'El hijo pródigo');
  assert.equal(parabola.exactos[0]?.ver, '11');
});
