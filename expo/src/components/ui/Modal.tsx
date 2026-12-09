// expo/src/components/ui/Modal.tsx
// Sistema Unificado de Modales y Diálogos - AGRONEX Enterprise Agritech OS (Andean Botanical Precision)
// Responsivo: Bottom-Sheet ergonómico en móvil (<768px) y Diálogo Centrado en tablet/desktop (>=768px)
// Incluye: Backdrop tokenizado, cierre con Escape/backdrop, protección de cambios sin guardar (isDirty),
// KeyboardAvoidingView, cabecera fija con IconButton 44x44px, cuerpo scrollable y pie fijo.

import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal as RNModal,
  View,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  StyleSheet,
  Platform,
  useWindowDimensions,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Shadows, ZIndex } from '../../theme/tokens';
import { Icon, type SemanticIconName } from '../../theme/icons';
import { Text } from './Text';
import { Button, type ButtonVariant } from './Button';
import { IconButton } from './IconButton';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type ModalTone = 'default' | 'primary' | 'danger' | 'warning' | 'harvest';

const MODAL_MAX_WIDTH: Record<ModalSize, number> = {
  sm: 440,
  md: 540,
  lg: 680,
  xl: 840,
  full: 1120,
};

export interface ModalHeaderProps {
  /** Título principal del modal (h2 semántico) */
  title: string;
  /** Subtítulo técnico o contextual opcional (máx. 2 líneas) */
  subtitle?: string;
  /** Icono vectorial semántico en insignia izquierda */
  iconName?: SemanticIconName | string;
  /** Tono semántico del icono de cabecera */
  tone?: ModalTone;
  /** Elemento adicional a la derecha antes del botón cerrar (ej. Badge) */
  rightAccessory?: React.ReactNode;
  /** Acción de cierre (renderiza IconButton 44x44px con icono 'x') */
  onClose?: () => void;
  /** Deshabilitar el cierre durante operaciones críticas */
  closeDisabled?: boolean;
  /** testID del botón cerrar */
  closeTestID?: string;
  /** Alias compatible para testID del botón cerrar */
  closeButtonTestID?: string;
}

export function ModalHeader({
  title,
  subtitle,
  iconName,
  tone = 'primary',
  rightAccessory,
  onClose,
  closeDisabled = false,
  closeTestID,
  closeButtonTestID,
}: ModalHeaderProps) {
  const { colors } = useTheme();

  const getToneColors = () => {
    switch (tone) {
      case 'danger':
        return { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerBorder };
      case 'warning':
        return { bg: colors.warningSoft, fg: colors.warning, border: colors.warningBorder };
      case 'harvest':
        return { bg: colors.harvestSoft, fg: colors.harvest, border: colors.warningBorder };
      case 'primary':
      default:
        return { bg: colors.primarySoft, fg: colors.primary, border: colors.primaryBorder };
    }
  };

  const toneStyle = getToneColors();

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.headerLeft}>
        {iconName ? (
          <View
            style={[
              styles.headerIconBadge,
              {
                backgroundColor: toneStyle.bg,
                borderColor: toneStyle.border,
              },
            ]}
          >
            <Icon name={iconName as SemanticIconName} size={18} color={toneStyle.fg} />
          </View>
        ) : null}

        <View style={styles.headerTitles}>
          <Text
            variant="h3"
            weight="bold"
            accessibilityRole="header"
            numberOfLines={2}
            style={styles.headerTitleText}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              variant="caption"
              color="secondary"
              numberOfLines={2}
              style={styles.headerSubtitleText}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.headerRight}>
        {rightAccessory}
        {onClose ? (
          <IconButton
            name="x"
            size="sm"
            variant="ghost"
            accessibilityLabel="Cerrar ventana"
            disabled={closeDisabled}
            onPress={onClose}
            testID={closeTestID || closeButtonTestID}
          />
        ) : null}
      </View>
    </View>
  );
}

