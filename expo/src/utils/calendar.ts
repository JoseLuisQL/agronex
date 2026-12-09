// expo/src/utils/calendar.ts
// Utilidades puras del selector de fechas AGRONEX.
// Independientes de React Native para permitir pruebas unitarias deterministas.

import { getTodayLimaKey } from '../../../packages/contracts/src';

export const MONTH_NAMES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export const WEEKDAY_LABELS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export function isValidDateKey(dateKey: string | undefined): dateKey is string {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  const [year, month, day] = dateKey.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateKeySpanish(dateKey?: string): string {
  if (!dateKey || !isValidDateKey(dateKey)) return '';
  const [year, month, day] = dateKey.split('-').map(Number);
  return `${day} de ${MONTH_NAMES[month - 1]} de ${year}`;
}

export function compareDateKeys(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function shiftMonth(monthStart: Date, months: number): Date {
  return new Date(monthStart.getFullYear(), monthStart.getMonth() + months, 1);
}

export interface CalendarCell {
  key: string;
  day: number;
  inVisibleMonth: boolean;
  disabled: boolean;
  isToday: boolean;
  isSelected: boolean;
}

export function buildCalendarCells(
  visibleMonth: Date,
  selectedDate?: string,
  minDate?: string,
  maxDate?: string,
  todayKey = getTodayLimaKey()
): CalendarCell[] {
  const monthStart = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const firstWeekdayMonday = (monthStart.getDay() + 6) % 7;
  const gridStart = new Date(monthStart);
  gridStart.setDate(monthStart.getDate() - firstWeekdayMonday);

  const cells: CalendarCell[] = [];
  for (let index = 0; index < 42; index += 1) {
    const current = new Date(gridStart);
    current.setDate(gridStart.getDate() + index);
    const key = formatDateKey(current);
    const beforeMin = minDate ? compareDateKeys(key, minDate) < 0 : false;
    const afterMax = maxDate ? compareDateKeys(key, maxDate) > 0 : false;
    cells.push({
      key,
      day: current.getDate(),
      inVisibleMonth: current.getMonth() === monthStart.getMonth(),
      disabled: beforeMin || afterMax,
      isToday: key === todayKey,
      isSelected: key === selectedDate,
    });
  }
  return cells;
}
