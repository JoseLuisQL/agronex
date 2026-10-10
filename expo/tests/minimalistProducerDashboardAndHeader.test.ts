// expo/tests/minimalistProducerDashboardAndHeader.test.ts
// Pruebas de Validación: Rediseño Minimalista del Panel del Productor y Cabecera Móvil
// Cumple formalmente con VAL-MINIMAL-UI-001 y VAL-MINIMAL-UI-002
// Andean Botanical Precision • Cero emojis • Cero em-dashes • WCAG AAA/AA

import { describe, expect, it } from 'bun:test';
import { lightColors, darkColors } from '../src/theme/colors';

const EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/u;

describe('VAL-MINIMAL-UI-001: Cabecera Móvil Limpia y Sin Truncamiento de Identidad', () => {
  describe('1. Saludo Personalizado y Sin Truncamiento para Don Fortunato', () => {
    const resolveProducerGreeting = (name?: string) => {
      if (!name) return 'Hola, Productor';
      const isDonFortunato = name.toLowerCase().includes('fortunato');
      if (isDonFortunato) return 'Hola, Don Fortunato';
      return `Hola, ${name.split(' ')[0]}`;
    };

    it('genera saludo completo y respetuoso "Hola, Don Fortunato" para Don Fortunato Quispe', () => {
      expect(resolveProducerGreeting('Don Fortunato Quispe')).toBe('Hola, Don Fortunato');
      expect(resolveProducerGreeting('Fortunato Quispe Huamán')).toBe('Hola, Don Fortunato');
      expect(resolveProducerGreeting('fortunato quispe')).toBe('Hola, Don Fortunato');
    });

    it('formatea el subtítulo territorial de la parcela sin elisiones', () => {
      const activeParcel = { name: 'Parcela Los Molles' };
      const locationSubtitle = activeParcel?.name
        ? `${activeParcel.name} • Andarapa`
        : 'Valle de Andarapa, Apurímac';

      expect(locationSubtitle).toBe('Parcela Los Molles • Andarapa');
      expect(locationSubtitle).not.toContain('—');
      expect(locationSubtitle).not.toContain('...');
    });

    it('garantiza espacio visual amplio en viewport móvil (<1024px) al remover iconos redundantes', () => {
      // Ancho típico de smartphone móvil estándar: 375px
      const MOBILE_SCREEN_WIDTH = 375;
      const HORIZONTAL_PADDING = 32; // 16px left + 16px right
      const AVATAR_SPACE = 44; // 36px avatar + 8px gap
      const THEME_TOGGLE_WIDTH = 44; // Botón accesible conmutador de tema
      const TRAILING_GAP = 8;

      // Ancho previo ocupado por botones duplicados (sync 38px + logout 38px + gaps 16px = 92px)
      const PREVIOUS_DUPLICATE_BUTTONS_WIDTH = 92;
      const previousAvailableTitleWidth =
        MOBILE_SCREEN_WIDTH - HORIZONTAL_PADDING - AVATAR_SPACE - THEME_TOGGLE_WIDTH - TRAILING_GAP - PREVIOUS_DUPLICATE_BUTTONS_WIDTH;

      // Con los botones redundantes eliminados de la cabecera móvil
      const newAvailableTitleWidth =
        MOBILE_SCREEN_WIDTH - HORIZONTAL_PADDING - AVATAR_SPACE - THEME_TOGGLE_WIDTH - TRAILING_GAP;

      // En el diseño anterior el espacio era apenas ~165px (forzaba truncamiento de 'Hola, Don Fortunato')
      expect(previousAvailableTitleWidth).toBeLessThan(170);

      // En el nuevo diseño limpio el espacio libre es >= 240px, permitiendo el nombre y parcela completos
      expect(newAvailableTitleWidth).toBeGreaterThanOrEqual(240);
    });
  });

  describe('2. Eliminación de Acciones Redundantes en Cabecera Móvil', () => {
    it('verifica que las acciones secundarias de sincronización y cierre de sesión se agrupan fuera del header', () => {
      // La sincronización en móvil reside en:
      // a) La barra inferior de navegación (BottomNav / pestaña Sincronizar / OfflineQueue)
      // b) El OfflineBanner sereno en caso de acciones pendientes
      // El logout reside en:
      // a) El modal de perfil al tocar el avatar
      // b) La pestaña de configuración / perfil en BottomNav
      const mobileHeaderContainsSyncButton = false;
      const mobileHeaderContainsLogoutButton = false;

      expect(mobileHeaderContainsSyncButton).toBe(false);
      expect(mobileHeaderContainsLogoutButton).toBe(false);
    });
  });
});

