// tests/auth_rbac_session.test.ts
// Verificación del Sistema de Sesión Persistente, Login y Control de Acceso por Roles (RBAC)

import { describe, expect, it, beforeEach } from 'bun:test';
import {
  saveAuthSession,
  loadAuthSession,
  clearAuthSession,
  setCustomStorage,
  AUTH_SESSION_STORAGE_KEY,
} from '../expo/src/sync/outbox';
import type { User } from '../packages/contracts/src';

class MockAsyncStorage {
  private store = new Map<string, string>();
  async getItem(key: string) { return this.store.get(key) || null; }
  async setItem(key: string, val: string) { this.store.set(key, val); }
  async removeItem(key: string) { this.store.delete(key); }
  clear() { this.store.clear(); }
}

describe('Módulo de Autenticación y Sesión Persistente (Offline-First RBAC)', () => {
  let mockStorage: MockAsyncStorage;

  const dummyProducerUser: User = {
    id: 'prod-001',
    dni: '20000002',
    name: 'Don Fortunato Quispe',
    role: 'productor',
    createdAt: new Date().toISOString(),
  };

  const dummyAdminUser: User = {
    id: 'admin-001',
    dni: '10000001',
    name: 'Ing. Administrador Agrícola',
    role: 'admin',
    createdAt: new Date().toISOString(),
  };

  beforeEach(() => {
    mockStorage = new MockAsyncStorage();
    setCustomStorage(mockStorage);
  });

  it('1. Debe guardar y recuperar la sesión del usuario productor en AsyncStorage', async () => {
    await saveAuthSession(dummyProducerUser, 'token_productor_xyz');

    const raw = await mockStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.user.dni).toBe('20000002');
    expect(parsed.user.role).toBe('productor');
    expect(parsed.token).toBe('token_productor_xyz');

    const restored = await loadAuthSession();
    expect(restored).not.toBeNull();
    expect(restored?.user.dni).toBe('20000002');
    expect(restored?.user.role).toBe('productor');
    expect(restored?.user.name).toBe('Don Fortunato Quispe');
    expect(restored?.token).toBe('token_productor_xyz');
  });

  it('2. Debe purgar la sesión de AsyncStorage al ejecutar clearAuthSession (Logout)', async () => {
    await saveAuthSession(dummyProducerUser, 'token_abc');
    let session = await loadAuthSession();
    expect(session).not.toBeNull();

    await clearAuthSession();
    session = await loadAuthSession();
    expect(session).toBeNull();

    const raw = await mockStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    expect(raw).toBeNull();
  });

  it('3. Debe preservar la distinción estricta de roles RBAC entre productor y admin', async () => {
    // Caso 1: Productor
    await saveAuthSession(dummyProducerUser, 'token_p');
    let session = await loadAuthSession();
    expect(session?.user.role).toBe('productor');
    expect(session?.user.role).not.toBe('admin');

    // Despacho de ruta canónica según el rol:
    const getTargetRoute = (user: User | null) => {
      if (!user) return '/(auth)/login';
      if (user.role === 'admin') return '/(admin)';
      if (user.role === 'productor') return '/(productor)';
      return '/(auth)/login';
    };

    expect(getTargetRoute(session!.user)).toBe('/(productor)');

    // Caso 2: Administrador
    await saveAuthSession(dummyAdminUser, 'token_a');
    session = await loadAuthSession();
    expect(session?.user.role).toBe('admin');
    expect(getTargetRoute(session!.user)).toBe('/(admin)');
  });

  it('4. Simula recarga de página: La sesión persistida restaura el rol y evita saltos al panel de admin', async () => {
    // Un productor inicia sesión
    await saveAuthSession(dummyProducerUser, 'session_jwt_20000002');

    // Se simula la recarga del navegador (estado en memoria se pierde y se hidrata desde AsyncStorage)
    const hydratedSession = await loadAuthSession();
    expect(hydratedSession).not.toBeNull();
    expect(hydratedSession?.user.role).toBe('productor');

    // Guardián del layout de admin:
    // Si un usuario con rol productor intenta entrar a (admin), el guardián debe rechazarlo
    const canAccessAdmin = hydratedSession?.user.role === 'admin';
    const canAccessProductor = hydratedSession?.user.role === 'productor';

    expect(canAccessAdmin).toBe(false);
    expect(canAccessProductor).toBe(true);
  });
});
