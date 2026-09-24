// expo/src/utils/photoEvidence.ts
// Mapeo puro de assets del selector de imagenes (expo-image-picker) a
// LocalEvidenceInput de los contratos compartidos. Funciones puras para
// poder testearlas sin dependencias nativas.

import type { LocalEvidenceInput } from '../../../packages/contracts/src';

/** Subconjunto del asset de expo-image-picker que necesita el mapeo. */
export interface PickerAssetLike {
  uri: string;
  mimeType?: string | null;
  fileSize?: number | null;
  fileName?: string | null;
}

/** Limite de evidencias fotográficas por labor (evita saturar la cola de subidas). */
export const MAX_EVIDENCE_PHOTOS = 5;

/**
 * Deriva el MIME type soportado a partir del asset; por defecto JPEG,
 * que es el formato de salida de la camara en Android/iOS.
 */
export function deriveSupportedMimeType(asset: PickerAssetLike): 'image/jpeg' | 'image/png' {
  const explicit = (asset.mimeType || '').toLowerCase();
  if (explicit === 'image/png' || asset.uri.toLowerCase().endsWith('.png')) {
    return 'image/png';
  }
  return 'image/jpeg';
}

/**
 * Convierte un asset del picker en LocalEvidenceInput listo para adjuntar
 * a la accion ACTIVITY_CREATE. Retorna null si el asset no tiene URI usable.
 */
export function mapPickerAssetToEvidence(
  asset: PickerAssetLike,
  options?: { caption?: string; capturedAt?: string }
): LocalEvidenceInput | null {
  if (!asset || !asset.uri) return null;
  return {
    id: crypto.randomUUID(),
    localUri: asset.uri,
    mimeType: deriveSupportedMimeType(asset),
    sizeBytes: typeof asset.fileSize === 'number' ? asset.fileSize : undefined,
    caption: options?.caption,
    capturedAt: options?.capturedAt || new Date().toISOString(),
  };
}

/**
 * Mapea una lista de assets descartando los invalidos y aplicando el limite
 * maximo de fotos por labor.
 */
export function mapPickerAssetsToEvidences(
  assets: PickerAssetLike[],
  options?: { caption?: string; capturedAt?: string }
): LocalEvidenceInput[] {
  return assets
    .map((a) => mapPickerAssetToEvidence(a, options))
    .filter((e): e is LocalEvidenceInput => e !== null)
    .slice(0, MAX_EVIDENCE_PHOTOS);
}
