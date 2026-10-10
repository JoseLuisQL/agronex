// expo/src/api/client.ts
// Cliente HTTP Tipado para AGRONEX con Soporte Dual-Backend (VPS y Cloudflare Edge)

import { errorMessage } from '../../../packages/contracts/src';

let activeAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  activeAuthToken = token;
}

export function getAuthToken(): string | null {
  return activeAuthToken;
}

export function isLanHostname(hostname: string): boolean {
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.endsWith('.local')
  ) {
    return true;
  }
  return (
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(hostname)
  );
}

export function getBaseApiUrl(): string {
  // 1. Si se ejecuta en navegador Web SPA
  const win =
    typeof window !== 'undefined'
      ? window
      : (globalThis as unknown as { window?: Window }).window;

  if (win && win.location) {
    const { hostname, port, protocol, origin } = win.location;
    // Si estamos en localhost, IP de red local (LAN) o puerto de Expo (8081/8082), conectar al backend VPS en puerto 3000
    if (isLanHostname(hostname) || port === '8081' || port === '8082') {
      const scheme = protocol === 'https:' ? 'https:' : 'http:';
      return `${scheme}//${hostname}:3000`;
    }
    // Si hay variable de entorno explicita no local en produccion
    if (process.env.EXPO_PUBLIC_API_URL && !process.env.EXPO_PUBLIC_API_URL.includes('localhost')) {
      return process.env.EXPO_PUBLIC_API_URL;
    }
    return origin || `${protocol}//${hostname}${port ? `:${port}` : ''}`;
  }

  // 2. Variable de entorno explicita para entornos nativos (Android / iOS)
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 3. Fallback estandar para emuladores Android / localhost
  return 'http://localhost:3000';
}

export interface ApiResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  status: number;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const baseUrl = getBaseApiUrl();
  const url = path.startsWith('http') ? path : `${baseUrl}${path}`;

  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (activeAuthToken) {
    headers.set('X-AGRO-Token', activeAuthToken);
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const isJson = res.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await res.json() : await res.text();

    if (!res.ok) {
      const serverError =
        data && typeof data === 'object' && 'error' in data
          ? String((data as { error: unknown }).error)
          : undefined;
      return {
        ok: false,
        error: serverError || `Error ${res.status}: ${res.statusText}`,
        status: res.status,
      };
    }

    return {
      ok: true,
      data: data as T,
      status: res.status,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      error: errorMessage(err),
      status: 0,
    };
  }
}