export interface ModalBodyProps {
  children: React.ReactNode;
  scrollable?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function ModalBody({
  children,
  scrollable = true,
  style,
  contentContainerStyle,
}: ModalBodyProps) {
  if (!scrollable) {
    return <View style={[styles.bodyStatic, contentContainerStyle, style]}>{children}</View>;
  }

  return (
    <ScrollView
      style={[styles.bodyScroll, style]}
      contentContainerStyle={[styles.bodyScrollContent, contentContainerStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export interface ModalFooterProps {
  children: React.ReactNode;
  align?: 'left' | 'center' | 'right' | 'between';
  style?: StyleProp<ViewStyle>;
}

export function ModalFooter({ children, align, style }: ModalFooterProps) {
  const { colors } = useTheme();
  const alignStyle: ViewStyle | undefined = align
    ? {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        justifyContent:
          align === 'left'
            ? 'flex-start'
            : align === 'center'
            ? 'center'
            : align === 'between'
            ? 'space-between'
            : 'flex-end',
      }
    : undefined;

  return (
    <View
      style={[
        styles.footer,
        {
          backgroundColor: colors.surfaceSubtle,
          borderTopColor: colors.border,
        },
        alignStyle,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface ModalProps {
  /** Visibilidad del modal */
  visible: boolean;
  /** Callback para cerrar el modal */
  onClose: () => void;
  /** Título en cabecera (si se omite, no renderiza ModalHeader automático) */
  title?: string;
  /** Subtítulo técnico en cabecera */
  subtitle?: string;
  /** Icono vectorial en cabecera */
  iconName?: SemanticIconName | string;
  /** Tono semántico del icono en cabecera */
  tone?: ModalTone;
  /** Elemento adicional en cabecera */
  headerRight?: React.ReactNode;
  /** Tamaño máximo en escritorio ('sm' = 440, 'md' = 540, 'lg' = 680, 'xl' = 840) */
  size?: ModalSize;
  /** Activar cuerpo scrollable automático (por defecto true) */
  scrollable?: boolean;
  /** Permitir cerrar al tocar el backdrop oscuro (por defecto true) */
  dismissOnBackdrop?: boolean;
  /** Bloquear cierre mientras se ejecuta una acción asíncrona */
  loading?: boolean;
  /** Indicar si el formulario tiene cambios sin guardar para pedir confirmación antes de cerrar */
  isDirty?: boolean;
  /** Mensaje personalizado al intentar cerrar con cambios sin guardar */
  dirtyConfirmMessage?: string;
  /** Pie fijo del modal */
  footer?: React.ReactNode;
  /** Contenido superior fijo debajo de la cabecera (ej. barra de pasos o tabs) */
  subHeader?: React.ReactNode;
  /** Estilos adicionales de la tarjeta del modal */
  cardStyle?: StyleProp<ViewStyle>;
  /** Estilos adicionales del contenedor de contenido del cuerpo */
  bodyContentStyle?: StyleProp<ViewStyle>;
  /** testID del contenedor del modal */
  testID?: string;
  /** Hijos del modal */
  children: React.ReactNode;
}

export function Modal({
  visible,
  onClose,
  title,
  subtitle,
  iconName,
  tone = 'primary',
  headerRight,
  size = 'md',
  scrollable = true,
  dismissOnBackdrop = true,
  loading = false,
  isDirty = false,
  dirtyConfirmMessage = 'Tiene cambios sin guardar en este formulario. ¿Desea descartarlos y salir?',
  footer,
  subHeader,
  cardStyle,
  bodyContentStyle,
  testID,
  children,
}: ModalProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const isMobileSheet = width < 768;

  const [showDirtyPrompt, setShowDirtyPrompt] = useState(false);

  // Resetear alerta de cambios sin guardar cuando se cierra o abre el modal
  useEffect(() => {
    if (!visible) {
      setShowDirtyPrompt(false);
    }
  }, [visible]);

  const requestClose = useCallback(() => {
    if (loading) return;
    if (isDirty && !showDirtyPrompt) {
      setShowDirtyPrompt(true);
      return;
    }
    setShowDirtyPrompt(false);
    onClose();
  }, [loading, isDirty, showDirtyPrompt, onClose]);

  const confirmDiscardAndClose = useCallback(() => {
    setShowDirtyPrompt(false);
    onClose();
  }, [onClose]);

  // Soporte de tecla Escape en Web
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    const handleKeyDown = (event: any) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
      }
    };
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [visible, requestClose]);

  const maxWidth = MODAL_MAX_WIDTH[size];

  return (
    <RNModal
      visible={visible}
      transparent
      animationType={isMobileSheet ? 'slide' : 'fade'}
      onRequestClose={requestClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.keyboardRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            styles.overlay,
            isMobileSheet ? styles.overlayMobile : styles.overlayDesktop,
            { backgroundColor: colors.overlay },
          ]}
        >
          {/* Backdrop interactivo para cerrar al hacer clic fuera */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={dismissOnBackdrop ? requestClose : undefined}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal al tocar fuera"
          />

          {/* Superficie principal del modal */}
          <View
            testID={testID}
            accessibilityViewIsModal
            style={[
              styles.card,
              isMobileSheet
                ? styles.cardMobileSheet
                : [styles.cardDesktopDialog, { maxWidth }],
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              cardStyle,
            ]}
          >
            {/* Indicador táctil superior en modo Bottom-Sheet móvil */}
            {isMobileSheet ? (
              <View style={styles.sheetHandleRow}>
                <View
                  style={[
                    styles.sheetHandlePill,
                    { backgroundColor: colors.borderStrong },
                  ]}
                />
              </View>
            ) : null}

            {/* Cabecera fija estandarizada */}
            {title ? (
              <ModalHeader
                title={title}
                subtitle={subtitle}
                iconName={iconName}
                tone={tone}
                rightAccessory={headerRight}
                onClose={requestClose}
                closeDisabled={loading}
              />
            ) : null}

            {/* Sub-cabecera opcional (ej. pasos de wizard o barra de estado) */}
            {subHeader}

            {/* Banner de confirmación cuando hay cambios sin guardar (isDirty) */}
            {showDirtyPrompt ? (
              <View
                style={[
                  styles.dirtyBanner,
                  {
                    backgroundColor: colors.warningSoft,
                    borderBottomColor: colors.warningBorder,
                  },
                ]}
                accessibilityRole="alert"
              >
                <View style={styles.dirtyBannerTextRow}>
                  <Icon name="alert" size={16} color={colors.warning} />
                  <Text
                    variant="caption"
                    weight="semibold"
                    style={{ color: colors.text, flex: 1 }}
                  >
                    {dirtyConfirmMessage}
                  </Text>
                </View>
                <View style={styles.dirtyBannerActions}>
                  <Button
                    size="sm"
                    variant="secondary"
                    title="Seguir editando"
                    onPress={() => setShowDirtyPrompt(false)}
                  />
                  <Button
                    size="sm"
                    variant="danger"
                    title="Descartar cambios"
                    onPress={confirmDiscardAndClose}
                  />
                </View>
              </View>
            ) : null}

            {/* Cuerpo scrollable o composición directa (cuando se usan ModalHeader/ModalBody/ModalFooter como hijos) */}
            {title || footer !== undefined ? (
              <ModalBody
                scrollable={scrollable}
                contentContainerStyle={bodyContentStyle}
              >
                {children}
              </ModalBody>
            ) : (
              children
            )}

            {/* Pie fijo estandarizado */}
            {footer ? <ModalFooter>{footer}</ModalFooter> : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

export interface FormModalProps extends Omit<ModalProps, 'footer'> {
  /** Texto del botón de acción primaria (ej. 'Guardar Productor') */
  submitLabel: string;
  /** Acción al enviar el formulario */
  onSubmit: () => void;
  /** Texto del botón secundario (por defecto 'Cancelar') */
  cancelLabel?: string;
  /** Acción personalizada para el botón secundario (por defecto cierra el modal) */
  onCancel?: () => void;
  /** Variante semántica del botón primario (por defecto 'primary') */
  submitVariant?: ButtonVariant;
  /** Icono del botón primario */
  submitIconName?: SemanticIconName | string;
  /** Deshabilitar el botón primario */
  submitDisabled?: boolean;
  /** testID del botón primario */
  submitTestID?: string;
  /** testID del botón secundario */
  cancelTestID?: string;
  /** Pie personalizado opcional (reemplaza los botones por defecto) */
  customFooter?: React.ReactNode;
}

export function FormModal({
  submitLabel,
  onSubmit,
  cancelLabel = 'Cancelar',
  onCancel,
  submitVariant = 'primary',
  submitIconName = 'check',
  submitDisabled = false,
  submitTestID,
  cancelTestID,
  loading = false,
  customFooter,
  onClose,
  ...modalProps
}: FormModalProps) {
  const { width } = useWindowDimensions();
  const isCompactMobile = width < 420;

  const handleSecondary = onCancel || onClose;

  const defaultFooter = (
    <View
      style={[
        styles.formFooterRow,
        isCompactMobile && styles.formFooterRowStacked,
      ]}
    >
      <Button
        variant="secondary"
        size="sm"
        title={cancelLabel}
        onPress={handleSecondary}
        disabled={loading}
        testID={cancelTestID}
        style={isCompactMobile ? styles.fullWidthBtn : styles.CancelBtn}
      />
      <Button
        variant={submitVariant}
        size="sm"
        title={submitLabel}
        iconName={submitIconName}
        onPress={onSubmit}
        loading={loading}
        disabled={submitDisabled || loading}
        testID={submitTestID}
        style={isCompactMobile ? styles.fullWidthBtn : styles.SubmitBtn}
      />
    </View>
  );

  return (
    <Modal
      onClose={onClose}
      loading={loading}
      footer={customFooter !== undefined ? customFooter : defaultFooter}
      {...modalProps}
    />
  );
}

export interface ConfirmDialogProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  subtitle?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'primary';
  iconName?: SemanticIconName | string;
  loading?: boolean;
  confirmDisabled?: boolean;
  confirmTestID?: string;
  children?: React.ReactNode;
}

export function ConfirmDialog({
  visible,
  onClose,
  onConfirm,
  title,
  subtitle,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  iconName = 'alert',
  loading = false,
  confirmDisabled = false,
  confirmTestID,
  children,
}: ConfirmDialogProps) {
  const { colors } = useTheme();
  return (
    <FormModal
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      iconName={iconName}
      tone={tone}
      size="sm"
      loading={loading}
      submitLabel={confirmLabel}
      cancelLabel={cancelLabel}
      submitVariant={tone === 'danger' ? 'danger' : 'primary'}
      submitIconName={tone === 'danger' ? 'trash' : 'check'}
      submitDisabled={confirmDisabled}
      submitTestID={confirmTestID}
      onSubmit={onConfirm}
    >
      {description ? (
        <Text
          variant="bodySm"
          style={{ color: colors.textSecondary, lineHeight: 20 }}
        >
          {description}
        </Text>
      ) : null}
      {children}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  keyboardRoot: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    zIndex: ZIndex.modal,
  },
  overlayMobile: {
    justifyContent: 'flex-end',
    paddingHorizontal: 0,
    paddingBottom: 0,
  },
  overlayDesktop: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.base,
  },
  card: {
    width: '100%',
    borderWidth: 1,
    overflow: 'hidden',
    ...Shadows.modal,
  },
  cardMobileSheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    maxHeight: '92%',
  },
  cardDesktopDialog: {
    borderRadius: Radius.lg,
    maxHeight: '90%',
  },
  sheetHandleRow: {
    alignItems: 'center',
    paddingTop: Spacing.xs + 2,
    paddingBottom: 2,
  },
  sheetHandlePill: {
    width: 36,
    height: 4,
    borderRadius: Radius.full,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    flex: 1,
  },
  headerIconBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: {
    flex: 1,
  },
  headerTitleText: {
    fontSize: 16,
    lineHeight: 21,
  },
  headerSubtitleText: {
    marginTop: 2,
    lineHeight: 16,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  dirtyBanner: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  dirtyBannerTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  dirtyBannerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  bodyScroll: {
    flexShrink: 1,
  },
  bodyScrollContent: {
    padding: Spacing.base,
    gap: Spacing.md,
  },
  bodyStatic: {
    padding: Spacing.base,
    gap: Spacing.md,
  },
  footer: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
  },
  formFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm + 2,
  },
  formFooterRowStacked: {
    flexDirection: 'column-reverse',
    alignItems: 'stretch',
  },
  CancelBtn: {
    minWidth: 108,
  },
  SubmitBtn: {
    flex: 1,
    maxWidth: 260,
  },
  fullWidthBtn: {
    width: '100%',
  },
});
