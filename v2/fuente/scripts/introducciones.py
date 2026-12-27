"""Extrae las introducciones de la edición de Navarra sin modificar sus capítulos.

Uso: python3 scripts/introducciones.py Sagrada_Biblia.epub
"""

import json
import re
import sys
from pathlib import Path, PurePosixPath
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from lxml import html


RAIZ = Path(__file__).resolve().parents[1]
LIBROS = RAIZ / 'public' / 'libros'
COMPARTIDAS = {'2S': '1S', '2R': '1R', '2Cro': '1Cro', 'Ne': 'Esd', '3Jn': '2Jn'}
FORMATO = {'i': 'em', 'em': 'em', 'b': 'strong', 'strong': 'strong', 'sup': 'sup', 'sub': 'sub'}
BLOQUES = {'h1': 'h2', 'h2': 'h2', 'h3': 'h3', 'h4': 'h3', 'h5': 'h3', 'h6': 'h3', 'p': 'p'}
ANCLA = re.compile(r'in-([A-Za-z0-9]+)\Z')


def nombre(elemento):
    return elemento.tag.rpartition('}')[2]


def seccion(indice, titulo):
    for entrada in indice.iter():
        if nombre(entrada) != 'navPoint':
            continue
        rotulo = next(e for e in entrada if nombre(e) == 'navLabel')
        if ' '.join(''.join(rotulo.itertext()).split()) == titulo:
            enlace = next(e for e in entrada if nombre(e) == 'content')
            return enlace.attrib['src'].partition('#')[0]
    raise ValueError(f'El EPUB no contiene la sección «{titulo}».')


def contenido(elemento):
    partes = []

    def texto(valor):
        if not valor:
            return
        valor = re.sub(r'[\r\n\t ]+', ' ', valor)
        if partes and isinstance(partes[-1], str):
            partes[-1] += valor
        else:
            partes.append(valor)

    texto(elemento.text)
    for hijo in elemento:
        if hijo.tag == 'br':
            partes.append(['br'])
        elif isinstance(hijo.tag, str):
            interior = contenido(hijo)
            estilo = FORMATO.get(hijo.tag)
            if estilo and interior:
                partes.append([estilo, interior])
            else:
                for parte in interior:
                    if isinstance(parte, str):
                        texto(parte)
                    else:
                        partes.append(parte)
        texto(hijo.tail)
    return partes


def texto_plano(partes):
    return ''.join(
        parte if isinstance(parte, str) else ' ' if parte[0] == 'br' else texto_plano(parte[1])
        for parte in partes
    ).strip()


def extraer(epub, por_libro):
    with ZipFile(epub) as libro:
        contenedor = ET.fromstring(libro.read('META-INF/container.xml'))
        opf = next(e.attrib['full-path'] for e in contenedor.iter() if nombre(e) == 'rootfile')
        base = PurePosixPath(opf).parent
        paquete = ET.fromstring(libro.read(opf))
        manifiesto = {e.attrib['id']: e.attrib['href'] for e in paquete.iter() if nombre(e) == 'item'}
        orden = [manifiesto[e.attrib['idref']] for e in paquete.iter() if nombre(e) == 'itemref']
        ruta_indice = next(ruta for ruta in manifiesto.values() if ruta.endswith('.ncx'))
        indice = ET.fromstring(libro.read(str(base / ruta_indice)))
        inicio = orden.index(seccion(indice, 'INTRODUCCIONES'))
        fin = orden.index(seccion(indice, 'COMENTARIOS'))
        destinos = set(por_libro.values())
        secciones = {}
        actual = None
        for ruta in orden[inicio:fin]:
            cuerpo = html.fromstring(libro.read(str(base / ruta))).find('.//body')
            if cuerpo is None:
                continue
            anclas = [ANCLA.fullmatch(el.get('id', '')) for el in cuerpo.iter()]
            claves = [m[1] for m in anclas if m]
            if len(claves) > 1:
                raise ValueError(f'El EPUB reúne varias introducciones en {ruta}.')
            if claves:
                clave = claves[0]
                if clave in secciones:
                    raise ValueError(f'Introducción repetida: {clave}.')
                actual = {'titulo': None, 'bloques': []} if clave in destinos else None
                if actual is not None:
                    secciones[clave] = actual
            if actual is None:
                continue
            for el in cuerpo.iter(*BLOQUES):
                partes = contenido(el)
                claro = texto_plano(partes)
                if not claro:
                    continue
                navegacion = el.tag == 'p' and 'h' in el.get('class', '').split()
                if claro.casefold() == 'introducción' and (navegacion or el.tag == 'h6'):
                    continue
                if navegacion and re.match(r'^Volver al texto\b', claro):
                    continue
                if el.tag == 'h2' and actual['titulo'] is None:
                    actual['titulo'] = partes
                else:
                    actual['bloques'].append([BLOQUES[el.tag], partes])

    incompletas = [clave for clave in sorted(destinos) if clave not in secciones or
                   not secciones[clave]['titulo'] or not secciones[clave]['bloques']]
    if incompletas:
        raise ValueError('Introducciones incompletas: ' + ', '.join(incompletas))
    return {'porLibro': por_libro, 'secciones': secciones}


if __name__ == '__main__':
    indice = json.loads((LIBROS / 'indice.json').read_text(encoding='utf-8'))
    por_libro = {l['a']: COMPARTIDAS.get(l['a'], l['a']) for l in indice}
    if len(por_libro) != 73 or len(set(por_libro.values())) != 68:
        raise SystemExit('Se esperaban 73 libros y 68 introducciones en esta edición.')
    try:
        datos = extraer(sys.argv[1], por_libro)
    except (IndexError, KeyError, ValueError, StopIteration) as error:
        raise SystemExit(f'No se pudieron extraer las introducciones: {error}') from error
    destino = LIBROS / 'introducciones.json'
    destino.write_text(json.dumps(datos, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'{len(datos["secciones"])} introducciones para {len(por_libro)} libros.')
