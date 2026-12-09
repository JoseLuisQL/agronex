// expo/src/components/ui/CalendarDatePicker.tsx
// Selector de Fechas mediante Calendario Interactivo - AGRONEX Enterprise Agritech OS
// Multiplataforma React Native Web/Android, navegacion por mes y año, min/max,
// formato interno YYYY-MM-DD y salida visual localizada en español.

import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import { Text } from './Text';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Modal } from './Modal';
import { getTodayLimaKey } from '../../../../packages/contracts/src';

import {
  buildCalendarCells,
  compareDateKeys,
  formatDateKey,
  formatDateKeySpanish,
  isValidDateKey,
  MONTH_NAMES,
  parseDateKey,
  shiftMonth,
  WEEKDAY_LABELS,
  type CalendarCell,
} from '../../utils/calendar';

export {
  buildCalendarCells,
  formatDateKey,
  formatDateKeySpanish,
  isValidDateKey,
  parseDateKey,
  type CalendarCell,
};

export interface CalendarDatePickerProps {
  label?: string;
  value?: string;
  onChange: (dateKey: string) => void;
  minDate?: string;
  maxDate?: string;
  required?: boolean;
  helperText?: string;
  error?: string | boolean;
  disabled?: boolean;
  allowClear?: boolean;
  placeholder?: string;
  containerStyle?: ViewStyle;
  testID?: string;
}

