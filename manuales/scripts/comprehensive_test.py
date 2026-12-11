#!/usr/bin/env python3
"""
comprehensive_test.py
=====================
Script de validacion tecnica independiente que analiza en profundidad
las 10 aserciones del contrato de validacion para los manuales de AGRONEX.
"""

import sys
import json
import re
from pathlib import Path
from PIL import Image
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

DOCX_PROD = MANUALES_DIR / "Manual_Usuario_Productor.docx"
DOCX_ADM = MANUALES_DIR / "Manual_Usuario_Administrador.docx"
PDF_PROD = MANUALES_DIR / "Manual_Usuario_Productor.pdf"
PDF_ADM = MANUALES_DIR / "Manual_Usuario_Administrador.pdf"

EMOJI_REGEX = re.compile(
    r"[\U00010000-\U0010ffff]|[\u2600-\u27bf]|[\u2300-\u23ff]|[\u2b50-\u2b55]|[\u203c\u2049\u2122\u2139\u2194-\u2199\u21a9-\u21aa]"
)
EM_DASH_CHARS = ["\u2014", "—", "\u2015"]
SECRET_PATTERNS = [
    re.compile(r"postgres://[^\s]+"),
    re.compile(r"JWT_SECRET"),
    # Fragmentado para detectar la credencial prohibida sin reincrustarla en el repositorio.
    re.compile(r"Admin" r"1234!"),
    re.compile(r"password\s*=\s*['\"][^'\"]+['\"]", re.IGNORECASE)
]

def check_docx_validity_and_fields(docx_path: Path):
    """Verifica VAL-PROD-001 y VAL-ADM-001: Abre con python-docx, Heading 1-3, TOC, TOF, numeración."""
    results = {
        "opens": False,
        "heading1_count": 0,
        "heading2_count": 0,
        "heading3_count": 0,
        "toc_found": False,
        "tof_found": False,
        "page_numbering_found": False,
        "headings_h1": [],
        "headings_h2": [],
        "headings_h3": [],
        "tables_count": 0,
        "paragraphs_count": 0,
        "sections_count": 0,
        "errors": []
    }
    
    try:
        doc = docx.Document(str(docx_path))
        results["opens"] = True
    except Exception as e:
        results["errors"].append(f"No abre con python-docx: {e}")
        return results

    results["paragraphs_count"] = len(doc.paragraphs)
    results["tables_count"] = len(doc.tables)
    results["sections_count"] = len(doc.sections)

    for p in doc.paragraphs:
        s_name = p.style.name if p.style else ""
        if s_name == 'Heading 1':
            results["heading1_count"] += 1
            results["headings_h1"].append(p.text)
        elif s_name == 'Heading 2':
            results["heading2_count"] += 1
            results["headings_h2"].append(p.text)
        elif s_name == 'Heading 3':
            results["heading3_count"] += 1
            results["headings_h3"].append(p.text)

    # Buscar campos TOC, TOF y PAGE/NUMPAGES en XML
    # En OpenXML los campos pueden ser w:fldSimple o secuencias w:fldChar / w:instrText
    doc_xml = doc._body._element.xml
    if 'TOC' in doc_xml:
        results["toc_found"] = True
    # Revisar w:instrText en párrafos
    for p in doc.paragraphs:
        for fld in p._p.findall(qn('w:fldSimple')):
            instr = fld.get(qn('w:instr'), '')
            if 'TOC' in instr:
                results["toc_found"] = True
            if 'PAGE' in instr:
                results["page_numbering_found"] = True
        for instr_el in p._p.findall('.//' + qn('w:instrText')):
            t = instr_el.text or ""
            if 'TOC' in t:
                results["toc_found"] = True
            if 'FIGURE' in t or 'Figura' in t:
                results["tof_found"] = True

    # Comprobar numeración de páginas en pie de secciones
    for s_idx, sec in enumerate(doc.sections):
        footer_xml = sec.footer._element.xml
        if 'PAGE' in footer_xml or 'NUMPAGES' in footer_xml:
            results["page_numbering_found"] = True

    # También verificar si hay encabezados con títulos como "Lista de Figuras" o "Índice de Figuras"
    for h in results["headings_h1"]:
        if "figura" in h.lower():
            results["tof_found"] = True

    return results

