// expo/src/context/ToastContext.tsx
// Sistema Minimalista de Notificaciones Toast y Diálogos de Confirmación (Impeccable Distill)
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Simetría Móvil y Escritorio

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  useWindowDimensions,
  Platform,
  Modal,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Spacing, Radius, Fonts, Shadows } from '../theme/tokens';
import { Icon, type SemanticIconName } from '../theme/icons';
import { CalligraphInline } from '../components/ui/CalligraphText';
import {
  type ToastType,
  type ToastOptions,
  type ToastItem,
  type ConfirmDialogOptions,
  type ToastContextValue,
  toast,
  __setMockToastHandler,
  __getGlobalToastHandler,
} from './toastCore';

export * from './toastCore';

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    const globalHandler = __getGlobalToastHandler();
    if (globalHandler) return globalHandler;
    return toast as unknown as ToastContextValue;
  }
  return context;
}

const TOAST_ICON_MAP: Record<ToastType, SemanticIconName> = {
  success: 'check_circle',
  error: 'alert_circle',
  warning: 'warning',
  info: 'info',
};

function resolveConfirmIconName(rawIcon?: string, isDanger?: boolean): SemanticIconName {
  if (!rawIcon) {
    return isDanger ? 'warning' : 'info';
  }
  const normalized = rawIcon.replace(/-/g, '_').toLowerCase();
  if (normalized === 'logout' || normalized === 'log_out') return 'logout';
  if (normalized === 'delete' || normalized === 'delete_outline' || normalized === 'trash') return 'trash';
  if (normalized === 'warning' || normalized === 'warning_amber') return 'warning';
  if (normalized === 'error' || normalized === 'error_outline' || normalized === 'alert_circle') return 'alert_circle';
  if (normalized === 'check_circle' || normalized === 'check') return 'check_circle';
  return normalized as SemanticIconName;
}