export function CalendarDatePicker({
  label,
  value,
  onChange,
  minDate,
  maxDate,
  required = false,
  helperText,
  error,
  disabled = false,
  allowClear = false,
  placeholder = 'Seleccione una fecha',
  containerStyle,
  testID,
}: CalendarDatePickerProps) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const validValue = isValidDateKey(value) ? value : undefined;
  const todayKey = getTodayLimaKey();
  const initialMonth = validValue ? parseDateKey(validValue) : parseDateKey(todayKey);
  const [visibleMonth, setVisibleMonth] = useState(
    new Date(initialMonth.getFullYear(), initialMonth.getMonth(), 1)
  );

  const hasError = Boolean(error);
  const errorMessage = typeof error === 'string' ? error : undefined;
  const displayValue = formatDateKeySpanish(validValue);
  const monthLabel = `${MONTH_NAMES[visibleMonth.getMonth()]} ${visibleMonth.getFullYear()}`;

  const cells = useMemo(
    () => buildCalendarCells(visibleMonth, validValue, minDate, maxDate, todayKey),
    [visibleMonth, validValue, minDate, maxDate, todayKey]
  );

  const openCalendar = () => {
    if (disabled) return;
    const base = validValue ? parseDateKey(validValue) : parseDateKey(todayKey);
    setVisibleMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setIsOpen(true);
  };

  const selectDate = (cell: CalendarCell) => {
    if (cell.disabled) return;
    onChange(cell.key);
    setIsOpen(false);
  };

  const goToToday = () => {
    const key = getTodayLimaKey();
    const today = parseDateKey(key);
    const disabledByMin = minDate ? compareDateKeys(key, minDate) < 0 : false;
    const disabledByMax = maxDate ? compareDateKeys(key, maxDate) > 0 : false;
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    if (!disabledByMin && !disabledByMax) {
      onChange(key);
      setIsOpen(false);
    }
  };

  const moveYear = (delta: number) => {
    setVisibleMonth((current) => shiftMonth(current, delta * 12));
  };

  return (
    <View style={[styles.root, containerStyle]}>
      {label ? (
        <View style={styles.labelRow}>
          <Text variant="bodySm" weight="semibold" color="secondary">
            {label}
          </Text>
          {required ? (
            <Text variant="bodySm" weight="bold" color="danger">
              *
            </Text>
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          styles.trigger,
          {
            backgroundColor: disabled ? colors.surface : colors.surfaceSubtle,
            borderColor: hasError ? colors.danger : colors.border,
            opacity: disabled ? 0.58 : 1,
          },
        ]}
      >
        <Pressable
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={label || placeholder}
          accessibilityHint="Abre un calendario interactivo para seleccionar día, mes y año"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={openCalendar}
          style={({ pressed }) => [
            styles.triggerMain,
            { opacity: pressed ? 0.84 : 1 },
          ]}
        >
          <Icon name="calendar" size={17} color={hasError ? colors.danger : colors.primary} />
          <Text
            variant="body"
            weight={displayValue ? 'medium' : 'regular'}
            color={displayValue ? 'text' : 'muted'}
            style={styles.triggerText}
          >
            {displayValue || placeholder}
          </Text>
        </Pressable>
        {allowClear && validValue && !disabled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar fecha seleccionada"
            hitSlop={8}
            onPress={() => onChange('')}
            style={styles.clearButton}
          >
            <Icon name="x" size={15} color={colors.textMuted} />
          </Pressable>
        ) : (
          <Icon name="chevron-down" size={16} color={colors.textMuted} />
        )}
      </View>

      {errorMessage ? (
        <Text variant="caption" color="danger" style={styles.helperText}>
          {errorMessage}
        </Text>
      ) : helperText ? (
        <Text variant="caption" color="muted" style={styles.helperText}>
          {helperText}
        </Text>
      ) : null}

      <Modal
        visible={isOpen}
        onClose={() => setIsOpen(false)}
        title={label || 'Seleccionar fecha'}
        subtitle="Navegue por meses y años, luego toque el día correspondiente"
        iconName="calendar"
        size="sm"
        scrollable={false}
        footer={
          <View style={styles.footerActions}>
            {allowClear && validValue ? (
              <Button
                title="Limpiar"
                variant="ghost"
                size="sm"
                onPress={() => {
                  onChange('');
                  setIsOpen(false);
                }}
              />
            ) : null}
            <Button
              title="Hoy"
              variant="secondary"
              size="sm"
              icon={<Icon name="calendar" size={14} color={colors.primary} />}
              onPress={goToToday}
            />
            <Button title="Aceptar" variant="primary" size="sm" onPress={() => setIsOpen(false)} />
          </View>
        }
      >
        <View style={styles.calendarContent}>
          <View style={styles.monthNavigationRow}>
            <IconButton
              name="chevron-left"
              variant="ghost"
              size="sm"
              accessibilityLabel="Mes anterior"
              onPress={() => setVisibleMonth((current) => shiftMonth(current, -1))}
            />
            <View style={styles.monthTitleWrap}>
              <Text variant="body" weight="bold" color="text" style={styles.monthTitle}>
                {monthLabel}
              </Text>
            </View>
            <IconButton
              name="chevron-right"
              variant="ghost"
              size="sm"
              accessibilityLabel="Mes siguiente"
              onPress={() => setVisibleMonth((current) => shiftMonth(current, 1))}
            />
          </View>

          <View style={styles.yearNavigationRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Año anterior"
              onPress={() => moveYear(-1)}
              style={({ pressed }) => [
                styles.yearButton,
                {
                  borderColor: colors.border,
                  backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
                },
              ]}
            >
              <Icon name="minus" size={13} color={colors.textMuted} />
              <Text variant="caption" weight="semibold" color="secondary">
                Año anterior
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Año siguiente"
              onPress={() => moveYear(1)}
              style={({ pressed }) => [
                styles.yearButton,
                {
                  borderColor: colors.border,
                  backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
                },
              ]}
            >
              <Text variant="caption" weight="semibold" color="secondary">
                Año siguiente
              </Text>
              <Icon name="plus" size={13} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={styles.weekdayRow}>
            {WEEKDAY_LABELS.map((weekday, index) => (
              <View key={`${weekday}-${index}`} style={styles.weekdayCell}>
                <Text variant="caption" weight="bold" color="muted" mono>
                  {weekday}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {cells.map((cell) => {
              const selected = cell.isSelected;
              const currentDay = cell.isToday;
              return (
                <Pressable
                  key={cell.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Seleccionar ${formatDateKeySpanish(cell.key)}`}
                  accessibilityState={{ disabled: cell.disabled, selected }}
                  disabled={cell.disabled}
                  onPress={() => selectDate(cell)}
                  style={({ pressed }) => [
                    styles.dayCell,
                    {
                      backgroundColor: selected
                        ? colors.primary
                        : pressed && !cell.disabled
                        ? colors.primarySoft
                        : colors.surface,
                      borderColor: selected
                        ? colors.primary
                        : currentDay
                        ? colors.primaryBorder
                        : colors.surface,
                      opacity: cell.disabled ? 0.28 : cell.inVisibleMonth ? 1 : 0.52,
                    },
                  ]}
                >
                  <Text
                    variant="bodySm"
                    weight={selected || currentDay ? 'bold' : 'medium'}
                    color={selected ? 'onPrimary' : cell.inVisibleMonth ? 'text' : 'muted'}
                  >
                    {cell.day}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {minDate || maxDate ? (
            <Text variant="caption" color="muted" style={styles.rangeHelp}>
              {minDate ? `Desde ${formatDateKeySpanish(minDate)}` : ''}
              {minDate && maxDate ? ' - ' : ''}
              {maxDate ? `Hasta ${formatDateKeySpanish(maxDate)}` : ''}
            </Text>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginBottom: Spacing.xs,
  },
  trigger: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  triggerMain: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  triggerText: {
    flex: 1,
  },
  clearButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: {
    marginTop: Spacing.xs,
  },
  calendarContent: {
    paddingBottom: Spacing.xs,
  },
  monthNavigationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  monthTitleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  monthTitle: {
    textTransform: 'capitalize',
  },
  yearNavigationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  yearButton: {
    minHeight: 44,
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekdayCell: {
    width: `${100 / 7}%`,
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  rangeHelp: {
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  footerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
});
