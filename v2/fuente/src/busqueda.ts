import { cargarLibro, idVerso, listaLibros, plano, primerCap, versiculos, type Capitulo } from './datos';
import { relatos, temas, type Cita } from './itinerarios';

type Ubicacion = { libro: number; cap: number };
export type ResultadoVersiculo = Ubicacion & { ver: string; etq: string; texto: string };
export type ResultadoPasaje = Ubicacion & { ver: string; titulo: string };
export type ResultadosBusqueda = { versiculos: ResultadoVersiculo[]; pasajes: ResultadoPasaje[] };

type IndiceVersiculo = ResultadoVersiculo & { clave: string };
type IndicePasaje = ResultadoPasaje & { clave: string; texto?: string };
type IndiceBusqueda = { versiculos: IndiceVersiculo[]; pasajes: IndicePasaje[] };

export const terminosBusqueda = (texto: string) => plano(texto).match(/[\p{L}\p{N}]{2,}/gu) ?? [];
const normalizar = (texto: string) => ' ' + terminosBusqueda(texto).join(' ') + ' ';
const gramaticales = new Set(['al', 'el', 'la', 'los', 'las', 'de', 'del', 'en', 'un', 'una', 'unos', 'unas', 'que', 'por', 'para', 'con']);

function contiene(texto: string, palabra: string) {
  if (palabra.length <= 3) return texto.includes(' ' + palabra + ' ');
  return texto.includes(' ' + palabra) ||
    (palabra.endsWith('s') && texto.includes(' ' + palabra.slice(0, -1) + ' '));
}

function indexarCapitulo(cuerpo: Capitulo, libro: number, cap: number, indice: IndiceBusqueda) {
  const versos = versiculos(cuerpo).map(([, etq, texto]) => ({ libro, cap, ver: idVerso(etq), etq, texto, clave: normalizar(texto) }));
  indice.versiculos.push(...versos);

  const titulos: { titulo: string; inicio: number }[] = [];
  let inicio = 0;
  for (const [tipo, bloque] of cuerpo) {
    if (tipo === 'T' || tipo === 't') titulos.push({ titulo: bloque as string, inicio });
    if (Array.isArray(bloque)) inicio += bloque.filter(trozo => typeof trozo !== 'string').length;
  }
  for (const [i, marca] of titulos.entries()) {
    const fin = titulos.slice(i + 1).find(otra => otra.inicio > marca.inicio)?.inicio ?? versos.length;
    const tramo = versos.slice(marca.inicio, fin);
    const clave = normalizar(marca.titulo);
    indice.pasajes.push({ libro, cap, ver: tramo[0]?.ver ?? '', titulo: marca.titulo, clave,
      texto: clave + tramo.map(verso => verso.clave).join('') });
  }
}

function indexarNombre(titulo: string, [sigla, cap, desde]: Cita, indice: IndiceBusqueda, tema = '') {
  const libro = listaLibros().findIndex(l => l.a === sigla);
  if (libro !== -1) indice.pasajes.push({ libro, cap, ver: String(desde), titulo, clave: normalizar(titulo + ' ' + tema) });
}

let carga: Promise<IndiceBusqueda> | null = null;
function prepararBusqueda() {
  carga ??= Promise.all(listaLibros().map((_, i) => cargarLibro(i))).then(libros => {
    const indice: IndiceBusqueda = { pasajes: [], versiculos: [] };
    libros.forEach((capitulos, libro) => {
      const primero = primerCap(listaLibros()[libro]);
      capitulos.forEach((capitulo, i) => indexarCapitulo(capitulo, libro, primero + i, indice));
    });
    for (const tema of temas) {
      for (const [titulo, cita] of tema.pasajes) indexarNombre(titulo, cita, indice, tema.titulo);
    }
    for (const relato of relatos) for (const cita of relato.citas) indexarNombre(relato.titulo, cita, indice);
    return indice;
  }).catch(error => {
    carga = null;
    throw error;
  });
  return carga;
}

// Coinciden con una letra añadida, omitida, sustituida o cambiada de orden.
function cambioMenor(palabra: string, otra: string) {
  if (palabra.length < 5 || Math.abs(palabra.length - otra.length) > 1) return false;
  const larga = palabra.length >= otra.length ? palabra : otra;
  const corta = larga === palabra ? otra : palabra;
  let i = 0;
  while (i < corta.length && larga[i] === corta[i]) i++;
  if (larga.length > corta.length) return larga.slice(i + 1) === corta.slice(i);
  return larga.slice(i + 1) === corta.slice(i + 1) ||
    (larga[i] === corta[i + 1] && larga[i + 1] === corta[i] && larga.slice(i + 2) === corta.slice(i + 2));
}

function seleccionarPasajes(pasajes: IndicePasaje[], frase: string) {
  const destinos = new Set<string>();
  return pasajes.sort((a, b) => Number(b.clave.includes(frase)) - Number(a.clave.includes(frase)))
    .filter(pasaje => {
      const destino = [pasaje.libro, pasaje.cap, pasaje.ver].join('/');
      if (destinos.has(destino)) return false;
      destinos.add(destino);
      return true;
    });
}

export async function buscarTexto(consulta: string): Promise<ResultadosBusqueda> {
  const palabras = terminosBusqueda(consulta);
  if (!palabras.length) return { pasajes: [], versiculos: [] };
  const significativas = palabras.filter(palabra => !gramaticales.has(palabra));
  const buscadas = significativas.length ? significativas : palabras;
  const especificas = buscadas.filter(palabra => palabra !== 'parabola');
  const porTitulo = especificas.length > 1 ? especificas : buscadas;
  const indice = await prepararBusqueda();
  const frase = normalizar(consulta);
  const enTitulo = indice.pasajes.filter(pasaje => porTitulo.every(palabra => contiene(pasaje.clave, palabra)) ||
    (porTitulo.length > 1 && pasaje.clave.includes(' ' + porTitulo.join('') + ' ')));
  const enVersiculo = indice.versiculos.filter(verso => buscadas.every(palabra => contiene(verso.clave, palabra)))
    .sort((a, b) => Number(b.clave.includes(frase)) - Number(a.clave.includes(frase)));
  if (enTitulo.length || enVersiculo.length) return { pasajes: seleccionarPasajes(enTitulo, frase), versiculos: enVersiculo };

  const aproximados = indice.pasajes.filter(pasaje => {
    const faltan = porTitulo.filter(palabra => !contiene(pasaje.clave, palabra));
    return faltan.length === 1 && terminosBusqueda(pasaje.titulo).some(palabra => cambioMenor(faltan[0], palabra));
  });
  if (aproximados.length) return { pasajes: seleccionarPasajes(aproximados, frase), versiculos: [] };

  const enTramo = buscadas.length > 1 ? indice.pasajes.filter(({ texto }) =>
    texto && buscadas.every(palabra => contiene(texto, palabra))) : [];
  return { pasajes: seleccionarPasajes(enTramo, frase), versiculos: [] };
}
