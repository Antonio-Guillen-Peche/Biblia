import { cargarLibro, idVerso, listaLibros, plano, primerCap, versiculos, type Capitulo } from './datos';
import { relatos, temas, type Cita } from './itinerarios';

type Ubicacion = { libro: number; cap: number };
type ResultadoVersiculo = Ubicacion & { tipo: 'versiculo'; ver: string; etq: string; texto: string };
type ResultadoPasaje = Ubicacion & { tipo: 'pasaje'; ver: string; titulo: string };
export type ResultadoBusqueda = ResultadoVersiculo | ResultadoPasaje;
export type ResultadosBusqueda = { exactos: ResultadoBusqueda[]; variantes: ResultadoBusqueda[] };

type IndiceVersiculo = ResultadoVersiculo & { clave: string };
type IndicePasaje = ResultadoPasaje & { clave: string; texto?: string; tema?: string };
type IndiceBusqueda = { versiculos: IndiceVersiculo[]; pasajes: IndicePasaje[] };
type Entrada = IndiceVersiculo | IndicePasaje;

const tokens = (texto: string) => plano(texto).replace(/\u00ad/g, '').match(/[\p{L}\p{N}]+/gu) ?? [];
export const terminosBusqueda = (texto: string) => tokens(texto).filter(palabra => palabra.length > 1);
const normalizar = (texto: string) => ' ' + tokens(texto).join(' ') + ' ';
const normalizarFrase = (texto: string) => ' ' + plano(texto).replace(/\u00ad/g, '')
  .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
  .replace(/([^\p{L}\p{N}\s]+)/gu, ' $1 ').trim().replace(/\s+/g, ' ') + ' ';
const gramaticales = new Set(['al', 'el', 'la', 'los', 'las', 'de', 'del', 'en', 'un', 'una', 'unos', 'unas', 'que', 'por', 'para', 'con']);
const contienePalabra = (texto: string, palabra: string) => texto.includes(' ' + palabra + ' ');

export function variantesDePalabra(palabra: string): string[] {
  if (palabra.length < 3 || /\d/.test(palabra)) return [];
  const variantes = [palabra + 's', palabra + 'es'];
  if (palabra.length >= 4) variantes.push(...['oso', 'osa', 'osos', 'osas'].map(sufijo => palabra + sufijo));
  if (palabra.endsWith('z')) variantes.push(palabra.slice(0, -1) + 'ces');
  if (palabra.endsWith('ces')) variantes.push(palabra.slice(0, -3) + 'z');
  if (palabra.length > 3 && palabra.endsWith('s')) variantes.push(palabra.slice(0, -1));
  if (palabra.length > 4 && palabra.endsWith('es')) variantes.push(palabra.slice(0, -2));
  const baseAdjetivo = palabra.replace(/os[oa]s?$/, '');
  if (baseAdjetivo !== palabra && baseAdjetivo.length >= 4) variantes.push(baseAdjetivo);
  return variantes;
}

function indexarCapitulo(cuerpo: Capitulo, libro: number, cap: number, indice: IndiceBusqueda) {
  const versos: IndiceVersiculo[] = versiculos(cuerpo).map(([, etq, texto]) => ({
    tipo: 'versiculo', libro, cap, ver: idVerso(etq), etq, texto, clave: normalizar(texto),
  }));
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
    indice.pasajes.push({ tipo: 'pasaje', libro, cap, ver: tramo[0]?.ver ?? '', titulo: marca.titulo, clave,
      texto: clave + tramo.map(verso => verso.clave).join('') });
  }
}

