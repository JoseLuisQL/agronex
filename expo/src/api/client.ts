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

export function getBaseApiUrl(): string {
  // 1. Variable de entorno explícita en Expo
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  // 2. Si se ejecuta en navegador Web SPA
  if (typeof window !== 'undefined' && window.location) {
    // Si estamos en localhost en puerto de Expo (ej. 8081), conectar al backend VPS local (puerto 3000)
    if (
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1'
    ) {
      return 'http://localhost:3000';
    }
    return window.location.origin;
  }
  // 3. Fallback estándar para emuladores Android / localhost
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
