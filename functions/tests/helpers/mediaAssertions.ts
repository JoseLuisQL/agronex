import { expect } from 'bun:test';
import {
  MEDIA_ACCESS_AUDIENCE_PARAM,
  MEDIA_ACCESS_EXPIRES_PARAM,
  MEDIA_ACCESS_SIGNATURE_PARAM,
} from '../../../packages/contracts/src';

export function expectSignedMediaUrl(
  actual: string | undefined,
  canonicalPath: string,
  audience: 'app' | 'public'
) {
  expect(actual).toBeDefined();
  expect(actual!.startsWith(`${canonicalPath}?`)).toBe(true);
  const params = new URLSearchParams(actual!.split('?')[1]);
  expect(params.get(MEDIA_ACCESS_AUDIENCE_PARAM)).toBe(audience);
  const expiresAt = Number(params.get(MEDIA_ACCESS_EXPIRES_PARAM));
  const now = Math.floor(Date.now() / 1000);
  expect(expiresAt).toBeGreaterThan(now);
  expect(expiresAt - now).toBeLessThanOrEqual(3600);
  expect(params.get(MEDIA_ACCESS_SIGNATURE_PARAM)).toMatch(/^[0-9a-f]{64}$/);
}