def check_structure(headings_h1, required_keywords):
    """Verifica si todas las secciones estructurales requeridas están presentes."""
    h1_combined = " \n ".join(headings_h1).lower()
    missing = []
    found = {}
    for kw in required_keywords:
        if kw.lower() in h1_combined:
            found[kw] = True
        else:
            missing.append(kw)
            found[kw] = False
    return found, missing

def check_images_and_annotations(capturas_dir: Path, expected_aspect):
    """Verifica resoluciones, aspect ratio y anotaciones de las capturas."""
    annotations_file = capturas_dir / "annotations.json"
    annotated_dir = capturas_dir / "annotated"
    raw_dir = capturas_dir / "raw"
    
    results = {
        "annotations_json_exists": annotations_file.exists(),
        "images_checked": [],
        "all_annotated_exist": True,
        "all_match_viewport": True,
        "annotations_detail": []
    }

    if not annotations_file.exists():
        return results

    with open(annotations_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    for item in data:
        img_name = item["imagen"]
        raw_path = raw_dir / img_name
        ann_path = annotated_dir / img_name
        
        info = {
            "image": img_name,
            "raw_exists": raw_path.exists(),
            "ann_exists": ann_path.exists(),
            "raw_dims": None,
            "ann_dims": None,
            "callouts_count": len(item.get("cajas", [])),
            "callouts": [b.get("n") for b in item.get("cajas", [])]
        }
        
        if ann_path.exists():
            im = Image.open(ann_path)
            info["ann_dims"] = im.size
            w, h = im.size
            if expected_aspect == "mobile":
                # Móvil viewport 390 width logico (o escala 1x, 2x, 3x)
                if w != 390 or h < 800:
                    info["viewport_match"] = False
                else:
                    info["viewport_match"] = True
            elif expected_aspect == "desktop":
                # Desktop width >= 1280 (p.ej. 1440x900)
                if w < 1280 or h < 800:
                    info["viewport_match"] = False
                else:
                    info["viewport_match"] = True
        else:
            results["all_annotated_exist"] = False

        results["images_checked"].append(info)
        
    return results

def check_callout_references_in_text(docx_path: Path):
    """Verifica que el texto de los procedimientos referencie las llamadas numéricas ([1], [2], etc.)."""
    doc = docx.Document(str(docx_path))
    full_text = []
    for p in doc.paragraphs:
        full_text.append(p.text)
    for t in doc.tables:
        for row in t.rows:
            for cell in row.cells:
                full_text.append(cell.text)
    joined = "\n".join(full_text)

    # Buscar referencias a llamadas numéricas: [1], [2], [3], [4] o "Llamada 1" o "Paso 1"
    refs_bracket = re.findall(r"\[(\d+)\]", joined)
    bracket_set = set(refs_bracket)

    # Buscar figuras referenciadas "Figura X"
    fig_refs = re.findall(r"Figura\s+(\d+)", joined, re.IGNORECASE)
    
    # Contar leyendas de figura
    fig_captions = [p.text for p in doc.paragraphs if p.text.strip().startswith("Figura ")]

    return {
        "bracket_references_count": len(refs_bracket),
        "unique_bracket_numbers": sorted(list(bracket_set), key=lambda x: int(x)),
        "figures_referenced_count": len(fig_refs),
        "figure_captions_count": len(fig_captions),
        "figure_captions": fig_captions
    }

def check_content_hygiene(docx_path: Path):
    """Verifica ausencia de emojis, em-dash, contraseñas y analiza idioma español."""
    doc = docx.Document(str(docx_path))
    emojis = []
    em_dashes = []
    secrets = []
    total_words = 0
    spanish_keywords = ["productor", "parcela", "lote", "cosecha", "riego", "andarapa", "trazabilidad", "sistema", "sincronizacion", "altitud"]
    spanish_kw_found = {k: 0 for k in spanish_keywords}

    def scan_str(txt, loc):
        nonlocal total_words
        if not txt:
            return
        words = txt.split()
        total_words += len(words)
        lower_txt = txt.lower()
        for k in spanish_keywords:
            if k in lower_txt:
                spanish_kw_found[k] += lower_txt.count(k)

        em_matches = EMOJI_REGEX.findall(txt)
        if em_matches:
            emojis.append((loc, em_matches, txt[:60]))
        for ed in EM_DASH_CHARS:
            if ed in txt:
                em_dashes.append((loc, ed, txt[:60]))
        for sp in SECRET_PATTERNS:
            if sp.search(txt):
                secrets.append((loc, sp.pattern, txt[:60]))

    for i, p in enumerate(doc.paragraphs):
        scan_str(p.text, f"Parrafo {i+1}")
    for t_idx, t in enumerate(doc.tables):
        for r_idx, row in enumerate(t.rows):
            for c_idx, cell in enumerate(row.cells):
                scan_str(cell.text, f"Tabla {t_idx+1} [F{r_idx+1}, C{c_idx+1}]")
    for s_idx, sec in enumerate(doc.sections):
        for hp in sec.header.paragraphs:
            scan_str(hp.text, f"Seccion {s_idx+1} Encabezado")
        for fp in sec.footer.paragraphs:
            scan_str(fp.text, f"Seccion {s_idx+1} Pie")

    return {
        "emojis": emojis,
        "em_dashes": em_dashes,
        "secrets": secrets,
        "total_words": total_words,
        "spanish_keywords_counts": spanish_kw_found
    }

def main():
    print("=== INICIANDO VALIDACION EXHAUSTIVA DE MANUALES AGRONEX ===")
    
    # 1. VAL-PROD-001
    prod_docx_info = check_docx_validity_and_fields(DOCX_PROD)
    print(f"\n[VAL-PROD-001] Productor DOCX Valido:")
    print(f"  Abre: {prod_docx_info['opens']}")
    print(f"  H1: {prod_docx_info['heading1_count']}, H2: {prod_docx_info['heading2_count']}, H3: {prod_docx_info['heading3_count']}")
    print(f"  TOC encontrado: {prod_docx_info['toc_found']}")
    print(f"  TOF encontrado: {prod_docx_info['tof_found']}")
    print(f"  Paginacion encontrada: {prod_docx_info['page_numbering_found']}")
    print(f"  Parrafos: {prod_docx_info['paragraphs_count']}, Tablas: {prod_docx_info['tables_count']}")

    # 2. VAL-PROD-002
    prod_req = ["Control de Versiones", "Introduccion", "Acceso", "Procedimientos", "Problemas", "Preguntas Frecuentes", "Glosario"]
    prod_struct_found, prod_struct_missing = check_structure(prod_docx_info["headings_h1"], prod_req)
    print(f"\n[VAL-PROD-002] Estructura Productor:")
    print(f"  Secciones requeridas detectadas: {prod_struct_found}")
    print(f"  Secciones faltantes: {prod_struct_missing}")

    # 3. VAL-PROD-003
    prod_img_info = check_images_and_annotations(MANUALES_DIR / "capturas" / "productor", "mobile")
    print(f"\n[VAL-PROD-003] Secuencia Movil Real Productor:")
    print(f"  Total imagenes verificadas: {len(prod_img_info['images_checked'])}")
    print(f"  Todas anotadas existen: {prod_img_info['all_annotated_exist']}")
    for img in prod_img_info['images_checked']:
        print(f"    * {img['image']}: dims={img['ann_dims']}, calls={img['callouts_count']}")

    # 4. VAL-PROD-004
    prod_callouts = check_callout_references_in_text(DOCX_PROD)
    print(f"\n[VAL-PROD-004] Anotaciones y Llamadas Productor:")
    print(f"  Total referencias [N] en texto: {prod_callouts['bracket_references_count']}")
    print(f"  Llamadas unicas: {prod_callouts['unique_bracket_numbers']}")
    print(f"  Figuras con leyenda: {prod_callouts['figure_captions_count']}")

    # 5. VAL-ADM-001
    adm_docx_info = check_docx_validity_and_fields(DOCX_ADM)
    print(f"\n[VAL-ADM-001] Administrador DOCX Valido:")
    print(f"  Abre: {adm_docx_info['opens']}")
    print(f"  H1: {adm_docx_info['heading1_count']}, H2: {adm_docx_info['heading2_count']}, H3: {adm_docx_info['heading3_count']}")
    print(f"  TOC encontrado: {adm_docx_info['toc_found']}")
    print(f"  TOF encontrado: {adm_docx_info['tof_found']}")
    print(f"  Paginacion encontrada: {adm_docx_info['page_numbering_found']}")
    print(f"  Parrafos: {adm_docx_info['paragraphs_count']}, Tablas: {adm_docx_info['tables_count']}")

    # 6. VAL-ADM-002
    adm_req = ["Control de Versiones", "Introduccion", "Acceso", "Consola Territorial", "Padron de Productores", "Parcelas", "Lotes", "Usuarios", "Investigacion", "Configuracion", "Trazabilidad", "Problemas", "Preguntas Frecuentes", "Glosario"]
    adm_struct_found, adm_struct_missing = check_structure(adm_docx_info["headings_h1"], adm_req)
    print(f"\n[VAL-ADM-002] Estructura Administrador:")
    print(f"  Secciones requeridas detectadas: {adm_struct_found}")
    print(f"  Secciones faltantes: {adm_struct_missing}")

    # 7. VAL-ADM-003
    adm_img_info = check_images_and_annotations(MANUALES_DIR / "capturas" / "admin", "desktop")
    print(f"\n[VAL-ADM-003] Secuencia Escritorio Real Administrador:")
    print(f"  Total imagenes verificadas: {len(adm_img_info['images_checked'])}")
    print(f"  Todas anotadas existen: {adm_img_info['all_annotated_exist']}")
    for img in adm_img_info['images_checked']:
        print(f"    * {img['image']}: dims={img['ann_dims']}, calls={img['callouts_count']}")

    # 8. VAL-ADM-004
    adm_callouts = check_callout_references_in_text(DOCX_ADM)
    print(f"\n[VAL-ADM-004] Anotaciones y Llamadas Administrador:")
    print(f"  Total referencias [N] en texto: {adm_callouts['bracket_references_count']}")
    print(f"  Llamadas unicas: {adm_callouts['unique_bracket_numbers']}")
    print(f"  Figuras con leyenda: {adm_callouts['figure_captions_count']}")

    # 9. VAL-CROSS-001
    prod_hygiene = check_content_hygiene(DOCX_PROD)
    adm_hygiene = check_content_hygiene(DOCX_ADM)
    print(f"\n[VAL-CROSS-001] Calidad de Contenido:")
    print(f"  Productor palabras: {prod_hygiene['total_words']}, Emojis: {len(prod_hygiene['emojis'])}, Em-dash: {len(prod_hygiene['em_dashes'])}, Secretos: {len(prod_hygiene['secrets'])}")
    print(f"  Administrador palabras: {adm_hygiene['total_words']}, Emojis: {len(adm_hygiene['emojis'])}, Em-dash: {len(adm_hygiene['em_dashes'])}, Secretos: {len(adm_hygiene['secrets'])}")
    print(f"  Terminologia en Productor: {prod_hygiene['spanish_keywords_counts']}")
    print(f"  Terminologia en Administrador: {adm_hygiene['spanish_keywords_counts']}")

    # 10. VAL-CROSS-002
    print(f"\n[VAL-CROSS-002] Calidad de Maquetacion:")
    # Rendered pages check
    rendered_prod_pages = list((MANUALES_DIR / "rendered" / "productor").glob("page-*.png"))
    rendered_adm_pages = list((MANUALES_DIR / "rendered" / "admin").glob("page-*.png"))
    print(f"  Paginas renderizadas Productor: {len(rendered_prod_pages)}")
    print(f"  Paginas renderizadas Administrador: {len(rendered_adm_pages)}")
    print(f"  Figuras numeradas en Productor: {prod_callouts['figure_captions_count']}")
    print(f"  Figuras numeradas en Administrador: {adm_callouts['figure_captions_count']}")

if __name__ == "__main__":
    main()
