// expo/src/components/ui/Form.tsx
// Sistema Unificado de Formularios Profesionales - AGRONEX Enterprise Agritech OS (Andean Botanical Precision)
// Incluye: Form, FormSection, FormRow (responsivo 1 col móvil / 2 cols tablet-web),
// FormField, FormErrorSummary, FormActions, Select, SegmentedControl, RadioGroup y Checkbox.
// Cero emojis, cero em-dashes, 100% tokens de tema Light/Dark, áreas táctiles >= 44x44px.

import React, { useState, useMemo, useId } from 'react';
import {
  View,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  Platform,
  useWindowDimensions,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts, type SpacingKey } from '../../theme/tokens';
import { Icon, type SemanticIconName } from '../../theme/icons';
import { Text } from './Text';
import { Button, type ButtonVariant } from './Button';

// ============================================================================
// 1. Form (Contenedor raíz de formulario)
// ============================================================================
export interface FormProps {
  children: React.ReactNode;
  /** Lista de errores o error global para mostrar en resumen superior */
  errors?: (string | undefined | null)[];
  /** Título opcional del resumen de errores */
  errorSummaryTitle?: string;
  /** Espaciado vertical entre bloques (por defecto Spacing.md = 12px) */
  gap?: number;
  style?: StyleProp<ViewStyle>;
}

export function Form({
  children,
  errors,
  errorSummaryTitle,
  gap = Spacing.md,
  style,
}: FormProps) {
  const activeErrors = useMemo(
    () => (errors || []).filter((e): e is string => Boolean(e && e.trim().length > 0)),
    [errors]
  );

  return (
    <View style={[{ gap }, style]}>
      {activeErrors.length > 0 ? (
        <FormErrorSummary errors={activeErrors} title={errorSummaryTitle} />
      ) : null}
      {children}
    </View>
  );
}

// ============================================================================
// 2. FormErrorSummary (Resumen de errores de validación accesible)
// ============================================================================
export interface FormErrorSummaryProps {
  errors: (string | undefined | null)[];
  title?: string;
  style?: StyleProp<ViewStyle>;
}