// Cápsula Flotante de Precisión (Toast Minimalista - Andean Botanical Precision)
// Sin franja lateral genérica, ancho autoajustado al contenido, jerarquía tipográfica limpia
function ToastCard({
  item,
  onDismiss,
  isDesktop,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
  isDesktop: boolean;
}) {
  const { colors } = useTheme();
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(-8)).current;
  const scaleAnim = useRef(new Animated.Value(0.97)).current;

  const semanticIcon = TOAST_ICON_MAP[item.type] || 'info';
  const accentColor =
    item.type === 'success'
      ? colors.primary
      : item.type === 'error'
      ? colors.danger
      : item.type === 'warning'
      ? colors.warning
      : colors.info;

  const badgeBg =
    item.type === 'success'
      ? colors.primarySoft
      : item.type === 'error'
      ? colors.dangerSoft
      : item.type === 'warning'
      ? colors.warningSoft
      : colors.infoSoft;

  const badgeBorder =
    item.type === 'success'
      ? colors.primaryBorder
      : colors.border;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 160,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.spring(translateYAnim, {
        toValue: 0,
        tension: 110,
        friction: 14,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 110,
        friction: 14,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();

    if (item.duration > 0) {
      const timer = setTimeout(() => {
        handleDismiss();
      }, item.duration);
      return () => clearTimeout(timer);
    }
  }, [item.id]);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 130,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateYAnim, {
        toValue: -6,
        duration: 130,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.97,
        duration: 130,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      onDismiss(item.id);
      item.onDismiss?.();
    });
  };

  const hasBothTitleAndMessage = Boolean(item.title && item.message);

  return (
    <Animated.View
      testID="agronex-toast-capsule"
      style={[
        styles.toastCard,
        isDesktop ? styles.toastCardDesktop : styles.toastCardMobile,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: opacityAnim,
          transform: [{ translateY: translateYAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      {/* Insignia Técnica de Estado (Squircle 22x22 con borde hairline) */}
      <View
        style={[
          styles.statusBadge,
          {
            backgroundColor: badgeBg,
            borderColor: badgeBorder,
          },
        ]}
      >
        <Icon name={semanticIcon} size={13} color={accentColor} />
      </View>

      {/* Bloque Tipográfico Compacto y Limpio */}
      <View style={styles.textContainer}>
        {item.title ? (
          <Text
            style={[styles.toastTitle, { color: colors.text }]}
            numberOfLines={1}
          >
            <CalligraphInline variant="text" animation="smooth">
              {item.title}
            </CalligraphInline>
          </Text>
        ) : null}
        {item.message ? (
          <Text
            style={[
              styles.toastMessage,
              {
                color: hasBothTitleAndMessage ? colors.textSecondary : colors.text,
                fontWeight: hasBothTitleAndMessage ? '400' : '600',
              },
            ]}
            numberOfLines={1}
          >
            <CalligraphInline variant="text" animation="smooth">
              {item.message}
            </CalligraphInline>
          </Text>
        ) : null}
      </View>

      {/* Acción Opcional en Línea */}
      {item.action ? (
        <Pressable
          onPress={() => {
            item.action?.onPress();
            handleDismiss();
          }}
          hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={item.action.label}
          style={({ pressed }) => [
            styles.actionButton,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
            pressed && { opacity: 0.75 },
          ]}
        >
          <Text style={[styles.actionButtonText, { color: accentColor }]}>
            {item.action.label}
          </Text>
        </Pressable>
      ) : null}

      {/* Divisor vertical sutil + Botón de cierre */}
      <View style={[styles.closeDivider, { backgroundColor: colors.border }]} />

      <Pressable
        onPress={handleDismiss}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="button"
        accessibilityLabel="Cerrar notificación"
        style={({ pressed }) => [
          styles.closeButton,
          {
            backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
          },
        ]}
      >
        <Icon name="close" size={12} color={colors.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

// Diálogo de Confirmación Simétrico (2 columnas iguales en el pie)
function ConfirmModal({
  options,
  onClose,
}: {
  options: ConfirmDialogOptions | null;
  onClose: () => void;
}) {
  const { colors } = useTheme() as ReturnType<typeof useTheme> & {
    colors: ReturnType<typeof useTheme>['colors'] & {
      overlay?: string;
    };
  };

  if (!options) return null;

  const isDanger = options.variant === 'danger';
  const iconName = resolveConfirmIconName(options.iconName, isDanger);
  const iconColor = isDanger ? colors.danger : colors.primary;
  const iconBg = isDanger ? colors.dangerSoft : colors.primarySoft;
  const confirmBtnBg = isDanger ? colors.danger : colors.primary;

  const handleConfirm = async () => {
    onClose();
    try {
      await options.onConfirm();
    } catch (e) {
      console.warn('Error en confirmación:', e);
    }
  };

  const handleCancel = () => {
    options.onCancel?.();
    onClose();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={handleCancel}>
      <View
        style={[
          styles.modalBackdrop,
          { backgroundColor: colors.overlay || colors.surfaceDim },
        ]}
      >
        <View
          style={[
            styles.confirmBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Encabezado Compacto */}
          <View style={styles.confirmHeader}>
            <View
              style={[
                styles.confirmIconRing,
                {
                  backgroundColor: iconBg,
                  borderColor: colors.border,
                },
              ]}
            >
              <Icon name={iconName} size={17} color={iconColor} />
            </View>
            <View style={styles.confirmHeaderTexts}>
              <Text style={[styles.confirmTitle, { color: colors.text }]}>
                {options.title}
              </Text>
            </View>
          </View>

          {/* Mensaje Descriptivo */}
          <Text style={[styles.confirmMessage, { color: colors.textSecondary }]}>
            {options.message}
          </Text>

          {/* Botones Simétricos 50% / 50% */}
          <View style={styles.confirmActionsRow}>
            <Pressable
              onPress={handleCancel}
              accessibilityRole="button"
              accessibilityLabel={options.cancelText || 'Cancelar'}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={({ pressed }) => [
                styles.cancelBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: pressed
                    ? colors.surfaceSubtle
                    : colors.surface,
                },
              ]}
            >
              <Text
                style={[
                  styles.cancelBtnText,
                  { color: colors.textSecondary },
                ]}
              >
                {options.cancelText || 'Cancelar'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleConfirm}
              accessibilityRole="button"
              accessibilityLabel={options.confirmText || 'Confirmar'}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={({ pressed }) => [
                styles.confirmBtn,
                {
                  backgroundColor: confirmBtnBg,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.confirmBtnText,
                  { color: colors.onPrimary },
                ]}
              >
                {options.confirmText || 'Confirmar'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Proveedor Principal de Toast
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmOptions, setConfirmOptions] = useState<ConfirmDialogOptions | null>(null);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const show = useCallback((options: ToastOptions | string): string => {
    const id =
      (typeof options === 'object' && options.id) ||
      `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const normalized: ToastItem =
      typeof options === 'string'
        ? {
            id,
            type: 'info',
            message: options,
            duration: 2500,
            createdAt: Date.now(),
          }
        : {
            id,
            type: options.type || 'info',
            title: options.title,
            message: options.message,
            duration:
              options.duration !== undefined
                ? options.duration
                : options.type === 'error'
                ? 3800
                : 2500,
            action: options.action,
            onDismiss: options.onDismiss,
            createdAt: Date.now(),
          };

    // Mantener solo la notificación más reciente para evitar apilamiento visual
    setToasts([normalized]);

    return id;
  }, []);

  const normalizeParams = (
    type: ToastType,
    titleOrMessage: string,
    messageOrOptions?: string | Partial<ToastOptions>,
    extraOptions?: Partial<ToastOptions>
  ): ToastOptions => {
    if (typeof messageOrOptions === 'string') {
      return {
        type,
        title: titleOrMessage,
        message: messageOrOptions,
        ...extraOptions,
      };
    }
    return {
      type,
      message: titleOrMessage,
      ...messageOrOptions,
      ...extraOptions,
    };
  };

  const success = useCallback(
    (
      titleOrMsg: string,
      msgOrOpts?: string | Partial<ToastOptions>,
      extra?: Partial<ToastOptions>
    ) => {
      return show(normalizeParams('success', titleOrMsg, msgOrOpts, extra));
    },
    [show]
  );

  const error = useCallback(
    (
      titleOrMsg: string,
      msgOrOpts?: string | Partial<ToastOptions>,
      extra?: Partial<ToastOptions>
    ) => {
      return show(normalizeParams('error', titleOrMsg, msgOrOpts, extra));
    },
    [show]
  );

  const warning = useCallback(
    (
      titleOrMsg: string,
      msgOrOpts?: string | Partial<ToastOptions>,
      extra?: Partial<ToastOptions>
    ) => {
      return show(normalizeParams('warning', titleOrMsg, msgOrOpts, extra));
    },
    [show]
  );

  const info = useCallback(
    (
      titleOrMsg: string,
      msgOrOpts?: string | Partial<ToastOptions>,
      extra?: Partial<ToastOptions>
    ) => {
      return show(normalizeParams('info', titleOrMsg, msgOrOpts, extra));
    },
    [show]
  );

  const confirm = useCallback((options: ConfirmDialogOptions) => {
    setConfirmOptions(options);
  }, []);

  const contextValue: ToastContextValue = {
    toasts,
    show,
    success,
    error,
    warning,
    info,
    dismiss,
    dismissAll,
    confirm,
  };

  useEffect(() => {
    __setMockToastHandler(contextValue);
    return () => {
      if (__getGlobalToastHandler() === contextValue) {
        __setMockToastHandler(null);
      }
    };
  }, [contextValue]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {toasts.length > 0 && (
        <View
          style={[
            styles.container,
            isDesktop ? styles.containerDesktop : styles.containerMobile,
          ]}
          pointerEvents="box-none"
        >
          {toasts.map((item) => (
            <ToastCard
              key={item.id}
              item={item}
              onDismiss={dismiss}
              isDesktop={isDesktop}
            />
          ))}
        </View>
      )}

      <ConfirmModal
        options={confirmOptions}
        onClose={() => setConfirmOptions(null)}
      />
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 99999,
    pointerEvents: 'box-none',
  },
  containerMobile: {
    top: Platform.OS === 'ios' ? 46 : 12,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  containerDesktop: {
    top: 16,
    right: 20,
    maxWidth: 360,
    width: '100%',
    alignItems: 'flex-end',
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingVertical: 7,
    paddingLeft: 9,
    paddingRight: 7,
    gap: 9,
    ...Shadows.tactile2,
  },
  toastCardMobile: {
    alignSelf: 'center',
    maxWidth: 344,
    minWidth: 210,
  },
  toastCardDesktop: {
    alignSelf: 'flex-end',
    maxWidth: 360,
    minWidth: 220,
  },
  statusBadge: {
    width: 22,
    height: 22,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textContainer: {
    flexShrink: 1,
    minWidth: 0,
    gap: 1,
  },
  toastTitle: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: -0.15,
    lineHeight: 15,
  },
  toastMessage: {
    fontFamily: Fonts.body,
    fontSize: 11,
    lineHeight: 14,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: Radius.xs,
    borderWidth: 1,
    flexShrink: 0,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  actionButtonText: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    fontWeight: '700',
  },
  closeDivider: {
    width: 1,
    height: 14,
    marginLeft: 2,
    flexShrink: 0,
  },
  closeButton: {
    width: 20,
    height: 20,
    borderRadius: Radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  confirmBox: {
    borderRadius: Radius.lg,
    padding: Spacing.md + 2,
    maxWidth: 400,
    width: '100%',
    borderWidth: 1,
    ...Shadows.dialog,
  },
  confirmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 10,
  },
  confirmIconRing: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmHeaderTexts: {
    flex: 1,
  },
  confirmTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  confirmMessage: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  confirmActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 38,
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  cancelBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 1,
    minHeight: 38,
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  confirmBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    fontWeight: '700',
  },
});
