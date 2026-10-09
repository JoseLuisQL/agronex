# scripts/generate_all_icons.py
# Generador de Iconos Agronómicos Profesionales de Alta Resolución con Fondo Transparente
# Palto Hass Andarapa - AGRONEX Enterprise Agritech OS

import os
import resvg_py

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "expo", "assets", "icons"))
os.makedirs(OUT_DIR, exist_ok=True)

ICONS_SVG = {}

# 1. FERTILIZACION - Biol orgánico, matraz y brote vegetal
ICONS_SVG["fertilizacion.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="flaskGlass" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E0F2FE" stop-opacity="0.85"/>
      <stop offset="40%" stop-color="#BAE6FD" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.7"/>
    </linearGradient>
    <linearGradient id="biolLiquid" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FBBF24"/>
      <stop offset="40%" stop-color="#D97706"/>
      <stop offset="100%" stop-color="#78350F"/>
    </linearGradient>
    <linearGradient id="sproutGrad" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#15803D"/>
      <stop offset="60%" stop-color="#22C55E"/>
      <stop offset="100%" stop-color="#86EFAC"/>
    </linearGradient>
    <linearGradient id="soilGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#78350F"/>
      <stop offset="100%" stop-color="#381D0E"/>
    </linearGradient>
    <filter id="shadow1" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#0F172A" flood-opacity="0.25"/>
    </filter>
  </defs>

  <!-- Sombra base -->
  <ellipse cx="256" cy="450" rx="160" ry="24" fill="#000000" opacity="0.18"/>

  <!-- Montículo de tierra fértil -->
  <ellipse cx="256" cy="425" rx="175" ry="32" fill="url(#soilGrad)" filter="url(#shadow1)"/>
  <circle cx="160" cy="420" r="8" fill="#52250B"/>
  <circle cx="210" cy="435" r="6" fill="#9A3412"/>
  <circle cx="310" cy="425" r="9" fill="#52250B"/>
  <circle cx="360" cy="430" r="7" fill="#9A3412"/>

  <!-- Frasco / Matraz Erlenmeyer con Biol -->
  <g filter="url(#shadow1)">
    <!-- Contenido líquido del matraz -->
    <path d="M228 200 L115 390 C105 408 118 430 138 430 L374 430 C394 430 407 408 397 390 L284 200 Z" fill="url(#biolLiquid)"/>
    <!-- Superficie del líquido con burbujas -->
    <ellipse cx="256" cy="205" rx="32" ry="8" fill="#FDE68A" opacity="0.6"/>
    <circle cx="220" cy="320" r="12" fill="#FEF08A" opacity="0.5"/>
    <circle cx="270" cy="350" r="9" fill="#FEF08A" opacity="0.6"/>
    <circle cx="290" cy="280" r="7" fill="#FEF08A" opacity="0.4"/>
    <circle cx="190" cy="370" r="6" fill="#FEF08A" opacity="0.5"/>

    <!-- Cuerpo de vidrio del matraz -->
    <path d="M220 90 L292 90 L292 180 L408 390 C420 412 404 440 380 440 L132 440 C108 440 92 412 104 390 L220 180 Z" 
          fill="url(#flaskGlass)" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/>
    <!-- Cuello y borde superior del matraz -->
    <rect x="210" y="75" width="92" height="18" rx="8" fill="#E0F2FE" stroke="#FFFFFF" stroke-width="5"/>
    <!-- Brillo y reflejo curvo del vidrio -->
    <path d="M125 395 L225 210 L225 100" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" opacity="0.65" fill="none"/>
    <path d="M145 420 C130 420 120 405 130 390" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.75" fill="none"/>
  </g>

  <!-- Brote vegetal verde emergiendo con vigor -->
  <g filter="url(#shadow1)">
    <!-- Tallo principal -->
    <path d="M256 160 Q256 90 270 50" stroke="url(#sproutGrad)" stroke-width="12" stroke-linecap="round" fill="none"/>
    <!-- Hoja izquierda grande -->
    <path d="M265 95 C220 85 190 40 215 15 C250 15 270 60 265 95 Z" fill="url(#sproutGrad)"/>
    <path d="M260 90 Q235 55 220 22" stroke="#DCFCE7" stroke-width="3" stroke-linecap="round" fill="none"/>
    <!-- Hoja derecha -->
    <path d="M268 75 C310 65 330 25 310 5 C280 10 265 45 268 75 Z" fill="url(#sproutGrad)"/>
    <path d="M270 70 Q290 45 305 12" stroke="#DCFCE7" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    <!-- Rocío de agua en la hoja -->
    <circle cx="230" cy="40" r="5" fill="#E0F2FE" opacity="0.85"/>
  </g>
</svg>'''

# 2. PODA - Tijera de podar ergonómica y rama cortada
ICONS_SVG["poda.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bladeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="35%" stop-color="#E2E8F0"/>
      <stop offset="70%" stop-color="#94A3B8"/>
      <stop offset="100%" stop-color="#475569"/>
    </linearGradient>
    <linearGradient id="handleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#7C3AED"/>
      <stop offset="50%" stop-color="#5B21B6"/>
      <stop offset="100%" stop-color="#2E1065"/>
    </linearGradient>
    <linearGradient id="gripGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#047857"/>
    </linearGradient>
    <linearGradient id="woodBranch" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#A16207"/>
      <stop offset="50%" stop-color="#78350F"/>
      <stop offset="100%" stop-color="#451A03"/>
    </linearGradient>
    <linearGradient id="leafPoda" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4ADE80"/>
      <stop offset="100%" stop-color="#15803D"/>
    </linearGradient>
    <filter id="podaShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#1E1B4B" flood-opacity="0.3"/>
    </filter>
  </defs>

  <!-- Sombra general -->
  <ellipse cx="256" cy="445" rx="170" ry="22" fill="#000000" opacity="0.2"/>

  <!-- Rama de palto siendo podada con corte limpio de 45° -->
  <g filter="url(#podaShadow)">
    <path d="M70 380 Q170 310 260 250" stroke="url(#woodBranch)" stroke-width="26" stroke-linecap="round" fill="none"/>
    <path d="M260 250 Q350 190 440 140" stroke="url(#woodBranch)" stroke-width="20" stroke-linecap="round" stroke-dasharray="10 6" opacity="0.4" fill="none"/>
    <!-- Superficie del corte sanitario -->
    <ellipse cx="260" cy="250" rx="14" ry="18" fill="#FEF08A" stroke="#CA8A04" stroke-width="3" transform="rotate(-35 260 250)"/>
    <!-- Hoja brotando de la rama -->
    <path d="M160 320 C130 270 160 220 210 230 C220 280 180 320 160 320 Z" fill="url(#leafPoda)"/>
    <path d="M165 315 Q185 275 205 235" stroke="#BBF7D0" stroke-width="3" fill="none"/>
  </g>

  <!-- Tijera de podar profesional Bypass -->
  <g filter="url(#podaShadow)">
    <!-- Hoja curva inferior (contrafilo / yunque) -->
    <path d="M220 200 C240 160 290 140 340 160 C310 200 280 230 220 230 Z" fill="url(#bladeGrad)" stroke="#475569" stroke-width="3"/>
    <!-- Hoja afilada superior de corte -->
    <path d="M200 240 C230 180 290 120 370 110 C340 180 280 250 200 270 Z" fill="url(#bladeGrad)" stroke="#FFFFFF" stroke-width="3"/>
    <path d="M240 210 Q310 160 360 120" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.8"/>

    <!-- Perno central / tuerca de ajuste dorada -->
    <circle cx="230" cy="235" r="20" fill="#F59E0B" stroke="#B45309" stroke-width="4"/>
    <circle cx="230" cy="235" r="10" fill="#D97706"/>
    <circle cx="230" cy="235" r="5" fill="#FEF3C7"/>

    <!-- Mango superior ergonómico con grip -->
    <path d="M220 250 L110 380 C95 398 100 425 120 438 C140 450 165 440 180 422 L260 270 Z" fill="url(#handleGrad)"/>
    <!-- Grip antideslizante verde esmeralda -->
    <path d="M185 300 L120 380 C110 395 115 415 130 425 C145 435 162 428 172 412 L225 320 Z" fill="url(#gripGrad)"/>

    <!-- Mango inferior -->
    <path d="M245 230 L370 360 C388 378 415 375 428 355 C440 335 432 310 415 295 L270 215 Z" fill="url(#handleGrad)"/>
    <path d="M295 255 L380 340 C395 355 415 350 425 335 C432 320 425 305 410 292 L335 235 Z" fill="url(#gripGrad)"/>

    <!-- Resorte amortiguador central -->
    <path d="M235 270 Q250 285 265 270 Q280 255 295 270" stroke="#CBD5E1" stroke-width="8" stroke-linecap="round" fill="none"/>
  </g>
</svg>'''

# 3. SANIDAD / FITOSANITARIO - Escudo protector, lupa de inspección y hoja sana
ICONS_SVG["sanidad.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#DC2626"/>
      <stop offset="45%" stop-color="#B91C1C"/>
      <stop offset="100%" stop-color="#7F1D1D"/>
    </linearGradient>
    <linearGradient id="shieldGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047"/>
      <stop offset="50%" stop-color="#EAB308"/>
      <stop offset="100%" stop-color="#A16207"/>
    </linearGradient>
    <linearGradient id="leafSanidad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#86EFAC"/>
      <stop offset="50%" stop-color="#22C55E"/>
      <stop offset="100%" stop-color="#15803D"/>
    </linearGradient>
    <linearGradient id="glassLens" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.8"/>
      <stop offset="40%" stop-color="#BAE6FD" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#0284C7" stop-opacity="0.5"/>
    </linearGradient>
    <filter id="sanidadShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#450A0A" flood-opacity="0.3"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="455" rx="160" ry="20" fill="#000000" opacity="0.2"/>

  <!-- Escudo heráldico de bioseguridad fitosanitaria -->
  <g filter="url(#sanidadShadow)">
    <!-- Borde exterior dorado -->
    <path d="M256 60 C345 60 410 90 410 170 C410 300 290 395 256 425 C222 395 102 300 102 170 C102 90 167 60 256 60 Z" 
          fill="url(#shieldGold)"/>
    <!-- Interior del escudo rojo rubí fitosanitario -->
    <path d="M256 80 C332 80 390 106 390 175 C390 288 285 372 256 400 C227 372 122 288 122 175 C122 106 180 80 256 80 Z" 
          fill="url(#shieldGrad)"/>
    <!-- Brillo superior del escudo -->
    <path d="M256 95 C315 95 365 115 370 170 C370 230 330 290 256 340 C256 250 256 120 256 95 Z" 
          fill="#FFFFFF" opacity="0.15"/>

    <!-- Hoja de palto Hass protegida en el centro -->
    <path d="M256 140 C315 170 340 250 290 310 C256 345 220 330 210 290 C195 230 220 160 256 140 Z" 
          fill="url(#leafSanidad)"/>
    <path d="M256 145 Q260 240 240 325" stroke="#DCFCE7" stroke-width="4.5" stroke-linecap="round" fill="none"/>
    <path d="M256 200 Q280 220 305 230" stroke="#DCFCE7" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M253 245 Q230 260 215 270" stroke="#DCFCE7" stroke-width="3" stroke-linecap="round" fill="none"/>
  </g>

  <!-- Lupa de inspección fitosanitaria superpuesta -->
  <g filter="url(#sanidadShadow)">
    <!-- Mango de la lupa -->
    <path d="M335 335 L420 420 C432 432 432 452 420 464 C408 476 388 476 376 464 L291 379 Z" 
          fill="#334155" stroke="#1E293B" stroke-width="3"/>
    <path d="M360 360 L415 415" stroke="#64748B" stroke-width="8" stroke-linecap="round"/>

    <!-- Aro metálico dorado de la lupa -->
    <circle cx="280" cy="280" r="85" fill="none" stroke="url(#shieldGold)" stroke-width="18"/>
    <circle cx="280" cy="280" r="76" fill="url(#glassLens)"/>
    <!-- Reflejos curvados de la lente de vidrio -->
    <path d="M230 230 C260 210 310 210 335 240" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" fill="none" opacity="0.75"/>
    <path d="M235 320 C220 300 220 270 230 250" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.6"/>

    <!-- Tilde de aprobación fitosanitaria dentro de la lupa -->
    <path d="M245 285 L272 312 L325 255" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </g>
</svg>'''

# 4. POSTCOSECHA - Caja de empaque exportable con paltas calibradas y control de frío
ICONS_SVG["postcosecha.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="boxGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#D97706"/>
      <stop offset="50%" stop-color="#B45309"/>
      <stop offset="100%" stop-color="#78350F"/>
    </linearGradient>
    <linearGradient id="boxInner" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#451A03"/>
      <stop offset="100%" stop-color="#1C0A00"/>
    </linearGradient>
    <linearGradient id="hassSkinDark" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1E3A2F"/>
      <stop offset="50%" stop-color="#0F241C"/>
      <stop offset="100%" stop-color="#05100B"/>
    </linearGradient>
    <linearGradient id="coldBadge" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="100%" stop-color="#0284C7"/>
    </linearGradient>
    <filter id="postShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#000000" flood-opacity="0.28"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="450" rx="175" ry="24" fill="#000000" opacity="0.22"/>

  <!-- Caja de cartón corrugado exportable -->
  <g filter="url(#postShadow)">
    <!-- Interior oscuro de la caja -->
    <path d="M80 200 L256 250 L432 200 L256 160 Z" fill="url(#boxInner)"/>

    <!-- Paltas Hass ordenadas y calibradas dentro de la caja -->
    <ellipse cx="180" cy="205" rx="38" ry="32" fill="url(#hassSkinDark)"/>
    <ellipse cx="256" cy="215" rx="42" ry="34" fill="url(#hassSkinDark)"/>
    <ellipse cx="332" cy="205" rx="38" ry="32" fill="url(#hassSkinDark)"/>
    <!-- Brillos perlados de la piel rugosa -->
    <circle cx="170" cy="195" r="4" fill="#86EFAC" opacity="0.5"/>
    <circle cx="246" cy="205" r="5" fill="#86EFAC" opacity="0.6"/>
    <circle cx="325" cy="195" r="4" fill="#86EFAC" opacity="0.5"/>

    <!-- Cara frontal izquierda de la caja -->
    <path d="M80 200 L256 250 L256 410 L80 350 Z" fill="url(#boxGrad)"/>
    <!-- Cara frontal derecha de la caja -->
    <path d="M256 250 L432 200 L432 350 L256 410 Z" fill="#92400E"/>

    <!-- Ranura de ventilación izquierda -->
    <rect x="130" y="270" width="70" height="20" rx="10" fill="#451A03" transform="skewY(16)"/>
    <!-- Ranura de ventilación derecha -->
    <rect x="310" y="315" width="70" height="20" rx="10" fill="#451A03" transform="skewY(-16)"/>

    <!-- Cinta institucional de calidad en la caja -->
    <path d="M80 310 L256 360 L432 310 L432 335 L256 385 L80 335 Z" fill="#FBBF24" opacity="0.9"/>
  </g>

  <!-- Sello de cadena de frío / Calibre exportable -->
  <g filter="url(#postShadow)">
    <circle cx="380" cy="140" r="55" fill="url(#coldBadge)" stroke="#FFFFFF" stroke-width="6"/>
    <!-- Copo de nieve / icono de frío estilizado -->
    <path d="M380 105 L380 175 M345 140 L415 140 M355 115 L405 165 M355 165 L405 115" 
          stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
    <circle cx="380" cy="140" r="10" fill="#E0F2FE"/>
    <!-- Indicador de 5°C óptimo de frío -->
    <text x="380" y="210" font-family="sans-serif" font-weight="900" font-size="16" fill="#0284C7" text-anchor="middle">5°C EXPORT</text>
  </g>
</svg>'''

# 5. INSUMOS - Mochila pulverizadora agrícola de precisión
ICONS_SVG["insumos.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="tankGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#059669"/>
      <stop offset="50%" stop-color="#047857"/>
      <stop offset="100%" stop-color="#064E3B"/>
    </linearGradient>
    <linearGradient id="wandSteel" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="50%" stop-color="#94A3B8"/>
      <stop offset="100%" stop-color="#475569"/>
    </linearGradient>
    <linearGradient id="nozzleBrass" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047"/>
      <stop offset="100%" stop-color="#B45309"/>
    </linearGradient>
    <filter id="insumoShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#022C22" flood-opacity="0.3"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="455" rx="160" ry="20" fill="#000000" opacity="0.2"/>

  <!-- Tanque de la mochila pulverizadora -->
  <g filter="url(#insumoShadow)">
    <!-- Base y chasis plástico -->
    <rect x="140" y="380" width="180" height="40" rx="14" fill="#0F172A"/>

    <!-- Cuerpo principal del tanque ergonómico -->
    <rect x="150" y="140" width="160" height="250" rx="35" fill="url(#tankGrad)" stroke="#10B981" stroke-width="4"/>
    <!-- Escala medidora graduada en litros -->
    <rect x="280" y="180" width="12" height="170" rx="6" fill="#A7F3D0" opacity="0.4"/>
    <line x1="280" y1="200" x2="292" y2="200" stroke="#FFFFFF" stroke-width="3"/>
    <line x1="280" y1="235" x2="292" y2="235" stroke="#FFFFFF" stroke-width="3"/>
    <line x1="280" y1="270" x2="292" y2="270" stroke="#FFFFFF" stroke-width="3"/>
    <line x1="280" y1="305" x2="292" y2="305" stroke="#FFFFFF" stroke-width="3"/>
    <line x1="280" y1="340" x2="292" y2="340" stroke="#FFFFFF" stroke-width="3"/>

    <!-- Tapa superior del tanque con rosca amarilla -->
    <rect x="195" y="110" width="70" height="35" rx="10" fill="#F59E0B" stroke="#B45309" stroke-width="3"/>
    <!-- Manija de bombeo lateral manual -->
    <path d="M150 240 L90 240 L90 350 L75 350" stroke="#334155" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <circle cx="75" cy="350" r="14" fill="#EF4444"/>

    <!-- Manguera flexible reforzada -->
    <path d="M280 400 Q360 430 380 340 Q400 250 370 200" stroke="#1E293B" stroke-width="16" stroke-linecap="round" fill="none"/>

    <!-- Lanza metálica de aspersión con gatillo -->
    <path d="M370 220 L370 70" stroke="url(#wandSteel)" stroke-width="10" stroke-linecap="round"/>
    <!-- Empuñadura con gatillo ergonómico -->
    <rect x="360" y="180" width="20" height="40" rx="6" fill="#DC2626"/>

    <!-- Boquilla pulverizadora cónica en bronce -->
    <path d="M362 70 L378 70 L385 50 L355 50 Z" fill="url(#nozzleBrass)" stroke="#78350F" stroke-width="2"/>

    <!-- Micro-aspersión de gotas en forma de cono -->
    <path d="M370 50 L310 10 M370 50 L370 0 M370 50 L430 10" stroke="#38BDF8" stroke-width="4" stroke-linecap="round" stroke-dasharray="4 8" opacity="0.85"/>
    <circle cx="340" cy="20" r="5" fill="#60A5FA"/>
    <circle cx="370" cy="10" r="6" fill="#38BDF8"/>
    <circle cx="400" cy="25" r="5" fill="#60A5FA"/>
    <circle cx="355" cy="35" r="4" fill="#93C5FD"/>
    <circle cx="385" cy="30" r="4" fill="#93C5FD"/>
  </g>
</svg>'''

# 6. ARBOL_PALTO - Árbol de palto Hass productivo y frondoso
ICONS_SVG["arbol_palto.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="canopy1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4ADE80"/>
      <stop offset="50%" stop-color="#16A34A"/>
      <stop offset="100%" stop-color="#14532D"/>
    </linearGradient>
    <linearGradient id="canopy2" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#22C55E"/>
      <stop offset="100%" stop-color="#052E16"/>
    </linearGradient>
    <linearGradient id="trunkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#78350F"/>
      <stop offset="40%" stop-color="#9A3412"/>
      <stop offset="100%" stop-color="#451A03"/>
    </linearGradient>
    <linearGradient id="miniAvocado" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#166534"/>
      <stop offset="100%" stop-color="#022C22"/>
    </linearGradient>
    <filter id="treeShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#064E3B" flood-opacity="0.3"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="460" rx="170" ry="24" fill="#000000" opacity="0.22"/>

  <!-- Tronco robusto y ramas principales -->
  <g filter="url(#treeShadow)">
    <!-- Raíces ancladas al suelo andino -->
    <path d="M210 440 L230 380 L282 380 L302 440 Z" fill="url(#trunkGrad)"/>
    <path d="M190 450 Q230 425 240 380" stroke="#78350F" stroke-width="16" stroke-linecap="round" fill="none"/>
    <path d="M322 450 Q282 425 272 380" stroke="#451A03" stroke-width="16" stroke-linecap="round" fill="none"/>

    <!-- Tronco que se bifurca -->
    <path d="M236 380 Q230 290 200 240" stroke="url(#trunkGrad)" stroke-width="36" stroke-linecap="round" fill="none"/>
    <path d="M276 380 Q280 290 310 240" stroke="url(#trunkGrad)" stroke-width="34" stroke-linecap="round" fill="none"/>
  </g>

  <!-- Copa frondosa estratificada del palto Hass -->
  <g filter="url(#treeShadow)">
    <!-- Capa posterior de follaje oscuro -->
    <circle cx="180" cy="220" r="85" fill="url(#canopy2)"/>
    <circle cx="332" cy="220" r="85" fill="url(#canopy2)"/>
    <circle cx="256" cy="160" r="100" fill="url(#canopy2)"/>

    <!-- Capa frontal de follaje vibrante -->
    <circle cx="160" cy="200" r="75" fill="url(#canopy1)"/>
    <circle cx="352" cy="200" r="75" fill="url(#canopy1)"/>
    <circle cx="256" cy="140" r="90" fill="url(#canopy1)"/>
    <circle cx="210" cy="220" r="70" fill="url(#canopy1)"/>
    <circle cx="302" cy="220" r="70" fill="url(#canopy1)"/>

    <!-- Paltas Hass madurando colgando de las ramas -->
    <!-- Palta 1 -->
    <ellipse cx="165" cy="235" rx="16" ry="22" fill="url(#miniAvocado)" stroke="#86EFAC" stroke-width="1.5"/>
    <path d="M165 213 L165 205" stroke="#78350F" stroke-width="3" stroke-linecap="round"/>
    <!-- Palta 2 -->
    <ellipse cx="230" cy="265" rx="18" ry="25" fill="url(#miniAvocado)" stroke="#86EFAC" stroke-width="1.5"/>
    <path d="M230 240 L230 230" stroke="#78350F" stroke-width="3" stroke-linecap="round"/>
    <!-- Palta 3 -->
    <ellipse cx="320" cy="245" rx="18" ry="24" fill="url(#miniAvocado)" stroke="#86EFAC" stroke-width="1.5"/>
    <path d="M320 221 L320 212" stroke="#78350F" stroke-width="3" stroke-linecap="round"/>
    <!-- Palta 4 -->
    <ellipse cx="270" cy="180" rx="15" ry="20" fill="url(#miniAvocado)" stroke="#86EFAC" stroke-width="1.5"/>
    <path d="M270 160 L270 152" stroke="#78350F" stroke-width="3" stroke-linecap="round"/>
  </g>
</svg>'''

# 7. PALTA_FRUTO - Palta Hass entera y mitad abierta mostrando pulpa cremosa y semilla
ICONS_SVG["palta_fruto.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="hassSkin" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2D4A3E"/>
      <stop offset="50%" stop-color="#193327"/>
      <stop offset="100%" stop-color="#08140E"/>
    </linearGradient>
    <linearGradient id="fleshOuter" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#65A30D"/>
      <stop offset="100%" stop-color="#4D7C0F"/>
    </linearGradient>
    <linearGradient id="fleshCream" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FEF08A"/>
      <stop offset="50%" stop-color="#D9F99D"/>
      <stop offset="100%" stop-color="#A3E635"/>
    </linearGradient>
    <linearGradient id="seedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#9A3412"/>
      <stop offset="50%" stop-color="#7C2D12"/>
      <stop offset="100%" stop-color="#431407"/>
    </linearGradient>
    <filter id="avocadoShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#052E16" flood-opacity="0.32"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="455" rx="175" ry="24" fill="#000000" opacity="0.25"/>

  <!-- Palta Hass entera en el fondo -->
  <g filter="url(#avocadoShadow)">
    <path d="M185 100 C240 100 270 170 270 260 C270 360 210 420 150 420 C90 420 45 360 45 260 C45 170 130 100 185 100 Z" 
          fill="url(#hassSkin)" transform="rotate(-15 150 260)"/>
    <!-- Pedúnculo de la palta entera -->
    <path d="M205 105 Q220 85 235 90" stroke="#78350F" stroke-width="12" stroke-linecap="round" fill="none"/>
  </g>

  <!-- Mitad de palta Hass abierta en primer plano -->
  <g filter="url(#avocadoShadow)">
    <!-- Cáscara rugosa exterior -->
    <path d="M330 80 C390 80 440 150 440 250 C440 370 380 435 315 435 C250 435 195 370 195 250 C195 150 270 80 330 80 Z" 
          fill="url(#hassSkin)" stroke="#05100B" stroke-width="4"/>

    <!-- Capa verde oscura cerca de la piel -->
    <path d="M330 92 C382 92 426 156 426 250 C426 360 372 422 315 422 C258 422 208 360 208 250 C208 156 278 92 330 92 Z" 
          fill="url(#fleshOuter)"/>

    <!-- Pulpa cremosa dorada / verde lima -->
    <path d="M330 106 C374 106 412 162 412 250 C412 350 364 408 315 408 C266 408 222 350 222 250 C222 162 286 106 330 106 Z" 
          fill="url(#fleshCream)"/>

    <!-- Semilla (hueso / cuesco) brillante en 3D -->
    <circle cx="315" cy="295" r="62" fill="url(#seedGrad)" stroke="#431407" stroke-width="3"/>
    <!-- Brillo especular esférico en la semilla -->
    <ellipse cx="295" cy="270" rx="20" ry="14" fill="#FFFFFF" opacity="0.45" transform="rotate(-30 295 270)"/>
    <circle cx="320" cy="260" r="5" fill="#FFFFFF" opacity="0.6"/>
  </g>
</svg>'''

# 8. PARCELA - Catastro y terrazas agrícolas andinas con curvas de nivel
ICONS_SVG["parcela.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="terrace1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4ADE80"/>
      <stop offset="100%" stop-color="#16A34A"/>
    </linearGradient>
    <linearGradient id="terrace2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#22C55E"/>
      <stop offset="100%" stop-color="#15803D"/>
    </linearGradient>
    <linearGradient id="terrace3" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#16A34A"/>
      <stop offset="100%" stop-color="#14532D"/>
    </linearGradient>
    <linearGradient id="stoneWall" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#94A3B8"/>
      <stop offset="100%" stop-color="#475569"/>
    </linearGradient>
    <linearGradient id="pinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#EF4444"/>
      <stop offset="100%" stop-color="#991B1B"/>
    </linearGradient>
    <filter id="parcelaShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#0F172A" flood-opacity="0.3"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="455" rx="180" ry="26" fill="#000000" opacity="0.22"/>

  <!-- Andenes / Terrazas agrícolas en perspectiva isométrica -->
  <g filter="url(#parcelaShadow)">
    <!-- Terraza inferior 1 -->
    <path d="M50 340 L256 420 L462 340 L462 380 L256 460 L50 380 Z" fill="url(#stoneWall)"/>
    <path d="M50 340 L256 420 L462 340 L390 280 L256 330 L120 280 Z" fill="url(#terrace1)"/>

    <!-- Terraza media 2 -->
    <path d="M100 260 L256 320 L412 260 L412 290 L256 350 L100 290 Z" fill="url(#stoneWall)"/>
    <path d="M100 260 L256 320 L412 260 L350 210 L256 250 L160 210 Z" fill="url(#terrace2)"/>

    <!-- Terraza superior 3 -->
    <path d="M150 190 L256 230 L362 190 L362 220 L256 260 L150 220 Z" fill="url(#stoneWall)"/>
    <path d="M150 190 L256 230 L362 190 L310 150 L256 170 L200 150 Z" fill="url(#terrace3)"/>

    <!-- Pequeños paltos plantados en las terrazas -->
    <circle cx="160" cy="330" r="14" fill="#14532D"/>
    <circle cx="220" cy="355" r="15" fill="#14532D"/>
    <circle cx="280" cy="355" r="15" fill="#14532D"/>
    <circle cx="350" cy="330" r="14" fill="#14532D"/>

    <circle cx="200" cy="255" r="12" fill="#14532D"/>
    <circle cx="256" cy="275" r="13" fill="#14532D"/>
    <circle cx="310" cy="255" r="12" fill="#14532D"/>
  </g>

  <!-- Pin georreferencial GPS en la cima de la parcela -->
  <g filter="url(#parcelaShadow)">
    <path d="M256 40 C285 40 308 63 308 92 C308 135 256 185 256 185 C256 185 204 135 204 92 C204 63 227 40 256 40 Z" 
          fill="url(#pinGrad)" stroke="#FFFFFF" stroke-width="4"/>
    <circle cx="256" cy="92" r="18" fill="#FFFFFF"/>
    <circle cx="256" cy="92" r="10" fill="#DC2626"/>
  </g>
</svg>'''

# 9. LOTE_QR - Pasaporte de trazabilidad digital con código QR y hoja
ICONS_SVG["lote_qr.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#F1F5F9"/>
    </linearGradient>
    <linearGradient id="badgeGreen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#22C55E"/>
      <stop offset="100%" stop-color="#15803D"/>
    </linearGradient>
    <filter id="qrShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#0F172A" flood-opacity="0.25"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="455" rx="165" ry="22" fill="#000000" opacity="0.2"/>

  <!-- Tarjeta Pasaporte Digital QR -->
  <g filter="url(#qrShadow)">
    <!-- Cuerpo de la tarjeta blanca premium -->
    <rect x="86" y="60" width="340" height="370" rx="36" fill="url(#cardGrad)" stroke="#E2E8F0" stroke-width="4"/>

    <!-- Cabecera de la tarjeta con franja verde esmeralda -->
    <path d="M86 96 C86 76 102 60 122 60 L390 60 C410 60 426 76 426 96 L426 130 L86 130 Z" fill="url(#badgeGreen)"/>
    <text x="256" y="103" font-family="monospace" font-weight="900" font-size="20" fill="#FFFFFF" text-anchor="middle" letter-spacing="4">TRAZABILIDAD QR</text>

    <!-- Marco de escaneo QR con esquinas de mira -->
    <rect x="136" y="155" width="240" height="240" rx="20" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>

    <!-- Esquinas del visor de escaneo en verde -->
    <path d="M126 185 L126 145 L166 145" stroke="#16A34A" stroke-width="8" stroke-linecap="round" fill="none"/>
    <path d="M386 185 L386 145 L346 145" stroke="#16A34A" stroke-width="8" stroke-linecap="round" fill="none"/>
    <path d="M126 365 L126 405 L166 405" stroke="#16A34A" stroke-width="8" stroke-linecap="round" fill="none"/>
    <path d="M386 365 L386 405 L346 405" stroke="#16A34A" stroke-width="8" stroke-linecap="round" fill="none"/>

    <!-- Patrones de código QR (Esquinas y centro) -->
    <!-- Cuadrante superior izquierdo -->
    <rect x="160" y="180" width="60" height="60" rx="8" fill="#0F172A"/>
    <rect x="175" y="195" width="30" height="30" rx="4" fill="#FFFFFF"/>
    <rect x="183" y="203" width="14" height="14" rx="2" fill="#0F172A"/>

    <!-- Cuadrante superior derecho -->
    <rect x="292" y="180" width="60" height="60" rx="8" fill="#0F172A"/>
    <rect x="307" y="195" width="30" height="30" rx="4" fill="#FFFFFF"/>
    <rect x="315" y="203" width="14" height="14" rx="2" fill="#0F172A"/>

    <!-- Cuadrante inferior izquierdo -->
    <rect x="160" y="312" width="60" height="60" rx="8" fill="#0F172A"/>
    <rect x="175" y="327" width="30" height="30" rx="4" fill="#FFFFFF"/>
    <rect x="183" y="335" width="14" height="14" rx="2" fill="#0F172A"/>

    <!-- Puntos de datos del código QR -->
    <rect x="235" y="180" width="16" height="16" rx="3" fill="#0F172A"/>
    <rect x="260" y="180" width="16" height="36" rx="3" fill="#0F172A"/>
    <rect x="235" y="210" width="16" height="16" rx="3" fill="#0F172A"/>

    <rect x="160" y="255" width="36" height="16" rx="3" fill="#0F172A"/>
    <rect x="316" y="255" width="36" height="16" rx="3" fill="#0F172A"/>

    <rect x="235" y="312" width="36" height="16" rx="3" fill="#0F172A"/>
    <rect x="292" y="312" width="16" height="36" rx="3" fill="#0F172A"/>
    <rect x="235" y="345" width="16" height="27" rx="3" fill="#0F172A"/>
    <rect x="325" y="345" width="27" height="27" rx="3" fill="#0F172A"/>

    <!-- Emblema de la palta Hass en el centro del QR -->
    <circle cx="256" cy="265" r="28" fill="#FFFFFF" stroke="#16A34A" stroke-width="4"/>
    <path d="M256 245 C270 245 278 260 278 275 C278 290 268 298 256 298 C244 298 234 290 234 275 C234 260 242 245 256 245 Z" fill="#15803D"/>
    <circle cx="256" cy="278" r="9" fill="#F59E0B"/>
  </g>
</svg>'''

# 10. PRODUCTOR - Distintivo oficial del agricultor andino y sombrero tradicional
ICONS_SVG["productor.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="prodGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FBBF24"/>
      <stop offset="50%" stop-color="#D97706"/>
      <stop offset="100%" stop-color="#78350F"/>
    </linearGradient>
    <linearGradient id="prodGreen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#16A34A"/>
      <stop offset="100%" stop-color="#064E3B"/>
    </linearGradient>
    <linearGradient id="hatGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE68A"/>
      <stop offset="50%" stop-color="#D97706"/>
      <stop offset="100%" stop-color="#92400E"/>
    </linearGradient>
    <filter id="prodShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#000000" flood-opacity="0.25"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="455" rx="165" ry="22" fill="#000000" opacity="0.2"/>

  <!-- Medalla circular del padrón oficial -->
  <g filter="url(#prodShadow)">
    <!-- Borde exterior dorado -->
    <circle cx="256" cy="256" r="190" fill="url(#prodGold)"/>
    <!-- Anillo interior con muescas de certificación -->
    <circle cx="256" cy="256" r="172" fill="url(#prodGreen)"/>
    <circle cx="256" cy="256" r="160" fill="none" stroke="#FDE68A" stroke-width="3" stroke-dasharray="12 6"/>

    <!-- Sombrero tradicional campesino andino -->
    <!-- Copa del sombrero -->
    <path d="M190 210 C190 140 322 140 322 210 Z" fill="url(#hatGrad)" stroke="#78350F" stroke-width="4"/>
    <!-- Cinta decorativa del sombrero -->
    <path d="M190 200 L322 200 L322 210 L190 210 Z" fill="#DC2626"/>
    <!-- Ala ancha del sombrero -->
    <ellipse cx="256" cy="215" rx="120" ry="24" fill="url(#hatGrad)" stroke="#78350F" stroke-width="4"/>

    <!-- Rostro y silueta amigable del agricultor -->
    <circle cx="256" cy="250" r="42" fill="#FCD34D"/>
    <!-- Poncho andino tradicional con diseño geométrico -->
    <path d="M156 380 C156 310 210 290 256 290 C302 290 356 310 356 380 Z" fill="#991B1B"/>
    <!-- Guarda geométrica del poncho -->
    <path d="M220 292 L256 340 L292 292" stroke="#FDE047" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>

    <!-- Ramas de laurel agrícolas en la base de la medalla -->
    <path d="M136 340 Q160 410 256 420 Q352 410 376 340" stroke="#FDE047" stroke-width="8" stroke-linecap="round" fill="none"/>
  </g>
</svg>'''

# 11. INVESTIGACION - Matriz científica SPSS, probeta agronómica y gráficos
ICONS_SVG["investigacion.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="boardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#475569"/>
      <stop offset="100%" stop-color="#1E293B"/>
    </linearGradient>
    <linearGradient id="paperGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#F8FAFC"/>
    </linearGradient>
    <linearGradient id="chartBar1" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#93C5FD"/>
      <stop offset="100%" stop-color="#2563EB"/>
    </linearGradient>
    <linearGradient id="chartBar2" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#86EFAC"/>
      <stop offset="100%" stop-color="#16A34A"/>
    </linearGradient>
    <filter id="sciShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#0F172A" flood-opacity="0.3"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="455" rx="165" ry="22" fill="#000000" opacity="0.2"/>

  <!-- Tabla portapapeles científica -->
  <g filter="url(#sciShadow)">
    <!-- Tablero de madera/acrílico -->
    <rect x="100" y="70" width="312" height="375" rx="24" fill="url(#boardGrad)"/>
    <!-- Gancho metálico superior -->
    <rect x="206" y="50" width="100" height="35" rx="8" fill="#CBD5E1" stroke="#475569" stroke-width="4"/>
    <circle cx="256" cy="67" r="8" fill="#1E293B"/>

    <!-- Hoja de reporte estadístico SPSS / Tesis -->
    <rect x="120" y="105" width="272" height="320" rx="12" fill="url(#paperGrad)"/>

    <!-- Cabecera del reporte con líneas -->
    <rect x="145" y="130" width="130" height="14" rx="4" fill="#0F172A"/>
    <rect x="145" y="155" width="220" height="8" rx="4" fill="#94A3B8"/>
    <rect x="145" y="170" width="180" height="8" rx="4" fill="#CBD5E1"/>

    <!-- Gráfico estadístico comparativo Pretest vs Postest -->
    <!-- Ejes coordenados -->
    <line x1="150" y1="310" x2="350" y2="310" stroke="#64748B" stroke-width="3"/>
    <line x1="150" y1="210" x2="150" y2="310" stroke="#64748B" stroke-width="3"/>

    <!-- Barras del gráfico -->
    <!-- Par 1 -->
    <rect x="175" y="260" width="28" height="50" rx="4" fill="url(#chartBar1)"/>
    <rect x="207" y="220" width="28" height="90" rx="4" fill="url(#chartBar2)"/>

    <!-- Par 2 -->
    <rect x="255" y="270" width="28" height="40" rx="4" fill="url(#chartBar1)"/>
    <rect x="287" y="215" width="28" height="95" rx="4" fill="url(#chartBar2)"/>

    <!-- Curva de campana de Gauss superpuesta (t de Student) -->
    <path d="M150 300 Q245 195 340 300" stroke="#E11D48" stroke-width="4" stroke-linecap="round" fill="none"/>
    <circle cx="245" cy="245" r="5" fill="#E11D48"/>

    <!-- Leyenda inferior -->
    <rect x="155" y="340" width="14" height="14" rx="3" fill="#2563EB"/>
    <text x="178" y="352" font-family="sans-serif" font-weight="700" font-size="12" fill="#334155">PRETEST</text>
    <rect x="260" y="340" width="14" height="14" rx="3" fill="#16A34A"/>
    <text x="283" y="352" font-family="sans-serif" font-weight="700" font-size="12" fill="#334155">POSTEST</text>

    <!-- Indicador de significancia estadística p < 0.05 -->
    <rect x="145" y="380" width="220" height="26" rx="6" fill="#DCFCE7" stroke="#16A34A" stroke-width="2"/>
    <text x="255" y="398" font-family="monospace" font-weight="900" font-size="12" fill="#15803D" text-anchor="middle">p &lt; 0.05 SIGNIFICATIVO</text>
  </g>
</svg>'''

# 12. OFFLINE_SYNC - Bóveda de almacenamiento local y sincronización garantizada
ICONS_SVG["offline_sync.png"] = '''<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="vaultSteel" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="50%" stop-color="#0284C7"/>
      <stop offset="100%" stop-color="#0369A1"/>
    </linearGradient>
    <linearGradient id="syncArrows" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4ADE80"/>
      <stop offset="100%" stop-color="#16A34A"/>
    </linearGradient>
    <filter id="syncShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" flood-color="#0369A1" flood-opacity="0.3"/>
    </filter>
  </defs>

  <ellipse cx="256" cy="455" rx="165" ry="22" fill="#000000" opacity="0.2"/>

  <!-- Escudo / Bóveda de persistencia Offline-First -->
  <g filter="url(#syncShadow)">
    <path d="M256 50 C360 50 420 85 420 180 C420 310 300 405 256 430 C212 405 92 310 92 180 C92 85 152 50 256 50 Z" 
          fill="url(#vaultSteel)" stroke="#BAE6FD" stroke-width="6"/>

    <!-- Pila de discos de base de datos relacional (PostgreSQL / AsyncStorage) -->
    <!-- Disco 3 inferior -->
    <ellipse cx="256" cy="305" rx="75" ry="24" fill="#0F172A"/>
    <path d="M181 305 L181 330 C181 343 215 354 256 354 C297 354 331 343 331 330 L331 305 Z" fill="#1E293B"/>
    <ellipse cx="256" cy="330" rx="75" ry="24" fill="#334155"/>

    <!-- Disco 2 medio -->
    <path d="M181 265 L181 290 C181 303 215 314 256 314 C297 314 331 303 331 290 L331 265 Z" fill="#1E293B"/>
    <ellipse cx="256" cy="265" rx="75" ry="24" fill="#334155"/>

    <!-- Disco 1 superior -->
    <path d="M181 225 L181 250 C181 263 215 274 256 274 C297 274 331 263 331 250 L331 225 Z" fill="#1E293B"/>
    <ellipse cx="256" cy="225" rx="75" ry="24" fill="#475569"/>

    <!-- Diodo de estado verde (0 ms latencia visual) -->
    <circle cx="210" cy="240" r="5" fill="#22C55E"/>
    <circle cx="230" cy="240" r="5" fill="#38BDF8"/>
  </g>

  <!-- Flechas circulares de sincronización continua bidireccional -->
  <g filter="url(#syncShadow)">
    <!-- Flecha superior horaria -->
    <path d="M180 145 C200 120 230 110 265 110 C310 110 345 130 360 160" 
          stroke="url(#syncArrows)" stroke-width="18" stroke-linecap="round" fill="none"/>
    <polygon points="360,135 385,175 340,175" fill="#22C55E"/>

    <!-- Flecha inferior horaria -->
    <path d="M332 380 C312 405 282 415 247 415 C202 415 167 395 152 365" 
          stroke="url(#syncArrows)" stroke-width="18" stroke-linecap="round" fill="none"/>
    <polygon points="152,390 127,350 172,350" fill="#22C55E"/>
  </g>
</svg>'''

def main():
    print(f"Generando {len(ICONS_SVG)} iconos en formato PNG con fondo transparente...")
    for filename, svg_content in ICONS_SVG.items():
        out_path = os.path.join(OUT_DIR, filename)
        png_bytes = resvg_py.svg_to_bytes(svg_content)
        with open(out_path, "wb") as f:
            f.write(png_bytes)
        print(f"[OK] Icono renderizado exitosamente: {filename} ({len(png_bytes)} bytes)")

if __name__ == "__main__":
    main()
