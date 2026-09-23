// server/src/auth/password.ts
// Re-exportación para retrocompatibilidad con el módulo de seguridad

export { hashPassword, verifyPassword, generateTemporaryPassword } from '../security/password';
