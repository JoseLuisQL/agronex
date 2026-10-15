"""
scripts/capture_all_authentic_screenshots.py
Captura automática de pantallas reales del sistema AGRONEX en ejecución
utilizando Playwright y Google Chrome a alta resolución (DPI 300 / Retina).

Produce capturas 100% auténticas del software real para:
- Figuras 18 a 26 del documento AGRONEX
- Modos Móvil (390x844 @ 3x = 1170x2532 px) y Escritorio (1440x900 @ 2x / 1600x1000 @ 2x)
- Cero emojis, cero em-dashes, Andean Botanical Precision
"""

import os
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

CHROME_BIN = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
BASE_URL = "http://localhost:8081"
EVIDENCE_DIR = Path(r"C:\Proyectos\agronex\docs\evidence")
EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)

# Mobile viewport (390x844 @ 3x = 1170x2532 px)
MOBILE_VIEWPORT = {"width": 390, "height": 844}
MOBILE_SCALE = 3

# Desktop viewport for executive panels
DESKTOP_VIEWPORT = {"width": 1440, "height": 900}
DESKTOP_SCALE = 2

INIT_SCRIPT = """
try {
  localStorage.setItem('@agronex_onboarding_completed', 'true');
  localStorage.setItem('@agronex_onboarding_admin_completed', 'true');
  localStorage.setItem('@agronex_onboarding_productor_completed', 'true');
} catch (e) {}
"""


