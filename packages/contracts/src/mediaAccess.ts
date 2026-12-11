// packages/contracts/src/mediaAccess.ts
// Firma y verificación de URLs locales de medios para VPS y Edge.

export type MediaAccessAudience = 'app' | 'public';

export const MEDIA_ACCESS_AUDIENCE_PARAM = 'maud';
export const MEDIA_ACCESS_EXPIRES_PARAM = 'mexp';
export const MEDIA_ACCESS_SIGNATURE_PARAM = 'msig';

const MEDIA_ACCESS_VERSION = 'agronex-media-v1';

// Credencial de descarga de corta duración; los snapshots y la trazabilidad la renuevan.
export const APP_MEDIA_URL_TTL_SECONDS = 60 * 60;
export const PUBLIC_MEDIA_URL_TTL_SECONDS = 60 * 60;
export const MIN_MEDIA_SIGNING_SECRET_LENGTH = 32;

export interface SignMediaUrlOptions {
  ttlSeconds: number;
  nowEpochSeconds?: number;
}

export interface VerifyMediaAccessOptions {
  path: string;
  audience: string | undefined;
  expiresAtEpochSeconds: string | undefined;
  signature: string | undefined;
  secret: string;
  nowEpochSeconds?: number;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return bytesToHex(new Uint8Array(signature));
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

export function isLocalUploadsPath(url?: string | null): url is string {
  return typeof url === 'string' && url.startsWith('/uploads/');
}

export function canonicalUploadsPath(url: string): string {
  return url.split(/[?#]/, 1)[0];
}

function mediaAccessMessage(path: string, audience: MediaAccessAudience, expiresAt: number): string {
  return [MEDIA_ACCESS_VERSION, path, audience, String(expiresAt)].join('\n');
}

/**
 * Firma una URL local `/uploads/...` como credencial de capacidad de corta duración.
 * Las URLs externas se retornan sin cambios porque el backend no controla su acceso.
 */
export async function signMediaUrl(
  url: string | undefined,
  audience: MediaAccessAudience,
  secret: string,
  options: SignMediaUrlOptions
): Promise<string | undefined> {
  if (!url || !isLocalUploadsPath(url)) return url;
  if (!secret) {
    throw new Error('El secreto de firma de medios es obligatorio.');
  }
  if (secret.length < MIN_MEDIA_SIGNING_SECRET_LENGTH) {
    throw new Error(
      `El secreto de firma de medios debe tener al menos ${MIN_MEDIA_SIGNING_SECRET_LENGTH} caracteres.`
    );
  }
  if (!Number.isSafeInteger(options.ttlSeconds) || options.ttlSeconds <= 0) {
    throw new Error('ttlSeconds debe ser un entero positivo.');
  }
  const now = options.nowEpochSeconds ?? Math.floor(Date.now() / 1000);
  const expiresAt = now + options.ttlSeconds;
  const path = canonicalUploadsPath(url);
  const signature = await hmacSha256Hex(secret, mediaAccessMessage(path, audience, expiresAt));
  const params = new URLSearchParams({
    [MEDIA_ACCESS_AUDIENCE_PARAM]: audience,
    [MEDIA_ACCESS_EXPIRES_PARAM]: String(expiresAt),
    [MEDIA_ACCESS_SIGNATURE_PARAM]: signature,
  });
  return `${path}?${params.toString()}`;
}

/**
 * Verifica audiencia, expiración y firma HMAC de una URL local de medios.
 */
export async function verifyMediaAccess(options: VerifyMediaAccessOptions): Promise<boolean> {
  const audience = options.audience;
  if (!options.secret || options.secret.length < MIN_MEDIA_SIGNING_SECRET_LENGTH) return false;
  if (audience !== 'app' && audience !== 'public') return false;
  if (!/^\d+$/.test(options.expiresAtEpochSeconds || '')) return false;
  if (!/^[0-9a-f]{64}$/i.test(options.signature || '')) return false;

  const expiresAt = Number(options.expiresAtEpochSeconds);
  const now = options.nowEpochSeconds ?? Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;

  const expected = await hmacSha256Hex(
    options.secret,
    mediaAccessMessage(canonicalUploadsPath(options.path), audience, expiresAt)
  );
  return constantTimeEqual(expected, options.signature!.toLowerCase());
}
