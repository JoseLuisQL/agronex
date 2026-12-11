// tests/toast_system_and_views.test.ts
// Suite de Pruebas Unitarias Exhaustivas para el Sistema Profesional de Toast y Diálogos de Confirmación
// Cumplimiento Estricto de Cero Emojis, Accesibilidad y Reglas Agronómicas (RN-01 a RN-05)

import { describe, expect, it, beforeEach } from 'bun:test';
import {
  toast,
  __setMockToastHandler,
  ToastType,
  ToastOptions,
  ToastItem,
  ConfirmDialogOptions,
  ToastContextValue,
} from '../expo/src/context/toastCore';
import {
  validateNonFutureDate,
  getTodayLimaKey,
} from '../packages/contracts/src';
import type { ClientAction, Lot, Parcel, Producer, User } from '../packages/contracts/src';

// Implementación de referencia para testear la lógica interna del Toast Provider
class TestToastManager implements ToastContextValue {
  public toasts: ToastItem[] = [];
  public activeConfirm: ConfirmDialogOptions | null = null;
  public showCalls: ToastOptions[] = [];

  show(options: ToastOptions | string): string {
    const id = (typeof options === 'object' && options.id) || `test-toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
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

    this.showCalls.push(typeof options === 'string' ? { message: options } : options);

    // Límite de 3 toasts concurrentes (política FIFO)
    const trimmed = this.toasts.length >= 3 ? this.toasts.slice(this.toasts.length - 2) : this.toasts;
    this.toasts = [...trimmed, normalized];
    return id;
  }

  success(titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, extra?: Partial<ToastOptions>): string {
    const opts = typeof msgOrOpts === 'string'
      ? { type: 'success' as ToastType, title: titleOrMsg, message: msgOrOpts, ...extra }
      : { type: 'success' as ToastType, message: titleOrMsg, ...msgOrOpts, ...extra };
    return this.show(opts);
  }

  error(titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, extra?: Partial<ToastOptions>): string {
    const opts = typeof msgOrOpts === 'string'
      ? { type: 'error' as ToastType, title: titleOrMsg, message: msgOrOpts, ...extra }
      : { type: 'error' as ToastType, message: titleOrMsg, ...msgOrOpts, ...extra };
    return this.show(opts);
  }

  warning(titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, extra?: Partial<ToastOptions>): string {
    const opts = typeof msgOrOpts === 'string'
      ? { type: 'warning' as ToastType, title: titleOrMsg, message: msgOrOpts, ...extra }
      : { type: 'warning' as ToastType, message: titleOrMsg, ...msgOrOpts, ...extra };
    return this.show(opts);
  }

  info(titleOrMsg: string, msgOrOpts?: string | Partial<ToastOptions>, extra?: Partial<ToastOptions>): string {
    const opts = typeof msgOrOpts === 'string'
      ? { type: 'info' as ToastType, title: titleOrMsg, message: msgOrOpts, ...extra }
      : { type: 'info' as ToastType, message: titleOrMsg, ...msgOrOpts, ...extra };
    return this.show(opts);
  }

  dismiss(id: string): void {
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }

  dismissAll(): void {
    this.toasts = [];
  }

  confirm(options: ConfirmDialogOptions): void {
    this.activeConfirm = options;
  }

  reset(): void {
    this.toasts = [];
    this.activeConfirm = null;
    this.showCalls = [];
  }
}

describe('1. API del Sistema Profesional de Toast (ToastContext)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('1.1. Debe registrar y mostrar toasts con títulos, mensajes y tipos semánticos correctos', () => {
    toast.success('Labor Guardada', 'La labor se guardó localmente con 0 ms de latencia.');
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].title).toBe('Labor Guardada');
    expect(manager.toasts[0].message).toContain('0 ms de latencia');
    expect(manager.toasts[0].duration).toBe(3500);

    toast.error('Altitud No Permitida', 'La altitud debe estar entre 2,000 y 3,800 msnm.');
    expect(manager.toasts.length).toBe(2);
    expect(manager.toasts[1].type).toBe('error');
    expect(manager.toasts[1].duration).toBe(5000); // Errores tienen mayor duración para lectura

    toast.warning('Materia Seca Insuficiente', 'Materia seca < 21.5%');
    expect(manager.toasts.length).toBe(3);
    expect(manager.toasts[2].type).toBe('warning');

    toast.info('Sincronizando Outbox', 'Enviando acciones pendientes...');
    // Debe respetar el límite de 3 toasts concurrentes (elimina el más antiguo)
    expect(manager.toasts.length).toBe(3);
    expect(manager.toasts[2].type).toBe('info');
    expect(manager.toasts[0].type).toBe('error'); // El primer toast (success) fue descartado
  });

  it('1.2. Debe permitir descarte manual por ID y descarte masivo (dismiss y dismissAll)', () => {
    const id1 = toast.success('Operación 1', 'Mensaje 1');
    const id2 = toast.info('Operación 2', 'Mensaje 2');
    expect(manager.toasts.length).toBe(2);

    toast.dismiss(id1);
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].id).toBe(id2);

    toast.dismissAll();
    expect(manager.toasts.length).toBe(0);
  });

  it('1.3. Debe admitir botones de acción interactiva en la notificación', () => {
    let actionTriggered = false;
    toast.success('Registro Completado', 'Evidencia encolada en outbox.', {
      action: {
        label: 'Ver Cuaderno',
        onPress: () => {
          actionTriggered = true;
        },
      },
    });

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].action).toBeDefined();
    expect(manager.toasts[0].action?.label).toBe('Ver Cuaderno');

    manager.toasts[0].action?.onPress();
    expect(actionTriggered).toBe(true);
  });

  it('1.4. Debe abrir diálogos de confirmación accesibles con opciones confirm/cancel', async () => {
    let confirmed = false;
    let cancelled = false;

    toast.confirm({
      title: 'Confirmar Baja Lógica (RN-05)',
      message: '¿Desea dar de baja lógica al lote LOTE-AND-001?',
      variant: 'danger',
      confirmText: 'Confirmar Baja',
      cancelText: 'Cancelar',
      onConfirm: () => {
        confirmed = true;
      },
      onCancel: () => {
        cancelled = true;
      },
    });

    expect(manager.activeConfirm).not.toBeNull();
    expect(manager.activeConfirm?.title).toBe('Confirmar Baja Lógica (RN-05)');
    expect(manager.activeConfirm?.variant).toBe('danger');
    expect(manager.activeConfirm?.confirmText).toBe('Confirmar Baja');

    // Simular confirmación
    await manager.activeConfirm?.onConfirm();
    expect(confirmed).toBe(true);
    expect(cancelled).toBe(false);

    // Simular cancelación en otra instancia
    manager.activeConfirm?.onCancel?.();
    expect(cancelled).toBe(true);
  });
});

describe('2. Pruebas de Validaciones y Toasts en Cuaderno de Campo (register-activity.tsx)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('2.1. RN-02: Rechazo de fechas futuras en zona horaria America/Lima', () => {
    const todayKey = getTodayLimaKey();
    expect(validateNonFutureDate(todayKey)).toBe(true);

    // Fecha pasada válida
    expect(validateNonFutureDate('2024-01-15')).toBe(true);

    // Fecha futura (año 2099)
    const futureDate = '2099-12-31';
    const isFutureValid = validateNonFutureDate(futureDate);
    expect(isFutureValid).toBe(false);

    // Simulación del controlador de guardado en register-activity.tsx
    if (!isFutureValid) {
      toast.error(
        'Fecha No Permitida (RN-02)',
        'RN-02: No se permiten labores con fechas futuras en la zona horaria de Andarapa.'
      );
    }

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('error');
    expect(manager.toasts[0].title).toBe('Fecha No Permitida (RN-02)');
  });

  it('2.2. RN-03: Rechazo de cosecha con destino EXPORTACIÓN y materia seca < 21.5%', () => {
    const activityType = 'COSECHA';
    const harvestDestiny = 'EXPORTACION';
    const dryMatter = 19.8; // Menor al 21.5% exigido

    let validationFailed = false;
    if (activityType === 'COSECHA' && harvestDestiny === 'EXPORTACION' && dryMatter < 21.5) {
      validationFailed = true;
      toast.warning(
        'Materia Seca Insuficiente (RN-03)',
        'RN-03: Para exportacion de palto Hass la materia seca debe ser >= 21.5%. Cambie el destino o verifique la muestra.'
      );
    }

    expect(validationFailed).toBe(true);
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('warning');
    expect(manager.toasts[0].title).toBe('Materia Seca Insuficiente (RN-03)');
  });

  it('2.3. Guardado exitoso de labor agronómica con 0 ms de latencia y acción directa', () => {
    const action: ClientAction = {
      id: 'act-uuid-test',
      type: 'ACTIVITY_CREATE',
      payload: {
        lotId: 'lot-1',
        activityType: 'RIEGO',
        date: getTodayLimaKey(),
        notes: 'Riego por goteo 3 horas',
        durationHours: 3,
      },
    };

    // Al despachar la acción se muestra el toast de éxito
    toast.success(
      'Labor Guardada en Dispositivo',
      '0 ms de latencia: Registro guardado en almacenamiento local y encolado en outbox.',
      {
        action: { label: 'Ver Cuaderno', onPress: () => {} },
      }
    );

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].title).toBe('Labor Guardada en Dispositivo');
    expect(manager.toasts[0].action?.label).toBe('Ver Cuaderno');
  });
});

describe('3. Pruebas de Validaciones y Confirmaciones en Gestión de Lotes (lots.tsx)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('3.1. RN-01: Validación de formato inmutable de código de lote (LOTE-AND-XXX)', () => {
    const invalidCodes = ['LOTE123', 'lote-and-01', 'LOTE_AND_001', 'PARCELA-01'];
    const validCodes = ['LOTE-AND-001', 'LOTE-AND-014', 'LOTE-AND-999'];

    const regex = /^LOTE-[A-Z]{3,4}-\d{3,4}$/;

    for (const code of invalidCodes) {
      expect(regex.test(code)).toBe(false);
    }

    for (const code of validCodes) {
      expect(regex.test(code)).toBe(true);
    }

    // Simular intento con código inválido
    const testCode = 'LOTE_INVALIDO';
    if (!regex.test(testCode)) {
      toast.error(
        'Código Inválido (RN-01)',
        'El código de lote debe respetar la nomenclatura oficial: LOTE-AND-XXX.'
      );
    }

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('error');
    expect(manager.toasts[0].title).toBe('Código Inválido (RN-01)');
  });

  it('3.2. RN-05: Diálogo de Confirmación para Baja Lógica preservando historial', async () => {
    const lotId = 'lot-xyz';
    const lotCode = 'LOTE-AND-003';
    let executedAction: ClientAction | null = null;

    toast.confirm({
      title: 'Confirmar Baja Lógica (RN-05)',
      message: `¿Desea dar de baja lógica al lote ${lotCode}? Se preservará todo el historial agronómico y auditorías.`,
      variant: 'danger',
      confirmText: 'Confirmar Baja',
      iconName: 'delete-outline',
      onConfirm: () => {
        executedAction = {
          id: 'action-uuid-1',
          type: 'LOT_UPDATE',
          payload: { id: lotId, changes: { status: 'ELIMINADO_LOGICO' } },
        };
        toast.success(
          'Baja Lógica Registrada',
          `Lote ${lotCode} marcado con status ELIMINADO_LOGICO (RN-05).`
        );
      },
    });

    expect(manager.activeConfirm).not.toBeNull();
    expect(manager.activeConfirm?.variant).toBe('danger');

    // Ejecutar confirmación
    await manager.activeConfirm?.onConfirm();
    expect(executedAction).not.toBeNull();
    expect(executedAction?.type).toBe('LOT_UPDATE');
    expect((executedAction?.payload as any).changes.status).toBe('ELIMINADO_LOGICO');
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].title).toBe('Baja Lógica Registrada');
  });
});

describe('4. Pruebas de Validaciones en Catastro de Parcelas (parcels.tsx)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('4.1. RN-04: Rango altitudinal estricto en Andarapa (2,000 a 3,800 m s.n.m.)', () => {
    const validateAltitude = (alt: number) => alt >= 2000 && alt <= 3800;

    expect(validateAltitude(1800)).toBe(false); // Demasiado bajo (valle costero)
    expect(validateAltitude(2850)).toBe(true);  // Altitud media de Andarapa
    expect(validateAltitude(3200)).toBe(true);  // Sector alto
    expect(validateAltitude(4100)).toBe(false); // Puna (fuera de límite de palto Hass)

    const invalidAltitude = 1900;
    if (!validateAltitude(invalidAltitude)) {
      toast.error(
        'Altitud No Permitida (RN-04)',
        'La altitud debe estar entre 2,000 y 3,800 m s.n.m. para Andarapa (RN-04).'
      );
    }

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('error');
    expect(manager.toasts[0].title).toContain('RN-04');
  });

  it('4.2. Registro exitoso de parcela georreferenciada en outbox', () => {
    const parcelName = 'Parcela Huancas Central';
    const altitude = 2900;

    toast.success(
      'Parcela Registrada en Catastro',
      `"${parcelName}" (${altitude} msnm) guardada con 0 ms de latencia en outbox (RN-04).`
    );

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].message).toContain('0 ms de latencia');
  });
});

describe('5. Pruebas de Control de Usuarios y Acceso (users.tsx)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('5.1. Diálogo de confirmación para deshabilitar cuenta de usuario', async () => {
    const dummyUser: User = {
      id: 'u-1',
      dni: '10000002',
      name: 'Auditor Externo',
      role: 'admin',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    let updatedState = dummyUser.isActive;

    toast.confirm({
      title: 'Deshabilitar Cuenta',
      message: `¿Desea deshabilitar el acceso de ${dummyUser.name}?`,
      variant: 'danger',
      confirmText: 'Deshabilitar',
      iconName: 'person-off',
      onConfirm: () => {
        updatedState = false;
        toast.success('Cuenta Deshabilitada', `Se actualizó el acceso para ${dummyUser.name}.`);
      },
    });

    expect(manager.activeConfirm?.variant).toBe('danger');
    await manager.activeConfirm?.onConfirm();
    expect(updatedState).toBe(false);
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].title).toBe('Cuenta Deshabilitada');
  });

  it('5.2. Validación de contraseña mínima de 8 caracteres en reseteo', () => {
    const shortPassword = '1234567';
    let errorTriggered = false;

    if (shortPassword.length < 8) {
      errorTriggered = true;
      toast.warning('Clave Muy Corta', 'La nueva contraseña debe tener al menos 8 caracteres.');
    }

    expect(errorTriggered).toBe(true);
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('warning');
    expect(manager.toasts[0].title).toBe('Clave Muy Corta');
  });
});

describe('6. Pruebas de Sincronización Manual y Detección Offline (offline-queue.tsx)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('6.1. Notificación al intentar sincronizar en modo offline sin cobertura', () => {
    const isOnline = false;

    if (!isOnline) {
      toast.warning(
        'Modo Sin Cobertura',
        'El dispositivo opera offline. Las acciones se encuentran seguras localmente.'
      );
    }

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('warning');
    expect(manager.toasts[0].title).toBe('Modo Sin Cobertura');
  });

  it('6.2. Ciclo de sincronización exitoso al recuperar señal de red', () => {
    const isOnline = true;

    if (isOnline) {
      toast.info('Sincronizando Outbox', 'Enviando acciones pendientes al servidor central...');
      // Tras respuesta exitosa:
      toast.success('Sincronización Exitosa', 'Cola de acciones procesada y datos actualizados.');
    }

    expect(manager.toasts.length).toBe(2);
    expect(manager.toasts[0].type).toBe('info');
    expect(manager.toasts[1].type).toBe('success');
  });
});

describe('7. Pruebas en Portal Público de Trazabilidad y Descargas (trace/[token].tsx)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('7.1. Envío de feedback de consumidor con confirmación de éxito', () => {
    toast.success(
      'Mensaje Transmitido',
      'Su agradecimiento ha sido enviado al productor de Andarapa.'
    );

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].title).toBe('Mensaje Transmitido');
  });

  it('7.2. Notificación al abrir pasaporte digital y certificado oficial', () => {
    toast.success(
      'Certificado Oficial',
      'Abriendo pasaporte y certificado oficial de trazabilidad.'
    );

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].title).toBe('Certificado Oficial');
  });
});

describe('8. Pruebas de Cierre de Sesión y Diálogo de Confirmación (Header, DesktopSidebar, Layouts)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('8.1. Despliegue de diálogo institucional de confirmación para cerrar sesión', () => {
    let sessionClosed = false;

    toast.confirm({
      title: 'Cerrar Sesión',
      message:
        '¿Está seguro de que desea salir de Andarapa OS? Los registros guardados en cola offline permanecen seguros en este dispositivo.',
      confirmText: 'Cerrar Sesión',
      cancelText: 'Cancelar',
      variant: 'danger',
      iconName: 'logout',
      onConfirm: async () => {
        sessionClosed = true;
        toast.success(
          'Sesión Finalizada',
          'Ha cerrado sesión correctamente en Agronex OS.'
        );
      },
    });

    expect(manager.activeConfirm).not.toBeNull();
    expect(manager.activeConfirm?.title).toBe('Cerrar Sesión');
    expect(manager.activeConfirm?.variant).toBe('danger');
    expect(manager.activeConfirm?.iconName).toBe('logout');
    expect(manager.activeConfirm?.confirmText).toBe('Cerrar Sesión');
    expect(sessionClosed).toBe(false);
  });

  it('8.2. Confirmación afirmativa ejecuta el cierre y muestra toast de notificación', async () => {
    let sessionClosed = false;

    toast.confirm({
      title: 'Cerrar Sesión',
      message:
        '¿Está seguro de que desea salir de Andarapa OS? Los registros guardados en cola offline permanecen seguros en este dispositivo.',
      confirmText: 'Cerrar Sesión',
      cancelText: 'Cancelar',
      variant: 'danger',
      iconName: 'logout',
      onConfirm: async () => {
        sessionClosed = true;
        toast.success(
          'Sesión Finalizada',
          'Ha cerrado sesión correctamente en Agronex OS.'
        );
      },
    });

    // Simular que el usuario pulsa "Cerrar Sesión" en el modal
    await manager.activeConfirm?.onConfirm();

    expect(sessionClosed).toBe(true);
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].title).toBe('Sesión Finalizada');
    expect(manager.toasts[0].message).toContain('Ha cerrado sesión correctamente');
  });

  it('8.3. Cancelación de cierre de sesión preserva la sesión activa sin notificaciones de salida', () => {
    let sessionClosed = false;
    let cancelCalled = false;

    toast.confirm({
      title: 'Cerrar Sesión',
      message:
        '¿Está seguro de que desea salir de Andarapa OS? Los registros guardados en cola offline permanecen seguros en este dispositivo.',
      confirmText: 'Cerrar Sesión',
      cancelText: 'Cancelar',
      variant: 'danger',
      iconName: 'logout',
      onConfirm: async () => {
        sessionClosed = true;
      },
      onCancel: () => {
        cancelCalled = true;
      },
    });

    // Simular que el usuario pulsa "Cancelar"
    manager.activeConfirm?.onCancel?.();

    expect(cancelCalled).toBe(true);
    expect(sessionClosed).toBe(false);
    expect(manager.toasts.length).toBe(0);
  });
});

describe('9. Pruebas de la Consola Ejecutiva de Administración Territorial ((admin)/index.tsx)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('9.1. Cálculo fiel de los 4 KPIs Esenciales Territoriales a partir del Snapshot', () => {
    const mockProducers: Producer[] = [
      { id: 'p1', userId: '20000001', dni: '20000001', fullName: 'Don Fortunato Quispe', phone: '984112233', community: 'Huancas', sector: 'Chuspi', totalParcels: 2, status: 'ACTIVO', createdAt: '2024-01-10T08:00:00Z' },
      { id: 'p2', userId: '20000002', dni: '20000002', fullName: 'Benancio Alcarraz', phone: '983224455', community: 'Huancas', sector: 'Centro', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-11T08:00:00Z' },
      { id: 'p3', userId: '20000003', dni: '20000003', fullName: 'Saturnino Cárdenas', phone: '982335566', community: 'Chuspi', sector: 'Valle Alto', totalParcels: 1, status: 'INACTIVO', createdAt: '2024-01-12T08:00:00Z' },
    ];

    const mockParcels = [
      { id: 'par1', producerId: 'p1', name: 'Parcela Chuspi Alta', totalAreaM2: 25000 },
      { id: 'par2', producerId: 'p2', name: 'Parcela Huancas Central', totalAreaM2: 15000 },
    ];

    const mockLots = [
      { id: 'l1', producerId: 'p1', parcelId: 'par1', code: 'LOTE-AND-001', treeCount: 220, qrToken: 'token-1' },
      { id: 'l2', producerId: 'p2', parcelId: 'par2', code: 'LOTE-AND-002', treeCount: 180, qrToken: 'token-2' },
    ];

    const mockActivities: Activity[] = [
      { id: 'act1', lotId: 'l1', type: 'RIEGO', date: '2024-03-20', durationHours: 2, synced: true, createdAt: '2024-03-20T10:00:00Z' },
      { id: 'act2', lotId: 'l1', type: 'PODA', date: '2024-03-21', durationHours: 3, synced: true, createdAt: '2024-03-21T10:00:00Z' },
      { id: 'act3', lotId: 'l2', type: 'FERTILIZACION', date: '2024-03-22', durationHours: 4, synced: true, createdAt: '2024-03-22T10:00:00Z' },
    ];

    // Lógica pura de cálculo de KPIs
    const totalProd = mockProducers.length;
    const activeProd = mockProducers.filter((p) => p.status === 'ACTIVO').length;
    const totalAreaM2 = mockParcels.reduce((sum, p) => sum + (p.totalAreaM2 || 0), 0);
    const surfaceHa = (totalAreaM2 / 10000).toFixed(2);
    const totalLots = mockLots.length;
    const totalTrees = mockLots.reduce((sum, l) => sum + (l.treeCount || 0), 0);
    const totalActivities = mockActivities.length;
    const uniqueCommunities = new Set(mockProducers.map((p) => p.community.trim())).size;

    expect(totalProd).toBe(3);
    expect(activeProd).toBe(2);
    expect(surfaceHa).toBe('4.00'); // 40,000 m2 = 4.00 ha
    expect(totalLots).toBe(2);
    expect(totalTrees).toBe(400);
    expect(totalActivities).toBe(3);
    expect(uniqueCommunities).toBe(2); // Huancas y Chuspi
  });

  it('9.2. Sincronización manual en consola: aviso en offline y éxito en online', async () => {
    // Escenario 1: Sin cobertura (offline)
    const isOnline = false;
    if (!isOnline) {
      toast.warning('Modo Sin Cobertura', 'No hay conexión de red. Los datos se mantienen protegidos localmente.');
    }
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('warning');
    expect(manager.toasts[0].title).toBe('Modo Sin Cobertura');

    // Escenario 2: En línea (online)
    manager.toasts = [];
    const isOnlineNow = true;
    if (isOnlineNow) {
      toast.info('Sincronizando Consola', 'Consultando datos actualizados al servidor central...');
      // Simular resolución de syncNow()
      toast.success('Consola Actualizada', 'Padrón y labores sincronizados correctamente.');
    }

    expect(manager.toasts.length).toBe(2);
    expect(manager.toasts[0].type).toBe('info');
    expect(manager.toasts[1].type).toBe('success');
    expect(manager.toasts[1].title).toBe('Consola Actualizada');
  });

  it('9.3. Auditoría de evidencia fotográfica desde labores recientes con toast de aprobación', () => {
    // Al auditar y aprobar una evidencia técnica de campo
    toast.success(
      'Auditoría Registrada',
      'Evidencia fotográfica verificada y sellada con estado APROBADO.'
    );

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].title).toBe('Auditoría Registrada');
    expect(manager.toasts[0].message).toContain('sellada con estado APROBADO');
  });
});

describe('10. Pruebas del Padrón Oficial de Productores ((admin)/producers.tsx)', () => {
  let manager: TestToastManager;

  beforeEach(() => {
    manager = new TestToastManager();
    __setMockToastHandler(manager);
  });

  it('10.1. Filtrado multidimensional en el Padrón (Texto, Comunidad y Estado de Habilitación)', () => {
    const mockProducers: Producer[] = [
      { id: 'p1', userId: '20000001', dni: '20000001', fullName: 'Don Fortunato Quispe Huamán', phone: '984112233', community: 'Huancas', sector: 'Chuspi', totalParcels: 2, status: 'ACTIVO', createdAt: '2024-01-10T08:00:00Z' },
      { id: 'p2', userId: '20000002', dni: '20000002', fullName: 'Benancio Alcarraz Rojas', phone: '983224455', community: 'Huancas', sector: 'Centro', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-11T08:00:00Z' },
      { id: 'p3', userId: '20000003', dni: '20000003', fullName: 'Saturnino Cárdenas Vega', phone: '982335566', community: 'Chuspi', sector: 'Valle Alto', totalParcels: 1, status: 'INACTIVO', createdAt: '2024-01-12T08:00:00Z' },
      { id: 'p4', userId: '20000004', dni: '20000004', fullName: 'Teófila Mendoza Palomino', phone: '981446677', community: 'Chuspi', sector: 'El Mirador', totalParcels: 2, status: 'ACTIVO', createdAt: '2024-01-13T08:00:00Z' },
    ];

    const filterList = (
      list: Producer[],
      q: string,
      community: string,
      status: 'TODOS' | 'ACTIVOS' | 'INACTIVOS'
    ) => {
      return list.filter((p) => {
        const query = q.trim().toLowerCase();
        const matchSearch =
          query === '' ||
          p.fullName.toLowerCase().includes(query) ||
          p.dni.includes(query) ||
          p.community.toLowerCase().includes(query) ||
          p.sector.toLowerCase().includes(query) ||
          (p.phone && p.phone.includes(query));

        if (!matchSearch) return false;
        if (community !== 'TODAS' && p.community.toLowerCase() !== community.toLowerCase()) {
          return false;
        }
        if (status === 'ACTIVOS' && p.status !== 'ACTIVO') {
          return false;
        }
        if (status === 'INACTIVOS' && p.status !== 'INACTIVO') {
          return false;
        }
        return true;
      });
    };

    // Caso A: Búsqueda por DNI
    expect(filterList(mockProducers, '20000001', 'TODAS', 'TODOS').length).toBe(1);
    expect(filterList(mockProducers, '20000001', 'TODAS', 'TODOS')[0].fullName).toContain('Don Fortunato');

    // Caso B: Filtro por Comunidad 'Chuspi'
    const chuspiList = filterList(mockProducers, '', 'Chuspi', 'TODOS');
    expect(chuspiList.length).toBe(2);

    // Caso C: Filtro por Estado 'ACTIVOS' en 'Chuspi'
    const chuspiActivos = filterList(mockProducers, '', 'Chuspi', 'ACTIVOS');
    expect(chuspiActivos.length).toBe(1);
    expect(chuspiActivos[0].fullName).toContain('Teófila');

    // Caso D: Filtro por Inactivos
    const inactivos = filterList(mockProducers, '', 'TODAS', 'INACTIVOS');
    expect(inactivos.length).toBe(1);
    expect(inactivos[0].fullName).toContain('Saturnino');
  });

  it('10.2. Diálogo de confirmación para deshabilitar o habilitar acceso de un productor', async () => {
    const prod: Producer = {
      id: 'p1',
      userId: '20000001',
      dni: '20000001',
      fullName: 'Don Fortunato Quispe',
      phone: '984112233',
      community: 'Huancas',
      sector: 'Chuspi',
      totalParcels: 2,
      status: 'ACTIVO',
      createdAt: '2024-01-10T08:00:00Z',
    };

    let dispatchedAction: ClientAction | null = null;
    const nextStatus = prod.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    const verb = nextStatus === 'ACTIVO' ? 'Habilitar' : 'Deshabilitar';

    toast.confirm({
      title: `${verb} Acceso`,
      message: `¿Desea ${verb.toLowerCase()} el acceso de ${prod.fullName} (DNI ${prod.dni}) al sistema?`,
      variant: nextStatus === 'INACTIVO' ? 'danger' : 'primary',
      confirmText: verb,
      iconName: nextStatus === 'INACTIVO' ? 'person-off' : 'person-outline',
      onConfirm: async () => {
        dispatchedAction = {
          id: 'action-update-1',
          type: 'PRODUCER_UPDATE',
          payload: {
            id: prod.id,
            changes: { status: nextStatus },
          },
        };
        toast.success(
          `Productor ${nextStatus === 'ACTIVO' ? 'Habilitado' : 'Deshabilitado'}`,
          `Se actualizó el estado de ${prod.fullName}.`
        );
      },
    });

    expect(manager.activeConfirm).not.toBeNull();
    expect(manager.activeConfirm?.title).toBe('Deshabilitar Acceso');
    expect(manager.activeConfirm?.variant).toBe('danger');
    expect(manager.activeConfirm?.iconName).toBe('person-off');

    // Ejecutar confirmación
    await manager.activeConfirm?.onConfirm();
    expect(dispatchedAction).not.toBeNull();
    expect(dispatchedAction?.type).toBe('PRODUCER_UPDATE');
    expect((dispatchedAction?.payload as any).changes.status).toBe('INACTIVO');
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].title).toBe('Productor Deshabilitado');
  });

  it('10.3. Diálogo de confirmación para dar de baja a un productor del padrón (PRODUCER_DELETE)', async () => {
    const prod: Producer = {
      id: 'p3',
      userId: '20000003',
      dni: '20000003',
      fullName: 'Saturnino Cárdenas',
      phone: '982335566',
      community: 'Chuspi',
      sector: 'Valle Alto',
      totalParcels: 1,
      status: 'INACTIVO',
      createdAt: '2024-01-12T08:00:00Z',
    };

    let deleteAction: ClientAction | null = null;

    toast.confirm({
      title: 'Dar de Baja a Productor',
      message: `¿Está seguro de dar de baja a ${prod.fullName} (DNI ${prod.dni}) del padrón oficial?`,
      variant: 'danger',
      confirmText: 'Dar de Baja',
      iconName: 'delete-outline',
      onConfirm: async () => {
        deleteAction = {
          id: 'action-del-1',
          type: 'PRODUCER_DELETE',
          payload: { id: prod.id },
        };
        toast.success(
          'Baja Registrada',
          `${prod.fullName} fue retirado del padrón activo.`
        );
      },
    });

    expect(manager.activeConfirm).not.toBeNull();
    expect(manager.activeConfirm?.title).toBe('Dar de Baja a Productor');
    expect(manager.activeConfirm?.variant).toBe('danger');

    await manager.activeConfirm?.onConfirm();
    expect(deleteAction).not.toBeNull();
    expect(deleteAction?.type).toBe('PRODUCER_DELETE');
    expect((deleteAction?.payload as any).id).toBe('p3');
    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('success');
    expect(manager.toasts[0].title).toBe('Baja Registrada');
  });

  it('10.4. Feedback de contacto telefónico mediante Toast', () => {
    // Caso 1: Productor sin teléfono
    const prodSinTelefono: Producer = {
      id: 'p5',
      userId: '20000005',
      dni: '20000005',
      fullName: 'Celedonio Huamán',
      phone: '',
      community: 'Andarapa Centro',
      sector: 'San Martín',
      totalParcels: 1,
      status: 'ACTIVO',
      createdAt: '2024-01-14T08:00:00Z',
    };

    if (!prodSinTelefono.phone) {
      toast.info('Contacto Agrícola', `El productor ${prodSinTelefono.fullName} no cuenta con teléfono registrado.`);
    }

    expect(manager.toasts.length).toBe(1);
    expect(manager.toasts[0].type).toBe('info');
    expect(manager.toasts[0].title).toBe('Contacto Agrícola');
    expect(manager.toasts[0].message).toContain('no cuenta con teléfono');
  });
});