function indexarNombre(titulo: string, [sigla, cap, desde]: Cita, indice: IndiceBusqueda, tema = '') {
  const libro = listaLibros().findIndex(l => l.a === sigla);
  if (libro !== -1) indice.pasajes.push({
    tipo: 'pasaje', libro, cap, ver: String(desde), titulo, clave: normalizar(titulo), tema: tema ? normalizar(tema) : undefined,
  });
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

function destinosUnicos() {
  const destinos = new Set<string>();
  return (resultado: ResultadoBusqueda) => {
    if (resultado.tipo === 'versiculo') return true;
    const destino = [resultado.libro, resultado.cap, resultado.ver].join('/');
    if (destinos.has(destino)) return false;
    destinos.add(destino);
    return true;
  };
}

type Termino = { palabra: string; variantes: string[] };
type Frase = { clave: string; literal: string };
const prepararFrase = (consulta: string): Frase => ({ clave: normalizar(consulta), literal: normalizarFrase(consulta) });
const prepararTermino = (palabra: string): Termino => ({ palabra, variantes: variantesDePalabra(palabra) });
const coincide = (texto: string, { palabra, variantes }: Termino) =>
  contienePalabra(texto, palabra) || variantes.some(variante => contienePalabra(texto, variante));
const coincidePorInicio = (texto: string, termino: Termino) =>
  coincide(texto, termino) || (termino.palabra.length > 3 && texto.includes(' ' + termino.palabra));

function nivelTexto(texto: string, original: string, frase: Frase, terminos: Termino[]) {
  if (texto.includes(frase.clave) && normalizarFrase(original).includes(frase.literal)) return 0;
  if (terminos.every(({ palabra }) => contienePalabra(texto, palabra))) return 1;
  if (terminos.every(termino => coincide(texto, termino))) return 2;
  return 3;
}

function nivel(entrada: Entrada, frase: Frase, terminos: Termino[]) {
  const coincidencia = nivelTexto(entrada.clave, entrada.tipo === 'pasaje' ? entrada.titulo : entrada.texto, frase, terminos);
  if (coincidencia < 3) return coincidencia;
  if (entrada.tipo === 'pasaje') {
    const compuesta = terminos.map(({ palabra }) => palabra).join('');
    if (terminos.length > 1 && contienePalabra(entrada.clave, compuesta)) return 2;
    if (entrada.tema && terminos.every(termino => coincide(entrada.clave + entrada.tema, termino))) return 2;
  }
  return 3;
}

export function buscarEnTextos<T>(elementos: T[], consulta: string, texto: (elemento: T) => string) {
  const terminos = terminosBusqueda(consulta).map(prepararTermino);
  if (!terminos.length) return elementos;
  const frase = prepararFrase(consulta);
  const entradas = elementos.map(elemento => {
    const original = texto(elemento);
    const clave = normalizar(original);
    return { elemento, clave, nivel: nivelTexto(clave, original, frase, terminos) };
  });
  const coincidencias = entradas.filter(entrada => entrada.nivel < 3);
  if (coincidencias.length) return coincidencias.sort((a, b) => a.nivel - b.nivel).map(({ elemento }) => elemento);
  return entradas.filter(({ clave }) => terminos.every(termino => coincidePorInicio(clave, termino)))
    .map(({ elemento }) => elemento);
}

export async function buscarTexto(consulta: string): Promise<ResultadosBusqueda> {
  const palabras = terminosBusqueda(consulta);
  if (!palabras.length) return { exactos: [], variantes: [] };
  const significativas = palabras.filter(palabra => !gramaticales.has(palabra));
  const buscadas = significativas.length ? significativas : palabras;
  const especificas = buscadas.filter(palabra => palabra !== 'parabola');
  const porTitulo = especificas.length > 1 ? especificas : buscadas;
  const indice = await prepararBusqueda();
  const frase = prepararFrase(consulta);
  const titulos = porTitulo.map(prepararTermino);
  const palabrasVerso = buscadas.map(prepararTermino);
  const grupos: ResultadoBusqueda[][] = [[], [], []];
  for (const pasaje of indice.pasajes) grupos[nivel(pasaje, frase, titulos)]?.push(pasaje);
  for (const verso of indice.versiculos) grupos[nivel(verso, frase, palabrasVerso)]?.push(verso);

  const unico = destinosUnicos();
  const exactos = [...grupos[0], ...grupos[1]].filter(unico);
  const variantes = grupos[2].filter(unico);
  if (exactos.length || variantes.length) return { exactos, variantes };

  const prefijos = [
    ...indice.pasajes.filter(({ clave }) => titulos.every(termino => coincidePorInicio(clave, termino))),
    ...indice.versiculos.filter(({ clave }) => palabrasVerso.every(termino => coincidePorInicio(clave, termino))),
  ].filter(unico);
  if (prefijos.length) return { exactos, variantes: prefijos };

  const aproximados = indice.pasajes.filter(pasaje => {
    const faltan = titulos.filter(termino => !coincide(pasaje.clave, termino));
    return faltan.length === 1 && terminosBusqueda(pasaje.titulo).some(palabra => cambioMenor(faltan[0].palabra, palabra));
  });
  if (aproximados.length) return { exactos, variantes: aproximados.filter(unico) };

  const enTramo = buscadas.length > 1 ? indice.pasajes.filter(({ texto }) =>
    texto && palabrasVerso.every(termino => coincide(texto, termino))) : [];
  return { exactos, variantes: enTramo.filter(unico) };
}