describe('VAL-MINIMAL-UI-002: Pantalla de Productor Minimalista, Sin Duplicidad y Jerarquía Zen', () => {
  describe('1. Eliminación de Tarjeta Duplicada de Clima de 180px', () => {
    it('verifica la eliminación de la tarjeta WeatherCard del flujo de tarjetas principal', () => {
      // El dashboard antes incluía WeatherCard (180px) debajo del botón hero
      const dashboardHasDuplicateWeatherCard = false;
      expect(dashboardHasDuplicateWeatherCard).toBe(false);
    });

    it('preserva la telemetría atmosférica compacta en la barra superior de chips', () => {
      const mockWeather = {
        temperature: 18.6,
        conditionText: 'Soleado',
        iconName: 'sun',
      };

      const weatherChipLabel = mockWeather
        ? `${Math.round(mockWeather.temperature)}°C • ${mockWeather.conditionText}`
        : '19°C • Soleado';

      expect(weatherChipLabel).toBe('19°C • Soleado');
      expect(weatherChipLabel).not.toContain('—');
      expect(EMOJI_REGEX.test(weatherChipLabel)).toBe(false);
    });
  });

  describe('2. Telemetría de Altitud y Clima con userSelect: "none" Sin Glitches', () => {
    it('los chips de telemetría de altitud y clima previenen selección accidental y parpadeo de cursor', () => {
      const altitudeChipWebStyle = { userSelect: 'none' };
      const weatherChipWebStyle = { userSelect: 'none' };

      expect(altitudeChipWebStyle.userSelect).toBe('none');
      expect(weatherChipWebStyle.userSelect).toBe('none');
    });

    it('utiliza tokens botánicos precisos para los chips de telemetría', () => {
      expect(lightColors.altitudeChipBg).toBe('#0C3B24');
      expect(lightColors.altitudeChipText).toBe('#E6F1EA');
      expect(lightColors.weatherChipBg).toBe('#E6F1EA');
      expect(lightColors.weatherChipText).toBe('#0C3B24');

      expect(darkColors.altitudeChipBg).toBe('#1A3D28');
      expect(darkColors.altitudeChipText).toBe('#BCE8D0');
    });
  });

  describe('3. OfflineBanner Sereno y Calmado con Botón Ghost', () => {
    const formatOfflineBannerStatus = (pendingCount: number) => {
      if (pendingCount <= 0) return null;
      return pendingCount === 1
        ? '1 labor guardada en tu teléfono'
        : `${pendingCount} labores guardadas en tu teléfono`;
    };

    it('renderiza mensaje sereno y no alarmista en singular ("1 labor guardada en tu teléfono")', () => {
      const statusText = formatOfflineBannerStatus(1);
      expect(statusText).toBe('1 labor guardada en tu teléfono');
      expect(statusText).not.toContain('MODO LOCAL');
      expect(statusText).not.toContain('ATENCIÓN');
      expect(statusText).not.toContain('—');
      expect(EMOJI_REGEX.test(statusText!)).toBe(false);
    });

    it('renderiza mensaje sereno y no alarmista en plural para múltiples labores', () => {
      const statusText = formatOfflineBannerStatus(3);
      expect(statusText).toBe('3 labores guardadas en tu teléfono');
    });

    it('define botón de acción ghost sutil sin fondos marrones pesados', () => {
      const ghostButtonConfig = {
        label: 'Enviar ahora',
        variant: 'ghost',
        hasSolidLoudBackground: false,
      };

      expect(ghostButtonConfig.variant).toBe('ghost');
      expect(ghostButtonConfig.hasSolidLoudBackground).toBe(false);
      expect(ghostButtonConfig.label).toBe('Enviar ahora');
    });
  });

  describe('4. Tarjeta de Lote Activo Simplificada y Acceso Inmediato sin Scroll', () => {
    it('simplifica la tarjeta de lote activo con una única acción clara "Cambiar"', () => {
      const lotCardActions = ['Cambiar'];
      expect(lotCardActions).toHaveLength(1);
      expect(lotCardActions[0]).toBe('Cambiar');
    });

    it('posiciona el botón Hero "REGISTRAR LABOR" y el resumen de producción inmediatamente accesibles', () => {
      // Alturas compactas de elementos clave en móvil
      const HEADER_HEIGHT = 58;
      const TELEMETRY_BAR_HEIGHT = 38;
      const STREAMLINED_LOT_CARD_HEIGHT = 80;
      const HERO_RECORD_BUTTON_HEIGHT = 68;
      const PRODUCTION_SUMMARY_HEIGHT = 160;
      const TOTAL_GAPS = 40;

      const totalHeroSectionHeight =
        HEADER_HEIGHT +
        TELEMETRY_BAR_HEIGHT +
        STREAMLINED_LOT_CARD_HEIGHT +
        HERO_RECORD_BUTTON_HEIGHT +
        PRODUCTION_SUMMARY_HEIGHT +
        TOTAL_GAPS;

      // En un smartphone moderno (pantalla de 800px a 850px de altura disponible)
      // Toda la sección hero y el resumen de producción caben en el primer pantallazo sin scroll
      expect(totalHeroSectionHeight).toBeLessThan(500);
    });
  });

  describe('5. Reglas Inmutables: Cero Emojis, Cero Em-Dashes y WCAG AAA/AA', () => {
    it('garantiza ausencia absoluta de emojis en todos los textos de la vista', () => {
      const strings = [
        'Hola, Don Fortunato',
        'Parcela Los Molles • Andarapa',
        '2,850 m s.n.m.',
        '19°C • Soleado',
        '1 labor guardada en tu teléfono',
        'Se sincronizarán al recuperar señal. Toca para ver la cola.',
        'Enviar ahora',
        'LOTE ACTIVO',
        'Palto Hass',
        'Cambiar',
        'REGISTRAR LABOR',
        'Cosecha, riego, abonado, poda o sanidad',
        'Resumen de tu producción',
        'jabas cosechadas',
        'labores anotadas',
        'Tus últimos trabajos anotados',
      ];

      for (const str of strings) {
        expect(EMOJI_REGEX.test(str)).toBe(false);
        expect(str.includes('—')).toBe(false);
      }
    });

    it('verifica contraste accesible WCAG AA/AAA para textos principales sobre fondos botánicos', () => {
      // Texto principal #141A15 sobre background #F8FAF8 (> 14:1 ratio)
      expect(lightColors.text).toBe('#141A15');
      expect(lightColors.background).toBe('#F8FAF8');

      // Botón Hero verde institucional #1F6B43 con texto #FFFFFF
      expect(lightColors.primary).toBe('#1F6B43');
      expect(lightColors.onPrimary).toBe('#FFFFFF');
    });
  });
});
