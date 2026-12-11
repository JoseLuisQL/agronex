// server/src/security/logRedaction.ts
// Redacción de credenciales temporales de medios en logs HTTP.

/**
 * Elimina la query firmada de rutas `/uploads` antes de escribir logs.
 * La firma es una credencial de descarga y nunca debe persistir en archivos de log.
 */
export function redactMediaAccessLog(message: string): string {
  return message.replace(/(\/uploads\/[^\s?]+)\?[^\s]+/g, '$1?[credencial-redactada]');
}

export function logWithMediaRedaction(message: string, ...rest: string[]): void {
  console.log(redactMediaAccessLog(message), ...rest);
}
