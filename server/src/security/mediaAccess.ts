// server/src/security/mediaAccess.ts
// Emisión y validación de credenciales firmadas para medios locales `/uploads`.

import {
  APP_MEDIA_URL_TTL_SECONDS,
  PUBLIC_MEDIA_URL_TTL_SECONDS,
  MIN_MEDIA_SIGNING_SECRET_LENGTH,
  signMediaUrl,
  verifyMediaAccess,
  type MediaAccessAudience,
} from '../../../packages/contracts/src';

export { APP_MEDIA_URL_TTL_SECONDS, PUBLIC_MEDIA_URL_TTL_SECONDS };

let ephemeralSigningSecret: string | null = null;

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Secreto HMAC del proceso. Producción debe inyectar MEDIA_SIGNING_SECRET estable;
 * en desarrollo se genera uno efímero por proceso para evitar credenciales en código.
 */
export function getMediaSigningSecret(): string {
  const configured = process.env.MEDIA_SIGNING_SECRET?.trim();
  if (configured) {
    if (configured.length < MIN_MEDIA_SIGNING_SECRET_LENGTH) {
      throw new Error('MEDIA_SIGNING_SECRET debe tener al menos 32 caracteres.');
    }
    return configured;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('MEDIA_SIGNING_SECRET es obligatorio en producción; no existen secretos por defecto.');
  }

  if (!ephemeralSigningSecret) {
    ephemeralSigningSecret = randomHex(32);
  }
  return ephemeralSigningSecret;
}

export async function signLocalMediaUrl(
  url: string | undefined,
  audience: MediaAccessAudience
): Promise<string | undefined> {
  return signMediaUrl(url, audience, getMediaSigningSecret(), {
    ttlSeconds: audience === 'public' ? PUBLIC_MEDIA_URL_TTL_SECONDS : APP_MEDIA_URL_TTL_SECONDS,
  });
}

export async function verifySignedMediaPath(
  path: string,
  query: {
    maud?: string;
    mexp?: string;
    msig?: string;
  }
): Promise<boolean> {
  return verifyMediaAccess({
    path,
    audience: query.maud,
    expiresAtEpochSeconds: query.mexp,
    signature: query.msig,
    secret: getMediaSigningSecret(),
  });
}
