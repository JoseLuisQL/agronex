#!/usr/bin/env python3
"""
scripts/export_agronex_pdf.py
=============================
Script de exportacion nativa a PDF del documento oficial de desarrollo XP
de AGRONEX utilizando automatizacion COM de Microsoft Word 16.0 en modo headless.

Entrada:
  C:\\Proyectos\\agronex\\AGRONEX_Desarrollo_Software_XP.docx

Salida:
  C:\\Proyectos\\agronex\\AGRONEX_Desarrollo_Software_XP.pdf

Cumple con:
- VAL-PDF-001: Exportacion nativa a PDF con Microsoft Word 16.0 COM Automation.
- Gestion limpia de recursos COM y cero procesos huerfanos de WINWORD.EXE.
"""

import sys
import os
import gc
import time
import subprocess
from pathlib import Path
from typing import List, Dict, Any

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
DOCX_PATH = PROJECT_ROOT / "AGRONEX_Desarrollo_Software_XP.docx"
PDF_PATH = PROJECT_ROOT / "AGRONEX_Desarrollo_Software_XP.pdf"


def get_winword_processes() -> List[Dict[str, Any]]:
    """Consulta procesos activos de WINWORD.EXE mediante tasklist en formato CSV."""
    try:
        res = subprocess.run(
            ["tasklist", "/FI", "IMAGENAME eq WINWORD.EXE", "/FO", "CSV", "/NH"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        procs = []
        for line in res.stdout.strip().splitlines():
            line = line.strip()
            if not line or "WINWORD.EXE" not in line.upper():
                continue
            parts = [p.strip('"') for p in line.split('","')]
            if len(parts) >= 5:
                procs.append({
                    "image": parts[0],
                    "pid": int(parts[1]) if parts[1].isdigit() else parts[1],
                    "session": parts[2],
                    "mem_usage": parts[4],
                })
        return procs
    except Exception as e:
        return [{"error": str(e)}]


def export_docx_to_pdf_word_com(
    docx_path: Path = DOCX_PATH,
    pdf_path: Path = PDF_PATH,
) -> Dict[str, Any]:
    """
    Ejecuta la exportacion a PDF de alta fidelidad mediante Word COM 16.0.
    Garantiza terminacion limpia en bloque finally y cero procesos huerfanos.
    """
    if not docx_path.exists():
        raise FileNotFoundError(f"Archivo de entrada no encontrado: {docx_path}")

    # Verificar si el archivo no esta bloqueado
    try:
        with open(docx_path, "rb") as f:
            f.read(1024)
    except PermissionError:
        raise PermissionError(f"El archivo {docx_path} esta bloqueado por otro proceso.")

    # Eliminar PDF previo si existe
    if pdf_path.exists():
        try:
            pdf_path.unlink()
        except PermissionError:
            raise PermissionError(f"No se puede sobreescribir {pdf_path}: archivo bloqueado.")

    t0 = time.perf_counter()
    pre_procs = get_winword_processes()
    print(f"[*] Procesos WINWORD.EXE previos: {len(pre_procs)}")

    import pythoncom
    import win32com.client

    pythoncom.CoInitialize()
    word_app = None
    doc = None
    word_version = "Unknown"
    word_build = "Unknown"

    try:
        print("[*] Iniciando instancia headless de Word.Application...")
        word_app = win32com.client.DispatchEx("Word.Application")
        word_app.Visible = False
        word_app.DisplayAlerts = 0  # wdAlertsNone
        word_version = str(getattr(word_app, "Version", "Unknown"))
        word_build = str(getattr(word_app, "Build", word_version))
        print(f"[*] Microsoft Word version: {word_version} (Build {word_build})")

        print(f"[*] Abriendo documento en modo solo lectura: {docx_path.name}...")
        doc = word_app.Documents.Open(
            FileName=str(docx_path.resolve()),
            ConfirmConversions=False,
            ReadOnly=True,
            AddToRecentFiles=False,
            Visible=False,
        )

        print("[*] Actualizando campos y repaginando...")
        try:
            doc.Fields.Update()
            for sec in doc.Sections:
                for footer in sec.Footers:
                    footer.Range.Fields.Update()
                for header in sec.Headers:
                    header.Range.Fields.Update()
            doc.Repaginate()
        except Exception as e:
            print(f"    [Advertencia en actualizacion de campos]: {e}")

        # Constantes de Word:
        # wdExportFormatPDF = 17
        # wdExportOptimizeForPrint = 0
        # wdExportAllDocument = 0
        # wdExportDocumentContent = 0
        # wdExportCreateHeadingBookmarks = 1
        print(f"[*] Exportando a PDF de alta fidelidad: {pdf_path.resolve()}...")
        doc.ExportAsFixedFormat(
            OutputFileName=str(pdf_path.resolve()),
            ExportFormat=17,
            OpenAfterExport=False,
            OptimizeFor=0,
            Range=0,
            From=1,
            To=1,
            Item=0,
            IncludeDocProps=True,
            KeepIRM=True,
            CreateBookmarks=1,
            DocStructureTags=True,
            BitmapMissingFonts=True,
            UseISO19005_1=False,
        )
        print("[*] ExportAsFixedFormat finalizado exitosamente.")

    finally:
        print("[*] Cerrando documento y terminando Word.Application...")
        if doc is not None:
            try:
                doc.Close(SaveChanges=0)  # wdDoNotSaveChanges = 0
            except Exception as e:
                print(f"    [Error al cerrar doc]: {e}")
            doc = None

        if word_app is not None:
            try:
                word_app.Quit()
            except Exception as e:
                print(f"    [Error al hacer Quit() de Word]: {e}")
            word_app = None

        gc.collect()
        pythoncom.CoUninitialize()

    # Pausa breve para que el sistema operativo registre la liberacion del proceso
    time.sleep(0.5)
    post_procs = get_winword_processes()
    print(f"[*] Procesos WINWORD.EXE posteriores: {len(post_procs)}")

    # Verificar procesos huerfanos creados durante esta ejecucion
    orphans = [p for p in post_procs if p not in pre_procs]
    if orphans:
        print(f"[!] ADVERTENCIA: Quedaron {len(orphans)} procesos WINWORD.EXE huerfanos: {orphans}")
        # Terminar procesos creados especificamente si quedaron colgados
        for p in orphans:
            pid = p.get("pid")
            if pid:
                print(f"    Terminando proceso PID {pid}...")
                subprocess.run(["taskkill", "/PID", str(pid), "/F"], capture_output=True)
        post_procs = get_winword_processes()

    t1 = time.perf_counter()
    wall_time_s = round(t1 - t0, 2)

    if not pdf_path.exists():
        raise RuntimeError(f"El archivo PDF no fue generado: {pdf_path}")

    pdf_size_bytes = pdf_path.stat().st_size
    pdf_size_mb = round(pdf_size_bytes / (1024 * 1024), 2)
    print(f"[*] PDF generado exitosamente: {pdf_path} ({pdf_size_mb} MB) en {wall_time_s} segundos.")

    if pdf_size_mb < 3.0:
        raise ValueError(f"El tamano del PDF es menor a 3.0 MB ({pdf_size_mb} MB).")

    return {
        "status": "PASS",
        "pdf_path": str(pdf_path),
        "pdf_size_bytes": pdf_size_bytes,
        "pdf_size_mb": pdf_size_mb,
        "word_version": f"{word_version} (Build {word_build})",
        "wall_time_s": wall_time_s,
        "winword_before_count": len(pre_procs),
        "winword_after_count": len(post_procs),
        "zero_orphaned_processes": len(post_procs) <= len(pre_procs),
    }


def main():
    print("=== Exportacion de Documento AGRONEX a PDF (Word COM 16.0) ===")
    try:
        result = export_docx_to_pdf_word_com()
        print("\n=======================================================")
        print("  EXPORTACION A PDF COMPLETADA CON EXITO (VAL-PDF-001) ")
        print(f"  Archivo: {result['pdf_path']}")
        print(f"  Tamano:  {result['pdf_size_mb']} MB")
        print(f"  Tiempo:  {result['wall_time_s']} s")
        print(f"  Cero procesos huerfanos: {result['zero_orphaned_processes']}")
        print("=======================================================")
    except Exception as e:
        print(f"\n[FALLO CRITICO EN EXPORTACION A PDF]: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