def run_captures():
    print("=== INICIANDO CAPTURA DE PANTALLAS REALES DE AGRONEX ===")

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME_BIN, headless=True)

        # --------------------------------------------------------------------
        # 1. LOGIN (DESKTOP & MOBILE) -> FIGURA 18
        # --------------------------------------------------------------------
        print("\n--- 1. Login Dual Multiplataforma ---")

        # Desktop Login optimizado para máxima escala y legibilidad
        d_ctx = browser.new_context(
            viewport={"width": 800, "height": 865},
            device_scale_factor=2,
        )
        d_page = d_ctx.new_page()
        d_page.add_init_script(INIT_SCRIPT)
        d_page.goto(f"{BASE_URL}/login")
        d_page.wait_for_timeout(2000)
        d_page.screenshot(path=str(EVIDENCE_DIR / "login-desktop.png"))
        print("[OK] login-desktop.png capturado")
        d_ctx.close()

        # Mobile Login
        m_ctx = browser.new_context(
            viewport=MOBILE_VIEWPORT,
            device_scale_factor=MOBILE_SCALE,
            is_mobile=True,
            has_touch=True,
        )
        m_page = m_ctx.new_page()
        m_page.add_init_script(INIT_SCRIPT)
        m_page.goto(f"{BASE_URL}/login")
        m_page.wait_for_timeout(2000)
        m_page.screenshot(path=str(EVIDENCE_DIR / "login-mobile.png"))
        print("[OK] login-mobile.png capturado")

        # --------------------------------------------------------------------
        # 2. SESIÓN PRODUCTOR (MÓVIL Y DESKTOP) -> FIGURAS 19, 20, 21
        # --------------------------------------------------------------------
        print("\n--- 2. Flujo del Productor (Campo y Cuaderno Digital) ---")
        # Iniciar sesión como Productor (20000002)
        m_page.click("text=Productor")
        m_page.wait_for_timeout(3500)
        try:
            close_tour = m_page.locator("text=Cerrar").first
            if close_tour.is_visible():
                close_tour.click()
                m_page.wait_for_timeout(1000)
        except Exception:
            pass

        # 2.1 Producer Dashboard Mobile (Figura 19-a)
        m_page.screenshot(path=str(EVIDENCE_DIR / "producer-dashboard-mobile.png"))
        print("[OK] producer-dashboard-mobile.png capturado")

        # 2.2 Producer Dashboard Desktop
        p_d_ctx = browser.new_context(viewport=DESKTOP_VIEWPORT, device_scale_factor=DESKTOP_SCALE)
        p_d_page = p_d_ctx.new_page()
        p_d_page.add_init_script(INIT_SCRIPT)
        p_d_page.goto(f"{BASE_URL}/login")
        p_d_page.wait_for_timeout(1500)
        p_d_page.click("text=Productor")
        p_d_page.wait_for_timeout(3500)
        p_d_page.screenshot(path=str(EVIDENCE_DIR / "producer-dashboard.png"))
        print("[OK] producer-dashboard.png capturado")
        p_d_ctx.close()

        # 2.3 Lot Detail & QR (Figura 19-b)
        m_page.goto(f"{BASE_URL}/lot/e0000000-0000-4000-8000-000000000001")
        m_page.wait_for_timeout(3000)
        m_page.screenshot(path=str(EVIDENCE_DIR / "lot-detail-qr.png"))
        print("[OK] lot-detail-qr.png capturado")

        # 2.4 Register Activity Form (Paso 2: Labores) (Figura 20-a)
        m_page.goto(f"{BASE_URL}/register-activity")
        m_page.wait_for_timeout(2000)
        try:
            cont_btn = m_page.locator("text=Continuar").first
            if cont_btn.is_visible():
                cont_btn.click()
                m_page.wait_for_timeout(1000)
        except Exception as e:
            print("Error al avanzar a paso 2:", e)
        m_page.screenshot(path=str(EVIDENCE_DIR / "register-activity-form.png"))
        print("[OK] register-activity-form.png capturado (Paso 2: Labores)")

        # 2.5 Photo Preview Step (Paso 3: Detalles Cosecha y Materia Seca RN-03) (Figura 20-b)
        try:
            cosecha_opt = m_page.locator("text=Cosecha").first
            if cosecha_opt.is_visible():
                cosecha_opt.click()
                m_page.wait_for_timeout(500)
            cont_btn = m_page.locator("text=Continuar").first
            if cont_btn.is_visible():
                cont_btn.click()
                m_page.wait_for_timeout(1000)
        except Exception as e:
            print("Error al avanzar a paso 3:", e)
        m_page.screenshot(path=str(EVIDENCE_DIR / "photo-preview-step.png"))
        print("[OK] photo-preview-step.png capturado (Paso 3: Detalles y Evidencia)")

        # 2.6 Offline Queue View (Figura 21-a)
        m_page.goto(f"{BASE_URL}/offline-queue")
        m_page.wait_for_timeout(2000)
        m_page.screenshot(path=str(EVIDENCE_DIR / "offline-queue-view.png"))
        print("[OK] offline-queue-view.png capturado")

        m_ctx.close()

        # --------------------------------------------------------------------
        # 3. PASAPORTE PÚBLICO Y MODAL DE INSPECCIÓN -> FIGURAS 21-b, 26
        # --------------------------------------------------------------------
        print("\n--- 3. Pasaporte Público de Trazabilidad QR e Inspección de Evidencias ---")
        trace_ctx = browser.new_context(viewport=MOBILE_VIEWPORT, device_scale_factor=MOBILE_SCALE, is_mobile=True, has_touch=True)
        trace_page = trace_ctx.new_page()
        trace_page.add_init_script(INIT_SCRIPT)
        trace_page.goto(f"{BASE_URL}/trace/55555555-5555-4555-8555-555555555555")
        trace_page.wait_for_timeout(3000)

        # 3.1 Ficha Principal con Sello de Certificación RN-03 (Figura 26-a)
        trace_page.screenshot(path=str(EVIDENCE_DIR / "public-trace-passport.png"))
        print("[OK] public-trace-passport.png capturado (Ficha Principal y Sello)")

        # 3.2 Scroll al contenedor interno de React Native Web para ver bitácora y evidencias (Figura 26-b)
        trace_page.evaluate("""() => {
            const all = Array.from(document.querySelectorAll('*'));
            for (const el of all) {
                const style = window.getComputedStyle(el);
                if (style.overflowY === 'auto' || style.overflowY === 'scroll' || style.overflow === 'auto' || style.overflow === 'scroll') {
                    if (el.scrollHeight > el.clientHeight) {
                        el.scrollTop = 950;
                    }
                }
            }
        }""")
        trace_page.wait_for_timeout(1500)
        trace_page.screenshot(path=str(EVIDENCE_DIR / "public-trace-passport-light.png"))
        print("[OK] public-trace-passport-light.png capturado (Bitácora de Labores y Mapa)")

        # 3.3 Abrir Modal de Inspección de Evidencia (Figura 21-b)
        try:
            ev_btn = trace_page.locator("[aria-label*='Ampliar evidencia']").first
            if ev_btn.is_visible():
                ev_btn.click()
                trace_page.wait_for_timeout(1500)
        except Exception as e:
            print("Modal evidencia click:", e)
        trace_page.screenshot(path=str(EVIDENCE_DIR / "evidence-inspect-modal.png"))
        print("[OK] evidence-inspect-modal.png capturado")

        trace_ctx.close()

        # --------------------------------------------------------------------
        # 4. SESIÓN ADMINISTRADOR -> FIGURAS 22, 23, 24, 25
        # --------------------------------------------------------------------
        print("\n--- 4. Flujo del Administrador (Consola Territorial, Catastro, Usuarios, Ajustes) ---")

        # 4.1 Consola Territorial en Modo Oscuro (Figura 22-a)
        dark_script = """
        try {
          localStorage.setItem('@agronex_onboarding_completed', 'true');
          localStorage.setItem('@agronex_onboarding_admin_completed', 'true');
          localStorage.setItem('@agronex/theme_mode', 'dark');
        } catch (e) {}
        """
        adm_dark_ctx = browser.new_context(viewport=MOBILE_VIEWPORT, device_scale_factor=MOBILE_SCALE, is_mobile=True, has_touch=True)
        adm_dark_page = adm_dark_ctx.new_page()
        adm_dark_page.add_init_script(dark_script)
        adm_dark_page.goto(f"{BASE_URL}/login")
        adm_dark_page.wait_for_timeout(1500)
        adm_dark_page.click("text=Administrador")
        adm_dark_page.wait_for_timeout(3500)
        try:
            close_btn = adm_dark_page.locator("text=Cerrar").first
            if close_btn.is_visible():
                close_btn.click()
                adm_dark_page.wait_for_timeout(1000)
        except Exception:
            pass
        adm_dark_page.screenshot(path=str(EVIDENCE_DIR / "dark-mode-view.png"))
        print("[OK] dark-mode-view.png capturado (Consola Territorial Modo Oscuro)")
        adm_dark_ctx.close()

        # Contexto Administrador en Modo Claro
        adm_ctx = browser.new_context(viewport=MOBILE_VIEWPORT, device_scale_factor=MOBILE_SCALE, is_mobile=True, has_touch=True)
        adm_page = adm_ctx.new_page()
        adm_page.add_init_script(INIT_SCRIPT)
        adm_page.goto(f"{BASE_URL}/login")
        adm_page.wait_for_timeout(1500)
        adm_page.click("text=Administrador")
        adm_page.wait_for_timeout(3000)

        # 4.2 Padrón de Productores Móvil (Figura 22-b)
        adm_page.goto(f"{BASE_URL}/(admin)/producers")
        adm_page.wait_for_timeout(2500)
        adm_page.screenshot(path=str(EVIDENCE_DIR / "producers-table.png"))
        print("[OK] producers-table.png capturado")

        # 4.3 Catastro de Parcelas Móvil (Figura 23-a)
        adm_page.goto(f"{BASE_URL}/(admin)/parcels")
        adm_page.wait_for_timeout(2500)
        adm_page.screenshot(path=str(EVIDENCE_DIR / "gps-accuracy-chip.png"))
        print("[OK] gps-accuracy-chip.png capturado (Catastro de Parcelas)")

        # 4.4 Modal de Registro y Delimitación de Parcela Móvil (Figura 23-b)
        try:
            adm_page.locator("text=Nueva").first.click()
            adm_page.wait_for_timeout(1500)
        except Exception as e:
            print("Error al abrir modal nueva parcela:", e)
        adm_page.screenshot(path=str(EVIDENCE_DIR / "map-picker-modal.png"))
        print("[OK] map-picker-modal.png capturado (Modal Nueva Parcela)")

        # 4.5 Configuración del Sistema Móvil (Figura 25-a)
        adm_page.goto(f"{BASE_URL}/(admin)/settings")
        adm_page.wait_for_timeout(2500)
        adm_page.screenshot(path=str(EVIDENCE_DIR / "system-settings-view.png"))
        print("[OK] system-settings-view.png capturado")

        # 4.6 Modal de Confirmación de Entorno (Figura 25-b)
        try:
            prod_btn = adm_page.locator("text=Activar Producción").first
            if prod_btn.is_visible():
                prod_btn.click()
                adm_page.wait_for_timeout(1500)
        except Exception as e:
            print("Modal click:", e)
        adm_page.screenshot(path=str(EVIDENCE_DIR / "system-settings-modal.png"))
        print("[OK] system-settings-modal.png capturado")

        adm_ctx.close()

        # 4.7 Módulo de Gestión de Usuarios y Roles RBAC (Desktop Full Width -> Figura 24)
        print("\n--- 5. Módulo de Gestión de Usuarios y Accesos RBAC (Desktop) ---")
        user_ctx = browser.new_context(viewport={"width": 1600, "height": 1000}, device_scale_factor=2)
        user_page = user_ctx.new_page()
        user_page.add_init_script(INIT_SCRIPT)
        user_page.goto(f"{BASE_URL}/login")
        user_page.wait_for_timeout(1500)
        user_page.click("text=Administrador")
        user_page.wait_for_timeout(2500)
        user_page.goto(f"{BASE_URL}/(admin)/users")
        user_page.wait_for_timeout(3000)
        user_page.screenshot(path=str(EVIDENCE_DIR / "users-management-desktop.png"))
        print("[OK] users-management-desktop.png capturado (Gestión de Usuarios RBAC)")
        user_ctx.close()

        browser.close()

    print("\n=== TODAS LAS CAPTURAS DE PANTALLA REALES COMPLETADAS CON ÉXITO ===")


if __name__ == "__main__":
    run_captures()
