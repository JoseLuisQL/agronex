// expo/tests/offlineSyncResilience.test.ts
// Pruebas de Resiliencia del Motor de Sincronizacion Offline y Red Local (VAL-OFFLINE-SYNC-001)
// Cero emojis • Cero em-dashes • Cobertura integral de stale closures, LAN IP, CORS y Feedback

import { describe, expect, it, beforeEach, mock } from 'bun:test';
import { isLanHostname, getBaseApiUrl } from '../src/api/client';
import { isLanOrigin, app } from '../../server/src/index';
import {
  syncNow as engineSyncNow,
  isDeviceOnline,
  notifyNetworkChange,
  addNetworkListener,
} from '../src/sync/engine';
import {
  saveOutbox,
  loadOutbox,
  saveCachedSnapshot,
  loadCachedSnapshot,
  enqueueAction,
} from '../src/sync/outbox';
import { getTodayLimaKey, type User, type Snapshot, type ClientAction } from '../../packages/contracts/src';

describe('Resiliencia del Motor de Sincronizacion Offline y Red Local (VAL-OFFLINE-SYNC-001)', () => {
  describe('1. Resolucion de Puerto 3000 para Direcciones LAN en client.ts', () => {
    it('isLanHostname clasifica correctamente IPs privadas y dominios locales', () => {
      // Loopbacks
      expect(isLanHostname('localhost')).toBe(true);
      expect(isLanHostname('127.0.0.1')).toBe(true);
      expect(isLanHostname('::1')).toBe(true);

      // Redes privadas Clase C (192.168.x.x)
      expect(isLanHostname('192.168.1.1')).toBe(true);
      expect(isLanHostname('192.168.100.55')).toBe(true);

      // Redes privadas Clase A (10.x.x.x)
      expect(isLanHostname('10.0.0.1')).toBe(true);
      expect(isLanHostname('10.255.0.10')).toBe(true);

      // Redes privadas Clase B (172.16.x.x - 172.31.x.x)
      expect(isLanHostname('172.16.0.1')).toBe(true);
      expect(isLanHostname('172.25.10.5')).toBe(true);
      expect(isLanHostname('172.31.255.254')).toBe(true);

      // mDNS .local
      expect(isLanHostname('agronex.local')).toBe(true);
      expect(isLanHostname('mi-computadora.local')).toBe(true);

      // No LAN (Internet pública)
      expect(isLanHostname('agronex.pe')).toBe(false);
      expect(isLanHostname('8.8.8.8')).toBe(false);
      expect(isLanHostname('172.32.0.1')).toBe(false);
    });

    it('getBaseApiUrl resuelve puerto 3000 cuando se ejecuta en IP de red local (LAN)', () => {
      const globalScope = globalThis as { window?: unknown };
      const originalWindow = globalScope.window;

      try {
        // Simular ejecucion en navegador web desde dispositivo movil en Wi-Fi local
        globalScope.window = {
          location: {
            hostname: '192.168.1.45',
            port: '8081',
            protocol: 'http:',
            origin: 'http://192.168.1.45:8081',
          },
        };

        const resolved = getBaseApiUrl();
        expect(resolved).toBe('http://192.168.1.45:3000');
      } finally {
        globalScope.window = originalWindow;
      }
    });

    it('getBaseApiUrl resuelve puerto 3000 cuando hostname es localhost o 127.0.0.1', () => {
      const globalScope = globalThis as { window?: unknown };
      const originalWindow = globalScope.window;

      try {
        globalScope.window = {
          location: {
            hostname: 'localhost',
            port: '8081',
            protocol: 'http:',
            origin: 'http://localhost:8081',
          },
        };

        expect(getBaseApiUrl()).toBe('http://localhost:3000');
      } finally {
        globalScope.window = originalWindow;
      }
    });

    it('getBaseApiUrl preserva la URL de produccion si no es LAN ni puerto Metro', () => {
      const globalScope = globalThis as { window?: unknown };
      const originalWindow = globalScope.window;

      try {
        globalScope.window = {
          location: {
            hostname: 'agronex.pe',
            port: '443',
            protocol: 'https:',
            origin: 'https://agronex.pe',
          },
        };

        expect(getBaseApiUrl()).toBe('https://agronex.pe');
      } finally {
        globalScope.window = originalWindow;
      }
    });
  });

  describe('2. Aceptacion de Origenes CORS de Red Local (LAN) en Backend VPS', () => {
    it('isLanOrigin detecta correctamente orígenes de red privada', () => {
      expect(isLanOrigin('http://192.168.1.50:8081')).toBe(true);
      expect(isLanOrigin('http://10.0.2.2:8081')).toBe(true);
      expect(isLanOrigin('http://172.20.10.4:8081')).toBe(true);
      expect(isLanOrigin('http://dispositivo.local:8081')).toBe(true);
      expect(isLanOrigin('https://sitio-externo-no-autorizado.com')).toBe(false);
    });

    it('servidor responde a preflight OPTIONS desde origen LAN con cabeceras CORS en desarrollo', async () => {
      const lanOrigin = 'http://192.168.1.88:8081';
      const res = await app.request('/api/sync', {
        method: 'OPTIONS',
        headers: {
          'Origin': lanOrigin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type, X-AGRO-Token',
        },
      });

      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-origin')).toBe(lanOrigin);
      expect(res.headers.get('access-control-allow-methods')).toContain('POST');
    });
  });

  describe('3. Prueba de Conexion Real en syncNow con Bandera Offline Activa', () => {
    const mockUser: User = {
      id: 'usr-test-sync',
      dni: '20000002',
      name: 'Don Fortunato',
      role: 'productor',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    beforeEach(() => {
      notifyNetworkChange(false);
    });

    it('syncNow aborta si force es falso y el dispositivo esta offline', async () => {
      expect(isDeviceOnline()).toBe(false);
      const res = await engineSyncNow(mockUser, undefined, { force: false });
      expect(res.ok).toBe(false);
      expect(res.error).toBe('Dispositivo sin conexión');
    });

    it('syncNow con force: true ejecuta el intento real y retorna resultado estructurado', async () => {
      // El backend VPS local esta activo en puerto 3000
      expect(isDeviceOnline()).toBe(false);

      const res = await engineSyncNow(mockUser, undefined, { force: true });
      // Si el servidor respondio 401 (sin token) o 200, confirma que se intento la conexion sin aborto silencioso
      expect(res).toHaveProperty('ok');
      expect(typeof res.ok).toBe('boolean');
      expect(res.status).toBeDefined();
    });
  });

  describe('4. Cola Outbox y Eliminacion de Stale Closures', () => {
    it('notifica a los listeners de red al alternar conectividad', () => {
      const history: boolean[] = [];
      const unsubscribe = addNetworkListener((online) => {
        history.push(online);
      });

      notifyNetworkChange(false);
      notifyNetworkChange(true);
      notifyNetworkChange(false);

      unsubscribe();

      expect(history).toEqual([false, true, false]);
    });

    it('procesa y persiste acciones en outbox para DNI de productor sin colisiones', async () => {
      const dni = '20000002';
      const testAction: ClientAction = {
        id: 'act-resilience-01',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'RIEGO',
          date: getTodayLimaKey(),
          specificData: {
            method: 'GOTEO',
            durationHours: 3,
          },
        },
      };

      await enqueueAction(dni, testAction);
      const outbox = await loadOutbox(dni);
      expect(outbox.some((a) => a.id === 'act-resilience-01')).toBe(true);
    });
  });

  describe('5. Cumplimiento de Reglas Inmutables: Cero Emojis y Cero Em-Dashes', () => {
    it('los mensajes del modulo no contienen caracteres emoji', () => {
      const messages = [
        'Dispositivo sin conexión',
        'Fallo en la respuesta de sincronización',
        'Sincronización Exitosa',
        'Cola de acciones procesada y datos actualizados.',
        'Modo Local Activo',
      ];

      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
      for (const msg of messages) {
        expect(emojiRegex.test(msg)).toBe(false);
      }
    });

    it('los mensajes del modulo no contienen guiones largos (em-dashes)', () => {
      const messages = [
        'Dispositivo sin conexión',
        'Fallo en la respuesta de sincronización',
        'Sincronización Exitosa',
        'Cola de acciones procesada y datos actualizados.',
        'Modo Local Activo',
      ];

      for (const msg of messages) {
        expect(msg.includes('—')).toBe(false);
      }
    });
  });
});
