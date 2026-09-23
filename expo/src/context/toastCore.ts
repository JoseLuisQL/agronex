// expo/src/context/toastCore.ts
// Núcleo agnóstico del Sistema Profesional de Toast y Confirmaciones
// Operable en cualquier entorno JS/TS (React Native, Web, Node, Bun Test Runner)

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastOptions {
  id?: string;
  type?: ToastType;
  title?: string;
  message: string;
  duration?: number; // en ms (0 para permanente)
  action?: ToastAction;
  onDismiss?: () => void;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration: number;
  action?: ToastAction;
  onDismiss?: () => void;
  createdAt: number;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'primary' | 'danger' | 'warning';
  iconName?: string;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

export interface ToastContextValue {
  toasts: ToastItem[];
  show: (options: ToastOptions | string) => string;
  success: (titleOrMessage: string, messageOrOptions?: string | Partial<ToastOptions>, extraOptions?: Partial<ToastOptions>) => string;
  error: (titleOrMessage: string, messageOrOptions?: string | Partial<ToastOptions>, extraOptions?: Partial<ToastOptions>) => string;
  warning: (titleOrMessage: string, messageOrOptions?: string | Partial<ToastOptions>, extraOptions?: Partial<ToastOptions>) => string;
  info: (titleOrMessage: string, messageOrOptions?: string | Partial<ToastOptions>, extraOptions?: Partial<ToastOptions>) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
  confirm: (options: ConfirmDialogOptions) => void;
}

// Registro global para llamadas imperativas fuera de componentes React
let globalToastHandler: ToastContextValue | null = null;

export function __setMockToastHandler(handler: ToastContextValue | null) {
  globalToastHandler = handler;
}

export function __getGlobalToastHandler(): ToastContextValue | null {
  return globalToastHandler;
}

export const toast = {
  show: (options: ToastOptions | string): string => {
    if (globalToastHandler) return globalToastHandler.show(options);
    return 'fallback';
  },
  success: (titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, opts?: Partial<ToastOptions>): string => {
    if (globalToastHandler) return globalToastHandler.success(titleOrMsg, msgOrOpts, opts);
    return 'fallback';
  },
  error: (titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, opts?: Partial<ToastOptions>): string => {
    if (globalToastHandler) return globalToastHandler.error(titleOrMsg, msgOrOpts, opts);
    return 'fallback';
  },
  warning: (titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, opts?: Partial<ToastOptions>): string => {
    if (globalToastHandler) return globalToastHandler.warning(titleOrMsg, msgOrOpts, opts);
    return 'fallback';
  },
  info: (titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, opts?: Partial<ToastOptions>): string => {
    if (globalToastHandler) return globalToastHandler.info(titleOrMsg, msgOrOpts, opts);
    return 'fallback';
  },
  dismiss: (id: string) => {
    globalToastHandler?.dismiss(id);
  },
  dismissAll: () => {
    globalToastHandler?.dismissAll();
  },
  confirm: (options: ConfirmDialogOptions) => {
    if (globalToastHandler) {
      globalToastHandler.confirm(options);
    } else {
      // Fallback para entornos no montados o tests
      options.onConfirm();
    }
  },
};
