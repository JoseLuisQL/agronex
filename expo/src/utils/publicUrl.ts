// expo/src/utils/publicUrl.ts
// Resolución de la URL pública canónica de la aplicación para códigos QR y enlaces compartidos.

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function normalizeConfiguredUrl(value?: string): string | null {
  const trimmed = (value || '').trim();
  if (!trimmed) return null;
  const originMatch = trimmed.match(/^https?:\/\/[^/?#]+/i);
  return originMatch ? trimTrailingSlash(originMatch[0]) : null;
}

export function getPublicAppUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return trimTrailingSlash(window.location.origin);
  }

  const configuredAppUrl = normalizeConfiguredUrl(process.env.EXPO_PUBLIC_APP_URL);
  if (configuredAppUrl) {
    return configuredAppUrl;
  }

  const configuredApiUrl = normalizeConfiguredUrl(process.env.EXPO_PUBLIC_API_URL);
  if (configuredApiUrl) {
    return configuredApiUrl;
  }

  return 'https://agronex.pe';
}

export function buildPublicTraceUrl(token: string): string {
  return `${getPublicAppUrl()}/trace/${token}`;
}
