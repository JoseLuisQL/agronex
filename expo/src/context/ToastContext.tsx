// expo/src/context/ToastContext.tsx
// Sistema Profesional de Notificaciones Toast y Diálogos de Confirmación
// Andean Agritech Field OS - Cumplimiento Estricto de Cero Emojis y Accesibilidad WCAG AA

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  ReactNode,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  useWindowDimensions,
  Platform,
  Modal,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Spacing, Radius } from '../theme/tokens';
import {
  ToastType,
  ToastAction,
  ToastOptions,
  ToastItem,
  ConfirmDialogOptions,
  ToastContextValue,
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

// Configuración de estilo e iconografía profesional por tipo semántico
interface TypeConfig {
  icon: keyof typeof MaterialIcons.glyphMap;
  color: string;
  borderColor: string;
  backgroundColor: string;
  iconBg: string;
  iconBorder: string;
  badgeLabel: string;
  progressTrackBg: string;
}

const TYPE_CONFIGS: Record<ToastType, TypeConfig> = {
  success: {
    icon: 'check-circle',
    color: Colors.primary,
    borderColor: '#C6E7CE',
    backgroundColor: '#FFFFFF',
    iconBg: '#EBF9EF',
    iconBorder: '#BCEBC6',
    badgeLabel: 'Éxito',
    progressTrackBg: '#EAF7EE',
  },
  error: {
    icon: 'error-outline',
    color: Colors.error,
    borderColor: '#F8B4B4',
    backgroundColor: '#FFFFFF',
    iconBg: '#FEF2F2',
    iconBorder: '#FECACA',
    badgeLabel: 'Atención',
    progressTrackBg: '#FEE2E2',
  },
  warning: {
    icon: 'warning-amber',
    color: Colors.warning,
    borderColor: '#FDE68A',
    backgroundColor: '#FFFFFF',
    iconBg: '#FFFBEB',
    iconBorder: '#FDE68A',
    badgeLabel: 'Aviso',
    progressTrackBg: '#FEF3C7',
  },
  info: {
    icon: 'info-outline',
    color: Colors.info,
    borderColor: '#BAE6FD',
    backgroundColor: '#FFFFFF',
    iconBg: '#F0F9FF',
    iconBorder: '#BAE6FD',
    badgeLabel: 'Sistema',
    progressTrackBg: '#E0F2FE',
  },
};

// Componente de Ítem Individual de Toast con Micro-Progreso y Animación Fluida
function ToastCard({
  item,
  onDismiss,
  isDesktop,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
  isDesktop: boolean;
}) {
  const config = TYPE_CONFIGS[item.type];
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(isDesktop ? -16 : -20)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animación de entrada suave
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.spring(translateYAnim, {
        toValue: 0,
        tension: 80,
        friction: 10,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();

    // Barra de cuenta regresiva y auto-dismiss
    if (item.duration > 0) {
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: item.duration,
        useNativeDriver: false,
      }).start();

      const timer = setTimeout(() => {
        handleDismiss();
      }, item.duration);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateYAnim, {
        toValue: isDesktop ? -10 : -14,
        duration: 180,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      onDismiss(item.id);
      item.onDismiss?.();
    });
  };

  return (
    <Animated.View
      style={[
        styles.toastCard,
        isDesktop ? styles.toastCardDesktop : styles.toastCardMobile,
        {
          opacity: opacityAnim,
          transform: [{ translateY: translateYAnim }],
        },
      ]}
    >
      <View style={styles.toastInnerContent}>
        {/* Contenedor Squircle con Micro-Borde */}
        <View style={[styles.iconWrapper, { backgroundColor: config.iconBg, borderColor: config.iconBorder }]}>
          <MaterialIcons name={config.icon} size={18} color={config.color} />
        </View>

        {/* Textos y Badges del Toast */}
        <View style={styles.textContainer}>
          <View style={styles.toastHeaderRow}>
            <View style={[styles.categoryBadge, { backgroundColor: config.iconBg, borderColor: config.iconBorder }]}>
              <Text style={[styles.categoryBadgeText, { color: config.color }]}>
                {config.badgeLabel}
              </Text>
            </View>
            {item.title ? (
              <Text style={styles.toastTitle} numberOfLines={1}>
                {item.title}
              </Text>
            ) : null}
          </View>
          <Text style={styles.toastMessage}>{item.message}</Text>

          {/* Botón de Acción Opcional */}
          {item.action ? (
            <TouchableOpacity
              onPress={() => {
                item.action?.onPress();
                handleDismiss();
              }}
              style={styles.actionButton}
              activeOpacity={0.7}
            >
              <Text style={[styles.actionButtonText, { color: config.color }]}>
                {item.action.label}
              </Text>
              <MaterialIcons name="arrow-forward" size={12} color={config.color} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Botón de Cierre Minimalista */}
        <TouchableOpacity
          onPress={handleDismiss}
          style={styles.closeButton}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Cerrar notificación"
          activeOpacity={0.6}
        >
          <MaterialIcons name="close" size={14} color="#6F7A6F" />
        </TouchableOpacity>
      </View>

      {/* Indicador de Progreso Visual */}
      {item.duration > 0 && (
        <View style={[styles.progressBarTrack, { backgroundColor: config.progressTrackBg }]}>
          <Animated.View
            style={[
              styles.progressBarFill,
              {
                backgroundColor: config.color,
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
      )}
    </Animated.View>
  );
}

// Diálogo de Confirmación Profesional Institucional
function ConfirmModal({
  options,
  onClose,
}: {
  options: ConfirmDialogOptions | null;
  onClose: () => void;
}) {
  if (!options) return null;

  const isDanger = options.variant === 'danger';
  const icon = (options.iconName as keyof typeof MaterialIcons.glyphMap) || (isDanger ? 'warning' : 'help-outline');
  const iconColor = isDanger ? Colors.error : Colors.primary;
  const iconBg = isDanger ? '#FEF2F2' : '#EBF9EF';
  const iconBorder = isDanger ? '#FECACA' : '#BCEBC6';
  const confirmBtnBg = isDanger ? Colors.error : Colors.primary;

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
      <View style={styles.modalBackdrop}>
        <View style={styles.confirmBox}>
          {/* Encabezado con Anillo Iconográfico */}
          <View style={styles.confirmHeader}>
            <View style={[styles.confirmIconRing, { backgroundColor: iconBg, borderColor: iconBorder }]}>
              <MaterialIcons name={icon} size={22} color={iconColor} />
            </View>
            <View style={styles.confirmHeaderTexts}>
              <Text style={styles.confirmSubtitle}>
                {isDanger ? 'ACCIÓN CRÍTICA' : 'CONFIRMACIÓN INSTITUCIONAL'}
              </Text>
              <Text style={styles.confirmTitle}>{options.title}</Text>
            </View>
          </View>

          {/* Mensaje Descriptivo */}
          <Text style={styles.confirmMessage}>{options.message}</Text>

          {/* Botones de Decisión */}
          <View style={styles.confirmActionsRow}>
            <TouchableOpacity
              onPress={handleCancel}
              style={styles.cancelBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelBtnText}>{options.cancelText || 'Cancelar'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleConfirm}
              style={[styles.confirmBtn, { backgroundColor: confirmBtnBg }]}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmBtnText}>{options.confirmText || 'Confirmar'}</Text>
            </TouchableOpacity>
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
    const id = (typeof options === 'object' && options.id) || `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const normalized: ToastItem =
      typeof options === 'string'
        ? {
            id,
            type: 'info',
            message: options,
            duration: 3500,
            createdAt: Date.now(),
          }
        : {
            id,
            type: options.type || 'info',
            title: options.title,
            message: options.message,
            duration: options.duration !== undefined ? options.duration : options.type === 'error' ? 5000 : 3500,
            action: options.action,
            onDismiss: options.onDismiss,
            createdAt: Date.now(),
          };

    setToasts((prev) => {
      // Máximo 3 toasts concurrentes para evitar sobrecarga en pantalla
      const trimmed = prev.length >= 3 ? prev.slice(prev.length - 2) : prev;
      return [...trimmed, normalized];
    });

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
    (titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, extra?: Partial<ToastOptions>) => {
      return show(normalizeParams('success', titleOrMsg, msgOrOpts, extra));
    },
    [show]
  );

  const error = useCallback(
    (titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, extra?: Partial<ToastOptions>) => {
      return show(normalizeParams('error', titleOrMsg, msgOrOpts, extra));
    },
    [show]
  );

  const warning = useCallback(
    (titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, extra?: Partial<ToastOptions>) => {
      return show(normalizeParams('warning', titleOrMsg, msgOrOpts, extra));
    },
    [show]
  );

  const info = useCallback(
    (titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, extra?: Partial<ToastOptions>) => {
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

  // Registrar handler global para que llamadas estáticas o en callbacks funcionen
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

      {/* Contenedor Flotante de Toasts */}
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

      {/* Modal de Confirmación Institucional */}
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
    gap: 10,
    pointerEvents: 'box-none',
  },
  containerMobile: {
    top: Platform.OS === 'ios' ? 48 : 20,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  containerDesktop: {
    top: 24,
    right: 24,
    maxWidth: 420,
    width: '100%',
    alignItems: 'flex-end',
  },
  toastCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 10px 30px -5px rgba(6, 32, 17, 0.12), 0 4px 10px -2px rgba(6, 32, 17, 0.05)',
      } as any,
      default: {
        shadowColor: '#062011',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 8,
      },
    }),
  },
  toastCardMobile: {
    width: '100%',
    maxWidth: 420,
  },
  toastCardDesktop: {
    width: 390,
  },
  toastInnerContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 12,
    paddingRight: 10,
  },
  iconWrapper: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  textContainer: {
    flex: 1,
    paddingRight: 6,
  },
  toastHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
    flexWrap: 'wrap',
  },
  categoryBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 1,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  toastTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#062011',
    letterSpacing: -0.2,
    lineHeight: 18,
    flexShrink: 1,
  },
  toastMessage: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#3F4940',
    lineHeight: 18,
  },
  actionButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#F0F5F1',
    borderWidth: 1,
    borderColor: '#D7E3D9',
  },
  actionButtonText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  closeButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F7F5',
    marginLeft: 4,
    marginTop: 1,
  },
  progressBarTrack: {
    height: 2.5,
    width: '100%',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
  },

  // Modal de Confirmación Moderno
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 32, 17, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    ...Platform.select({
      web: {
        backdropFilter: 'blur(8px)',
      } as any,
    }),
  },
  confirmBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    maxWidth: 440,
    width: '100%',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      web: {
        boxShadow: '0 20px 40px -10px rgba(6, 32, 17, 0.35)',
      } as any,
      default: {
        shadowColor: '#062011',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 12,
      },
    }),
  },
  confirmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  confirmIconRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  confirmHeaderTexts: {
    flex: 1,
  },
  confirmSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: '#6F7A6F',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#062011',
    letterSpacing: -0.3,
  },
  confirmMessage: {
    fontSize: 13.5,
    color: '#3F4940',
    lineHeight: 20,
    marginBottom: 20,
  },
  confirmActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5CF',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#3F4940',
  },
  confirmBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
      } as any,
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 3,
      },
    }),
  },
  confirmBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
