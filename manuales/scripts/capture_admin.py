import os
import time
from playwright.sync_api import sync_playwright
from PIL import Image

CHROME_PATH = "C:/Program Files/Google/Chrome/Application/chrome.exe"
BASE_URL = "http://localhost:3101"
OUTPUT_DIR = "C:/Proyectos/agronex/manuales/capturas/admin/raw"

def ensure_dir(path):
    os.makedirs(path, exist_ok=True)

def dismiss_onboarding(page):
    try:
        skip_btn = page.locator("[aria-label='Cerrar guía interactiva'], [data-testid='onboarding-skip-btn']").first
        if skip_btn.is_visible(timeout=1500):
            print("  Dismissing onboarding guide...")
            skip_btn.click()
            page.wait_for_timeout(600)
    except Exception:
        pass

def capture_screen(page, filename, description):
    filepath = os.path.join(OUTPUT_DIR, filename)
    print(f"Capturing [{filename}]: {description}...")
    page.screenshot(path=filepath)
    with Image.open(filepath) as img:
        print(f"  -> Saved {filename} ({img.size[0]}x{img.size[1]})")

def run():
    ensure_dir(OUTPUT_DIR)
    admin_password = os.environ.get("AGRONEX_ADMIN_PASSWORD")
    if not admin_password:
        raise SystemExit(
            "AGRONEX_ADMIN_PASSWORD es obligatorio para capturar el manual; no existen credenciales por defecto."
        )

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME_PATH, headless=True)
        # Desktop viewport 1440x900 as required
        context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = context.new_page()

        # ---------------------------------------------------------
        # 1. Login
        # ---------------------------------------------------------
        print("\n=== STEP 1: LOGIN ===")
        page.goto(f"{BASE_URL}/(auth)/login", wait_until="networkidle")
        page.wait_for_timeout(1000)

        # Fill credentials cleanly with masked password
        dni_input = page.locator("[aria-label='Documento de Identidad (DNI)'], input[placeholder*='8 dígitos']").first
        pass_input = page.locator("[aria-label='Contraseña'], input[type='password']").first

        if dni_input.count() > 0:
            dni_input.fill("10000001")
        if pass_input.count() > 0:
            pass_input.fill(admin_password)

        page.wait_for_timeout(600)
        capture_screen(page, "01-login.png", "Pantalla de inicio de sesión escritorio con credenciales administrativas")

        # ---------------------------------------------------------
        # 2. Login execution & Panel General
        # ---------------------------------------------------------
        print("\n=== STEP 2: PANEL GENERAL ===")
        login_btn = page.locator("[aria-label='Ingresar al Sistema']").first
        login_btn.click()

        page.wait_for_timeout(3000)
        dismiss_onboarding(page)
        page.wait_for_timeout(1000)

        capture_screen(page, "02-panel.png", "Consola Territorial y Panel General con métricas ejecutivas")

        # ---------------------------------------------------------
        # 3. Productores
        # ---------------------------------------------------------
        print("\n=== STEP 3: PRODUCTORES ===")
        page.goto(f"{BASE_URL}/producers", wait_until="networkidle")
        page.wait_for_timeout(2000)
        dismiss_onboarding(page)
        capture_screen(page, "03-productores.png", "Padrón territorial de productores agrícolas registrados")

        # ---------------------------------------------------------
        # 4. Parcelas
        # ---------------------------------------------------------
        print("\n=== STEP 4: PARCELAS ===")
        page.goto(f"{BASE_URL}/parcels", wait_until="networkidle")
        page.wait_for_timeout(2000)
        dismiss_onboarding(page)
        capture_screen(page, "04-parcelas.png", "Catastro georreferenciado de parcelas y altitud m s.n.m.")

        # ---------------------------------------------------------
        # 5. Lotes y Códigos QR
        # ---------------------------------------------------------
        print("\n=== STEP 5: LOTES Y CÓDIGOS QR ===")
        page.goto(f"{BASE_URL}/lots", wait_until="networkidle")
        page.wait_for_timeout(2000)
        dismiss_onboarding(page)
        capture_screen(page, "05-lotes-qr.png", "Gestión de lotes de palto Hass y emisión de pasaportes QR")

        # 5b. Modal Pasaporte QR
        print("\n=== STEP 5b: MODAL PASAPORTE QR ===")
        qr_btn = page.locator("[aria-label*='Ver código QR']").first
        if qr_btn.count() > 0:
            print("  Opening QR passport modal...")
            qr_btn.click()
            page.wait_for_timeout(1500)
            capture_screen(page, "05b-modal-qr.png", "Modal oficial de Pasaporte Digital QR para LOTE-AND-001")
            
            # Close modal
            close_modal = page.locator("[aria-label='Cerrar modal'], [aria-label='Cerrar']").first
            if close_modal.count() > 0:
                close_modal.click()
                page.wait_for_timeout(800)
            else:
                page.keyboard.press("Escape")
                page.wait_for_timeout(800)
        else:
            print("  Warning: QR button not found directly, trying selector...")

        # ---------------------------------------------------------
        # 6. Usuarios y Accesos
        # ---------------------------------------------------------
        print("\n=== STEP 6: USUARIOS Y ACCESOS ===")
        page.goto(f"{BASE_URL}/users", wait_until="networkidle")
        page.wait_for_timeout(2000)
        dismiss_onboarding(page)
        capture_screen(page, "06-usuarios.png", "Gestión de usuarios del sistema, roles RBAC y accesos")

        # ---------------------------------------------------------
        # 7. Módulo de Investigación Científica (SPSS / Pretest-Postest)
        # ---------------------------------------------------------
        print("\n=== STEP 7: INVESTIGACIÓN ===")
        page.goto(f"{BASE_URL}/research", wait_until="networkidle")
        page.wait_for_timeout(2000)
        dismiss_onboarding(page)
        capture_screen(page, "07-investigacion.png", "Módulo de investigación de tesis con matriz Pretest/Postest N=14")

        # ---------------------------------------------------------
        # 8. Configuración del Sistema
        # ---------------------------------------------------------
        print("\n=== STEP 8: CONFIGURACIÓN ===")
        page.goto(f"{BASE_URL}/settings", wait_until="networkidle")
        page.wait_for_timeout(2000)
        dismiss_onboarding(page)
        capture_screen(page, "08-configuracion.png", "Panel de configuración, modo de entorno y preferencias")

        # 8b. Configuración - Telemetría y Salud del Sistema
        print("\n=== STEP 8b: CONFIGURACIÓN TELEMETRÍA ===")
        # Scroll down in the main content container to reveal telemetry
        page.mouse.wheel(0, 500)
        page.wait_for_timeout(1000)
        capture_screen(page, "08b-configuracion-telemetria.png", "Telemetría del servidor Bun/Hono, PostgreSQL y auditoría")

        # ---------------------------------------------------------
        # 9. Ficha Pública de Trazabilidad por QR
        # ---------------------------------------------------------
        print("\n=== STEP 9: FICHA PÚBLICA DE TRAZABILIDAD ===")
        token = "55555555-5555-4555-8555-555555555555"
        page.goto(f"{BASE_URL}/trace/{token}", wait_until="networkidle")
        page.wait_for_timeout(2500)
        capture_screen(page, "09-trazabilidad-publica.png", "Ficha pública de trazabilidad de lote /trace/[token] en escritorio")

        # 9b. Ficha Pública - Inspección de Evidencia
        print("\n=== STEP 9b: INSPECCIÓN DE EVIDENCIA ===")
        ev_btn = page.locator("[aria-label*='Ampliar evidencia']").first
        if ev_btn.count() > 0:
            print("  Opening evidence inspect modal...")
            ev_btn.click()
            page.wait_for_timeout(1500)
            capture_screen(page, "09b-inspeccion-evidencia.png", "Modal de inspección de evidencia fotográfica con metadatos técnicos")
            page.keyboard.press("Escape")
            page.wait_for_timeout(600)
        else:
            page.mouse.wheel(0, 400)
            page.wait_for_timeout(800)
            capture_screen(page, "09b-trazabilidad-publica-scroll.png", "Bitácora de labores auditadas y geolocalización de parcela")

        # ---------------------------------------------------------
        # 10. Confirmación de Cierre de Sesión
        # ---------------------------------------------------------
        print("\n=== STEP 10: CIERRE DE SESIÓN ===")
        page.goto(f"{BASE_URL}/", wait_until="networkidle")
        page.wait_for_timeout(1500)
        dismiss_onboarding(page)
        logout_btn = page.locator("text='Cerrar Sesión'").first
        if logout_btn.count() > 0:
            logout_btn.click()
            page.wait_for_timeout(1000)
            capture_screen(page, "10-confirmar-cierre-sesion.png", "Diálogo modal de confirmación de cierre de sesión seguro")

        browser.close()
        print("\nAll captures completed successfully!")

if __name__ == "__main__":
    run()
