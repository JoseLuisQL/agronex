// expo/tests/calendarDatePicker.test.ts
// Pruebas Unitarias del Selector de Fechas mediante Calendario Interactivo (Issue #15)

import { describe, expect, it } from 'bun:test';
import {
  buildCalendarCells,
  compareDateKeys,
  formatDateKey,
  formatDateKeySpanish,
  isValidDateKey,
  parseDateKey,
  shiftMonth,
  MONTH_NAMES,
  WEEKDAY_LABELS,
} from '../src/utils/calendar';

describe('Selector de Fechas mediante Calendario Interactivo (Issue #15)', () => {
  describe('Validación estricta de llaves YYYY-MM-DD', () => {
    it('acepta fechas reales y rechaza fechas imposibles', () => {
      expect(isValidDateKey('2026-12-09')).toBe(true);
      expect(isValidDateKey('2024-02-29')).toBe(true);
      expect(isValidDateKey('2026-02-29')).toBe(false);
      expect(isValidDateKey('2026-13-01')).toBe(false);
      expect(isValidDateKey('09/12/2026')).toBe(false);
      expect(isValidDateKey(undefined)).toBe(false);
    });

    it('convierte entre Date y llave interna sin perder día, mes ni año', () => {
      const key = '2026-04-17';
      const parsed = parseDateKey(key);
      expect(parsed.getFullYear()).toBe(2026);
      expect(parsed.getMonth()).toBe(3);
      expect(parsed.getDate()).toBe(17);
      expect(formatDateKey(parsed)).toBe(key);
    });
  });

  describe('Presentación localizada en español', () => {
    it('muestra la fecha seleccionada como día, mes y año legible', () => {
      expect(formatDateKeySpanish('2026-01-05')).toBe('5 de enero de 2026');
      expect(formatDateKeySpanish('2026-12-24')).toBe('24 de diciembre de 2026');
      expect(formatDateKeySpanish('fecha-invalida')).toBe('');
    });

    it('usa los doce meses en español y semana iniciada en lunes', () => {
      expect(MONTH_NAMES.length).toBe(12);
      expect(MONTH_NAMES[0]).toBe('enero');
      expect(MONTH_NAMES[11]).toBe('diciembre');
      expect(WEEKDAY_LABELS).toEqual(['L', 'M', 'M', 'J', 'V', 'S', 'D']);
    });
  });

  describe('Construcción de la grilla mensual', () => {
    it('genera siempre una matriz estable de 42 celdas para navegación fluida', () => {
      const cells = buildCalendarCells(new Date(2026, 4, 1), undefined, undefined, undefined, '2026-05-10');
      expect(cells.length).toBe(42);
      expect(cells.filter((cell) => cell.inVisibleMonth).length).toBe(31);
    });

    it('marca correctamente selección y día actual', () => {
      const cells = buildCalendarCells(
        new Date(2026, 4, 1),
        '2026-05-18',
        undefined,
        undefined,
        '2026-05-10'
      );
      expect(cells.find((cell) => cell.key === '2026-05-18')?.isSelected).toBe(true);
      expect(cells.find((cell) => cell.key === '2026-05-10')?.isToday).toBe(true);
    });

    it('incluye días vecinos para completar semanas sin cambiar el mes visible', () => {
      const cells = buildCalendarCells(new Date(2026, 4, 1), undefined, undefined, undefined, '2026-05-10');
      expect(cells[0].inVisibleMonth).toBe(false);
      expect(cells.some((cell) => cell.key === '2026-05-01' && cell.inVisibleMonth)).toBe(true);
      expect(cells.some((cell) => cell.key === '2026-05-31' && cell.inVisibleMonth)).toBe(true);
    });

    it('desactiva fechas fuera del rango mínimo y máximo', () => {
      const cells = buildCalendarCells(
        new Date(2026, 4, 1),
        undefined,
        '2026-05-05',
        '2026-05-20',
        '2026-05-10'
      );
      expect(cells.find((cell) => cell.key === '2026-05-04')?.disabled).toBe(true);
      expect(cells.find((cell) => cell.key === '2026-05-05')?.disabled).toBe(false);
      expect(cells.find((cell) => cell.key === '2026-05-20')?.disabled).toBe(false);
      expect(cells.find((cell) => cell.key === '2026-05-21')?.disabled).toBe(true);
    });
  });

  describe('Integración uniforme en formularios del sistema', () => {
    it('los módulos operativos usan CalendarDatePicker en lugar de captura manual de fechas', async () => {
      const integrations: Array<[string, string]> = [
        ['expo/app/(productor)/register-activity.tsx', 'Fecha personalizada de la labor'],
        ['expo/app/(productor)/offline-queue.tsx', 'Fecha de Labor'],
        ['expo/app/(admin)/schedules.tsx', 'Nueva fecha programada'],
        ['expo/app/(admin)/market.tsx', 'Fecha de contacto'],
        ['expo/src/components/CertificationEvaluationModule.tsx', 'Fecha limite opcional'],
      ];

      for (const [file, label] of integrations) {
        const source = await Bun.file(file).text();
        expect(source).toContain('CalendarDatePicker');
        expect(source).toContain(label);
        expect(source).not.toContain('AAAA-MM-DD');
      }
    });

    it('renderiza la navegación mensual con iconos vectoriales y no texto literal', async () => {
      const source = await Bun.file('expo/src/components/ui/CalendarDatePicker.tsx').text();
      expect(source).toContain('name="chevron-left"');
      expect(source).toContain('name="chevron-right"');
      expect(source).not.toContain('icon="chevron-left"');
      expect(source).not.toContain('icon="chevron-right"');
    });

    it('el sistema ya no solicita escribir fechas manualmente con placeholder AAAA-MM-DD', async () => {
      const files = [
        'expo/app/(productor)/register-activity.tsx',
        'expo/app/(productor)/offline-queue.tsx',
        'expo/app/(admin)/schedules.tsx',
        'expo/app/(admin)/market.tsx',
        'expo/src/components/CertificationEvaluationModule.tsx',
      ];
      for (const file of files) {
        const source = await Bun.file(file).text();
        expect(source).not.toMatch(/placeholder=["']20\d{2}-/);
        expect(source).not.toContain('Use el formato AAAA-MM-DD');
      }
    });
  });

  describe('Navegación por meses y años', () => {
    it('avanza y retrocede meses cruzando correctamente el cambio de año', () => {
      const january2027 = shiftMonth(new Date(2026, 11, 1), 1);
      expect(january2027.getFullYear()).toBe(2027);
      expect(january2027.getMonth()).toBe(0);

      const november2026 = shiftMonth(new Date(2027, 0, 1), -2);
      expect(november2026.getFullYear()).toBe(2026);
      expect(november2026.getMonth()).toBe(10);
    });

    it('avanza años completos en múltiplos de doce meses', () => {
      const nextYear = shiftMonth(new Date(2026, 4, 1), 12);
      const previousYear = shiftMonth(new Date(2026, 4, 1), -12);
      expect(nextYear.getFullYear()).toBe(2027);
      expect(nextYear.getMonth()).toBe(4);
      expect(previousYear.getFullYear()).toBe(2025);
      expect(previousYear.getMonth()).toBe(4);
    });

    it('compara llaves cronológicamente sin depender del huso horario del usuario', () => {
      expect(compareDateKeys('2026-01-01', '2026-01-02')).toBeLessThan(0);
      expect(compareDateKeys('2026-01-02', '2026-01-01')).toBeGreaterThan(0);
      expect(compareDateKeys('2026-01-01', '2026-01-01')).toBe(0);
    });
  });
});