export function FormErrorSummary({
  errors,
  title = 'Revise los siguientes campos antes de guardar:',
  style,
}: FormErrorSummaryProps) {
  const { colors } = useTheme();
  const validErrors = useMemo(
    () => (errors || []).filter((e): e is string => Boolean(e && e.trim().length > 0)),
    [errors]
  );
  if (validErrors.length === 0) return null;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.errorSummaryBox,
        {
          backgroundColor: colors.dangerSoft,
          borderColor: colors.dangerBorder,
        },
        style,
      ]}
    >
      <View style={styles.errorSummaryHeader}>
        <Icon name="circle_alert" size={16} color={colors.danger} />
        <Text
          variant="bodySm"
          weight="bold"
          style={{ color: colors.danger, flex: 1 }}
        >
          {title}
        </Text>
      </View>
      {validErrors.length === 1 ? (
        <Text
          variant="caption"
          weight="medium"
          style={{ color: colors.text, marginLeft: 24, lineHeight: 17 }}
        >
          {validErrors[0]}
        </Text>
      ) : (
        <View style={styles.errorSummaryList}>
          {validErrors.map((err, idx) => (
            <View key={`${idx}-${err}`} style={styles.errorSummaryItem}>
              <View
                style={[
                  styles.errorBullet,
                  { backgroundColor: colors.danger },
                ]}
              />
              <Text
                variant="caption"
                weight="medium"
                style={{ color: colors.text, flex: 1, lineHeight: 17 }}
              >
                {err}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ============================================================================
// 3. FormSection (Agrupador semántico de campos con título e icono)
// ============================================================================
export interface FormSectionProps {
  title?: string;
  subtitle?: string;
  iconName?: SemanticIconName | string;
  rightAccessory?: React.ReactNode;
  bordered?: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function FormSection({
  title,
  subtitle,
  iconName,
  rightAccessory,
  bordered = false,
  children,
  style,
}: FormSectionProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.sectionContainer,
        bordered && {
          backgroundColor: colors.surfaceSubtle,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: Radius.md,
          padding: Spacing.md,
        },
        style,
      ]}
    >
      {title ? (
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            {iconName ? (
              <Icon
                name={iconName as SemanticIconName}
                size={15}
                color={colors.primary}
              />
            ) : null}
            <Text
              variant="label"
              weight="bold"
              style={{ color: colors.text, letterSpacing: 0.4 }}
            >
              {title}
            </Text>
          </View>
          {rightAccessory}
        </View>
      ) : null}
      {subtitle ? (
        <Text
          variant="caption"
          color="secondary"
          style={{ marginTop: -4, marginBottom: 4, lineHeight: 16 }}
        >
          {subtitle}
        </Text>
      ) : null}
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

// ============================================================================
// 4. FormRow (Fila responsiva: 2 columnas en >= 580px, 1 columna en móvil compacto)
// ============================================================================
export interface FormRowProps {
  children: React.ReactNode;
  /** Número de columnas objetivo en escritorio/tablet (1, 2 o 3; por defecto 2) */
  columns?: 1 | 2 | 3;
  /** Forzar 2 columnas incluso en pantallas móviles cuando los campos son cortos (ej. Lat/Lon) */
  forceRowOnMobile?: boolean;
  gap?: number | SpacingKey;
  style?: StyleProp<ViewStyle>;
}

export function FormRow({
  children,
  columns = 2,
  forceRowOnMobile = false,
  gap = Spacing.md,
  style,
}: FormRowProps) {
  const { width } = useWindowDimensions();
  const isHorizontal = columns > 1 && (forceRowOnMobile || width >= 560);
  const resolvedGap = typeof gap === 'number' ? gap : (Spacing[gap] ?? Spacing.md);
  const items = React.Children.toArray(children).filter(Boolean);

  return (
    <View
      style={[
        isHorizontal ? styles.rowHorizontal : styles.rowVertical,
        { gap: resolvedGap },
        style,
      ]}
    >
      {items.map((child, idx) => (
        <View
          key={idx}
          style={isHorizontal ? styles.rowColHorizontal : styles.rowColVertical}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

// ============================================================================
// 5. FormField (Envoltura accesible con label, asterisco, helperText y error)
// ============================================================================
export interface FormFieldProps {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string | boolean;
  rightLabelAccessory?: React.ReactNode;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function FormField({
  label,
  required = false,
  helperText,
  error,
  rightLabelAccessory,
  children,
  style,
}: FormFieldProps) {
  const { colors } = useTheme();
  const fieldId = useId();
  const errorMsg = typeof error === 'string' ? error : null;
  const hasError = Boolean(error);
  const labelHasAsterisk = Boolean(label && label.trim().endsWith('*'));

  return (
    <View style={[styles.fieldContainer, style]}>
      {label ? (
        <View style={styles.fieldLabelHeader}>
          <View style={styles.fieldLabelRow}>
            <Text
              variant="bodySm"
              weight="semibold"
              color="secondary"
              style={styles.fieldLabel}
            >
              {label}
            </Text>
            {required && !labelHasAsterisk ? (
              <Text variant="bodySm" weight="bold" color="danger">
                *
              </Text>
            ) : null}
          </View>
          {rightLabelAccessory}
        </View>
      ) : null}

      {children}

      {hasError && errorMsg ? (
        <View style={styles.fieldMessageRow} nativeID={`${fieldId}-error`}>
          <Icon name="circle_alert" size={14} color={colors.danger} />
          <Text
            variant="caption"
            weight="medium"
            color="danger"
            accessibilityRole="alert"
            style={styles.fieldErrorText}
          >
            {errorMsg}
          </Text>
        </View>
      ) : helperText ? (
        <View style={styles.fieldMessageRow} nativeID={`${fieldId}-helper`}>
          <Text variant="caption" color="muted" style={styles.fieldHelperText}>
            {helperText}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// ============================================================================
// 6. FormActions (Barra de acciones para formularios inline)
// ============================================================================
export interface FormActionsProps {
  submitLabel: string;
  onSubmit: () => void;
  cancelLabel?: string;
  onCancel?: () => void;
  loading?: boolean;
  disabled?: boolean;
  submitVariant?: ButtonVariant;
  submitIconName?: SemanticIconName | string;
  style?: StyleProp<ViewStyle>;
}

export function FormActions({
  submitLabel,
  onSubmit,
  cancelLabel,
  onCancel,
  loading = false,
  disabled = false,
  submitVariant = 'primary',
  submitIconName = 'check',
  style,
}: FormActionsProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 420;

  return (
    <View
      style={[
        styles.actionsRow,
        isCompact && styles.actionsRowStacked,
        style,
      ]}
    >
      {onCancel && cancelLabel ? (
        <Button
          variant="secondary"
          size="sm"
          title={cancelLabel}
          onPress={onCancel}
          disabled={loading}
          style={isCompact ? { width: '100%' } : { minWidth: 110 }}
        />
      ) : null}
      <Button
        variant={submitVariant}
        size="sm"
        title={submitLabel}
        iconName={submitIconName}
        onPress={onSubmit}
        loading={loading}
        disabled={disabled || loading}
        style={isCompact ? { width: '100%' } : { minWidth: 160 }}
      />
    </View>
  );
}

// ============================================================================
// 7. Select (Selector desplegable/colapsable con búsqueda integrada)
// ============================================================================
export interface SelectOption {
  value: string;
  label: string;
  subLabel?: string;
  badgeText?: string;
  iconName?: SemanticIconName | string;
}

export interface SelectProps {
  label?: string;
  placeholder?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  helperText?: string;
  error?: string | boolean;
  disabled?: boolean;
  emptyText?: string;
  iconName?: SemanticIconName | string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Select({
  label,
  placeholder = 'Seleccione una opción...',
  options,
  value,
  onChange,
  required = false,
  searchable,
  searchPlaceholder = 'Buscar opción...',
  helperText,
  error,
  disabled = false,
  emptyText = 'No hay opciones disponibles.',
  iconName,
  accessibilityLabel,
  style,
}: SelectProps) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const showSearch = searchable ?? options.length > 5;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subLabel && opt.subLabel.toLowerCase().includes(q)) ||
        (opt.badgeText && opt.badgeText.toLowerCase().includes(q))
    );
  }, [options, query]);

  const hasError = Boolean(error);

  return (
    <FormField
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      style={style}
    >
      <Pressable
        disabled={disabled}
        onPress={() => setIsOpen((prev) => !prev)}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen, disabled }}
        accessibilityLabel={accessibilityLabel || label || placeholder}
        style={[
          styles.selectTrigger,
          {
            backgroundColor: disabled ? colors.surface : colors.surfaceSubtle,
            borderColor: hasError
              ? colors.danger
              : isOpen
              ? colors.primary
              : colors.border,
          },
          Platform.OS === 'web' && isOpen
            ? ({ boxShadow: `0 0 0 3px ${colors.focusRing}` } as any)
            : null,
        ]}
      >
        <View style={styles.selectTriggerLeft}>
          {iconName || selectedOption?.iconName ? (
            <Icon
              name={(selectedOption?.iconName || iconName) as SemanticIconName}
              size={16}
              color={selectedOption ? colors.primary : colors.textMuted}
            />
          ) : null}
          <View style={{ flex: 1 }}>
            <Text
              variant="bodySm"
              weight={selectedOption ? 'semibold' : 'regular'}
              numberOfLines={1}
              style={{
                color: selectedOption ? colors.text : colors.textMuted,
              }}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </Text>
            {selectedOption?.subLabel ? (
              <Text variant="caption" color="muted" numberOfLines={1}>
                {selectedOption.subLabel}
              </Text>
            ) : null}
          </View>
        </View>

        <Icon
          name={isOpen ? 'chevron_up' : 'chevron_down'}
          size={16}
          color={isOpen ? colors.primary : colors.textSecondary}
        />
      </Pressable>

      {isOpen ? (
        <View
          style={[
            styles.selectDropdown,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          {showSearch ? (
            <View
              style={[
                styles.selectSearchRow,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <Icon name="search" size={14} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={searchPlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[styles.selectSearchInput, { color: colors.text }]}
              />
              {query.length > 0 ? (
                <Pressable
                  onPress={() => setQuery('')}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                >
                  <Icon name="x" size={14} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <ScrollView
            style={styles.selectOptionsScroll}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {filteredOptions.length === 0 ? (
              <View style={styles.selectEmptyBox}>
                <Text variant="caption" color="muted">
                  {emptyText}
                </Text>
              </View>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setQuery('');
                    }}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: isSelected }}
                    style={[
                      styles.selectOptionItem,
                      {
                        backgroundColor: isSelected
                          ? colors.primarySoft
                          : 'transparent',
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.selectOptionLeft}>
                      {opt.iconName ? (
                        <Icon
                          name={opt.iconName as SemanticIconName}
                          size={15}
                          color={isSelected ? colors.primary : colors.textSecondary}
                        />
                      ) : null}
                      <View style={{ flex: 1 }}>
                        <Text
                          variant="bodySm"
                          weight={isSelected ? 'bold' : 'medium'}
                          style={{
                            color: isSelected ? colors.primary : colors.text,
                          }}
                        >
                          {opt.label}
                        </Text>
                        {opt.subLabel ? (
                          <Text variant="caption" color="secondary">
                            {opt.subLabel}
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.selectOptionRight}>
                      {opt.badgeText ? (
                        <View
                          style={[
                            styles.selectBadge,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text variant="caption" mono color="secondary">
                            {opt.badgeText}
                          </Text>
                        </View>
                      ) : null}
                      {isSelected ? (
                        <Icon name="check" size={16} color={colors.primary} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      ) : null}
    </FormField>
  );
}

// ============================================================================
// 8. SegmentedControl (Selector de 2 a 4 opciones mutuamente excluyentes)
// ============================================================================
export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  iconName?: SemanticIconName | string;
}

export interface SegmentedControlProps<T extends string = string> {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string | boolean;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function SegmentedControl<T extends string = string>({
  label,
  required = false,
  helperText,
  error,
  options,
  value,
  onChange,
  disabled = false,
  style,
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();

  return (
    <FormField
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      style={style}
    >
      <View
        accessibilityRole="radiogroup"
        style={[
          styles.segmentedTrack,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
          },
        ]}
      >
        {options.map((opt) => {
          const isSelected = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              disabled={disabled}
              onPress={() => onChange(opt.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected, disabled }}
              accessibilityLabel={opt.label}
              style={[
                styles.segmentedItem,
                isSelected && {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primary,
                },
              ]}
            >
              {opt.iconName ? (
                <Icon
                  name={opt.iconName as SemanticIconName}
                  size={15}
                  color={isSelected ? colors.primary : colors.textSecondary}
                />
              ) : null}
              <View style={{ alignItems: 'center' }}>
                <Text
                  variant="bodySm"
                  weight={isSelected ? 'bold' : 'medium'}
                  style={{
                    color: isSelected ? colors.primary : colors.textSecondary,
                  }}
                >
                  {opt.label}
                </Text>
                {opt.description ? (
                  <Text
                    variant="caption"
                    style={{
                      color: isSelected ? colors.primary : colors.textMuted,
                      fontSize: 10,
                    }}
                  >
                    {opt.description}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </FormField>
  );
}

// ============================================================================
// 9. Checkbox & RadioGroup (Controles accesibles de selección con 44x44px)
// ============================================================================
export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  error?: string;
  style?: StyleProp<ViewStyle>;
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  error,
  style,
}: CheckboxProps) {
  const { colors } = useTheme();
  return (
    <View style={style}>
      <Pressable
        disabled={disabled}
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityLabel={label}
        style={[
          styles.checkboxRow,
          disabled && { opacity: 0.55 },
        ]}
      >
        <View
          style={[
            styles.checkboxBox,
            {
              backgroundColor: checked ? colors.primary : colors.surfaceSubtle,
              borderColor: error
                ? colors.danger
                : checked
                ? colors.primary
                : colors.borderStrong,
            },
          ]}
        >
          {checked ? (
            <Icon name="check" size={14} color={colors.onPrimary} />
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodySm" weight="semibold" style={{ color: colors.text }}>
            {label}
          </Text>
          {description ? (
            <Text variant="caption" color="secondary" style={{ marginTop: 2 }}>
              {description}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {error ? (
        <View style={styles.fieldMessageRow}>
          <Icon name="circle_alert" size={14} color={colors.danger} />
          <Text variant="caption" color="danger">
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export interface RadioGroupProps<T extends string = string> {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string | boolean;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function RadioGroup<T extends string = string>({
  label,
  required = false,
  helperText,
  error,
  options,
  value,
  onChange,
  disabled = false,
  style,
}: RadioGroupProps<T>) {
  const { colors } = useTheme();

  return (
    <FormField
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      style={style}
    >
      <View accessibilityRole="radiogroup" style={{ gap: Spacing.xs }}>
        {options.map((opt) => {
          const isSelected = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              disabled={disabled}
              onPress={() => onChange(opt.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected, disabled }}
              accessibilityLabel={opt.label}
              style={[
                styles.radioRow,
                {
                  backgroundColor: isSelected
                    ? colors.primarySoft
                    : colors.surfaceSubtle,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.radioOuterCircle,
                  {
                    borderColor: isSelected
                      ? colors.primary
                      : colors.borderStrong,
                  },
                ]}
              >
                {isSelected ? (
                  <View
                    style={[
                      styles.radioInnerDot,
                      { backgroundColor: colors.primary },
                    ]}
                  />
                ) : null}
              </View>
              {opt.iconName ? (
                <Icon
                  name={opt.iconName as SemanticIconName}
                  size={16}
                  color={isSelected ? colors.primary : colors.textSecondary}
                />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text
                  variant="bodySm"
                  weight={isSelected ? 'bold' : 'medium'}
                  style={{
                    color: isSelected ? colors.primary : colors.text,
                  }}
                >
                  {opt.label}
                </Text>
                {opt.description ? (
                  <Text variant="caption" color="secondary">
                    {opt.description}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </FormField>
  );
}

const styles = StyleSheet.create({
  errorSummaryBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  errorSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  errorSummaryList: {
    gap: 4,
    paddingLeft: Spacing.sm,
  },
  errorSummaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  errorBullet: {
    width: 5,
    height: 5,
    borderRadius: Radius.full,
  },
  sectionContainer: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  sectionBody: {
    gap: Spacing.md,
  },
  rowHorizontal: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  rowVertical: {
    flexDirection: 'column',
  },
  rowColHorizontal: {
    flex: 1,
    minWidth: 0,
  },
  rowColVertical: {
    width: '100%',
  },
  fieldContainer: {
    width: '100%',
    gap: Spacing.xs,
  },
  fieldLabelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
    marginBottom: 2,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  fieldLabel: {
    letterSpacing: -0.1,
  },
  fieldMessageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  fieldErrorText: {
    flex: 1,
    lineHeight: 16,
  },
  fieldHelperText: {
    lineHeight: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm + 2,
    marginTop: Spacing.xs,
  },
  actionsRowStacked: {
    flexDirection: 'column-reverse',
    alignItems: 'stretch',
  },
  selectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  selectTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  selectDropdown: {
    marginTop: 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    maxHeight: 220,
  },
  selectSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm + 2,
    minHeight: 40,
    borderBottomWidth: 1,
    gap: Spacing.xs + 2,
  },
  selectSearchInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 13,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  selectOptionsScroll: {
    maxHeight: 180,
  },
  selectEmptyBox: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  selectOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  selectOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  selectOptionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  selectBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  segmentedItem: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: Spacing.sm + 2,
    paddingVertical: 4,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: Radius.xs,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: Spacing.sm + 2,
  },
  radioOuterCircle: {
    width: 18,
    height: 18,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInnerDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
  },
});
