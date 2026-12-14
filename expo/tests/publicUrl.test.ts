// expo/tests/publicUrl.test.ts
// Verificación de la URL pública canónica usada por QR y enlaces compartidos.

import { afterEach, describe, expect, it } from 'bun:test';
import { buildPublicTraceUrl, getPublicAppUrl } from '../src/utils/publicUrl';

const originalAppUrl = process.env.EXPO_PUBLIC_APP_URL;
const originalApiUrl = process.env.EXPO_PUBLIC_API_URL;
const globalWithWindow = globalThis as typeof globalThis & { window?: unknown };
const hadWindow = 'window' in globalWithWindow;
const originalWindow = globalWithWindow.window;

function restoreEnvironment() {
  if (originalAppUrl === undefined) delete process.env.EXPO_PUBLIC_APP_URL;
  else process.env.EXPO_PUBLIC_APP_URL = originalAppUrl;
  if (originalApiUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = originalApiUrl;

  if (hadWindow) globalWithWindow.window = originalWindow;
  else delete globalWithWindow.window;
}

afterEach(() => {
  restoreEnvironment();
});

describe('URL pública canónica de AGRONEX', () => {
  it('usa EXPO_PUBLIC_APP_URL y normaliza barra final para QR nativos', () => {
    delete globalWithWindow.window;
    process.env.EXPO_PUBLIC_APP_URL = 'https://agronex.luisdkb.tech/';
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';

    expect(getPublicAppUrl()).toBe('https://agronex.luisdkb.tech');
    expect(buildPublicTraceUrl('token-123')).toBe('https://agronex.luisdkb.tech/trace/token-123');
  });

  it('deriva el origen público desde EXPO_PUBLIC_API_URL en runtime nativo', () => {
    delete globalWithWindow.window;
    delete process.env.EXPO_PUBLIC_APP_URL;
    process.env.EXPO_PUBLIC_API_URL = 'https://agronex.luisdkb.tech/api';

    expect(getPublicAppUrl()).toBe('https://agronex.luisdkb.tech');
  });

  it('usa el origen del navegador cuando no hay URL pública explícita', () => {
    globalWithWindow.window = {
      location: {
        origin: 'https://agronex.luisdkb.tech',
      },
    };
    delete process.env.EXPO_PUBLIC_APP_URL;
    delete process.env.EXPO_PUBLIC_API_URL;

    expect(buildPublicTraceUrl('abc')).toBe('https://agronex.luisdkb.tech/trace/abc');
  });

  it('conserva el dominio institucional como fallback cuando no hay configuración', () => {
    delete globalWithWindow.window;
    delete process.env.EXPO_PUBLIC_APP_URL;
    delete process.env.EXPO_PUBLIC_API_URL;

    expect(buildPublicTraceUrl('lote-001')).toBe('https://agronex.pe/trace/lote-001');
  });
});
