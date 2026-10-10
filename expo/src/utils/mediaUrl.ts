// expo/src/utils/mediaUrl.ts
// Resolucion Canonica de URLs de Medios y Evidencias Fotograficas
// Andean Botanical Precision • Compatible con Web y Movil

import { getBaseApiUrl } from '../api/client';

/**
 * Resuelve una URL de medios o evidencia fotografica de forma canonica.
 * Para rutas relativas como '/uploads/...' o 'uploads/...', antepone la URL base de la API.
 * Para URLs absolutas (http, https, data:, blob:, file:), retorna la URL sin alteraciones.
 * Retorna cadena vacia si la entrada es nula, indefinida o vacia.
 */
export function resolveMediaUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') {
    return '';
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return '';
  }

  // Esquemas absolutos o esquemas locales de dispositivo
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('file:')
  ) {
    return trimmed;
  }

  const baseUrl = getBaseApiUrl().replace(/\/+$/, '');
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${baseUrl}${path}`;
}
