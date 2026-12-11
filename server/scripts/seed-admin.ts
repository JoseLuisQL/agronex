// server/scripts/seed-admin.ts
// Script Idempotente para Alta y Actualización del Usuario Administrador Inicial en PostgreSQL 17
// Proyecto AGRONEX - Distrito de Andarapa, Andahuaylas, Apurímac, Perú

import * as readline from 'node:readline/promises';
import { Writable } from 'node:stream';
import { stdin as input, stdout as output } from 'node:process';
import { withTx, type IDbClient } from '../src/db';
import { hashPassword } from '../src/security/password';

export interface SeedAdminInput {
  dni: string;
  name: string;
  password: string;
  phone?: string | null;
}

export interface SeedAdminResult {
  action: 'CREATED' | 'UPDATED' | 'PROMOTED';
  userId: string;
  dni: string;
  name: string;
  role: 'admin';
  message: string;
}

/**
 * Valida los parámetros necesarios para dar de alta o actualizar al usuario administrador.
 */
export function validateSeedAdminInput(data: Partial<SeedAdminInput>): SeedAdminInput {
  const dni = data.dni?.trim() || '';
  const name = data.name?.trim() || '';
  const password = data.password || '';
  const phone = data.phone?.trim() || null;

  if (!dni) {
    throw new Error('El DNI es obligatorio.');
  }
  if (!/^\d{8}$/.test(dni)) {
    throw new Error('El DNI debe contener exactamente 8 digitos numericos.');
  }
  if (!name) {
    throw new Error('El nombre es obligatorio.');
  }
  if (name.length < 2 || name.length > 128) {
    throw new Error('El nombre debe tener entre 2 y 128 caracteres.');
  }
  if (!password) {
    throw new Error('La contraseña es obligatoria.');
  }
  if (password.length < 8) {
    throw new Error('La contraseña debe tener al menos 8 caracteres.');
  }
  if (phone && (phone.length < 6 || phone.length > 15)) {
    throw new Error('El telefono debe tener entre 6 y 15 caracteres si se proporciona.');
  }

  return { dni, name, password, phone };
}

/**
 * Ejecuta el alta o actualización idempotente del usuario administrador en la base de datos.
 * - Si no existe: inserta el usuario con role = 'admin', password_hash generado con bcrypt y is_active = TRUE.
 * - Si ya existe con role = 'admin': actualiza nombre, teléfono (si se pasa), password_hash y resetea must_change_password a FALSE.
 * - Si ya existe con otro rol (ej. productor): promueve el usuario al rol 'admin' y actualiza sus credenciales.
 */
export async function seedAdmin(
  rawInput: Partial<SeedAdminInput>,
  customClient?: IDbClient
): Promise<SeedAdminResult> {
  const validated = validateSeedAdminInput(rawInput);
  const passwordHash = await hashPassword(validated.password);

  const runner = async (client: IDbClient): Promise<SeedAdminResult> => {
    // 0. Asegurar compatibilidad DDL para columnas necesarias (idempotente)
    await client.query(
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(128)'
    );
    await client.query(
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(15)'
    );
    await client.query(
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN DEFAULT FALSE'
    );

    // 1. Verificar existencia del usuario por DNI
    const checkResult = await client.query<{
      id: string;
      dni: string;
      name: string;
      phone: string | null;
      role: string;
      is_active: boolean;
    }>(
      'SELECT id, dni, name, phone, role, is_active FROM users WHERE dni = $1',
      [validated.dni]
    );

    if (checkResult.rows && checkResult.rows.length > 0) {
      const existingUser = checkResult.rows[0];
      const wasAdmin = existingUser.role === 'admin';

      await client.query(
        `UPDATE users
         SET password_hash = $1,
             name = $2,
             phone = COALESCE($3, phone),
             role = 'admin',
             is_active = TRUE,
             must_change_password = FALSE
         WHERE id = $4`,
        [passwordHash, validated.name, validated.phone, existingUser.id]
      );

      return {
        action: wasAdmin ? 'UPDATED' : 'PROMOTED',
        userId: existingUser.id,
        dni: existingUser.dni,
        name: validated.name,
        role: 'admin',
        message: wasAdmin
          ? `Usuario administrador con DNI ${existingUser.dni} actualizado exitosamente.`
          : `Usuario con DNI ${existingUser.dni} promovido exitosamente a rol administrador.`,
      };
    }

    // 2. Si no existe, insertar nuevo usuario administrador
    const newUserId = crypto.randomUUID();
    await client.query(
      `INSERT INTO users (id, dni, password_hash, name, phone, role, is_active, must_change_password)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [newUserId, validated.dni, passwordHash, validated.name, validated.phone, 'admin', true, false]
    );

    return {
      action: 'CREATED',
      userId: newUserId,
      dni: validated.dni,
      name: validated.name,
      role: 'admin',
      message: `Nuevo usuario administrador creado exitosamente con DNI ${validated.dni}.`,
    };
  };

  if (customClient) {
    return runner(customClient);
  }

  return withTx(runner);
}

/**
 * Parsea argumentos CLI en formatos --key valor y --key=valor.
 */
export function parseCliArgs(argv: string[]): Partial<SeedAdminInput> {
  const result: Partial<SeedAdminInput> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dni' && i + 1 < argv.length) {
      result.dni = argv[++i];
    } else if (arg.startsWith('--dni=')) {
      result.dni = arg.slice(6);
    } else if (arg === '--name' && i + 1 < argv.length) {
      result.name = argv[++i];
    } else if (arg.startsWith('--name=')) {
      result.name = arg.slice(7);
    } else if (arg === '--password' && i + 1 < argv.length) {
      result.password = argv[++i];
    } else if (arg.startsWith('--password=')) {
      result.password = arg.slice(11);
    } else if (arg === '--phone' && i + 1 < argv.length) {
      result.phone = argv[++i];
    } else if (arg.startsWith('--phone=')) {
      result.phone = arg.slice(8);
    }
  }
  return result;
}

/**
 * Resuelve parámetros a partir de variables de entorno oficiales del sistema.
 */
export function resolveEnvVars(): Partial<SeedAdminInput> {
  const result: Partial<SeedAdminInput> = {};
  if (process.env.ADMIN_DNI) result.dni = process.env.ADMIN_DNI;
  if (process.env.ADMIN_NAME) result.name = process.env.ADMIN_NAME;
  if (process.env.ADMIN_PASSWORD) result.password = process.env.ADMIN_PASSWORD;
  if (process.env.ADMIN_PHONE) result.phone = process.env.ADMIN_PHONE;
  return result;
}

/**
 * Solicita de forma interactiva en la terminal (TTY) los parámetros que falten.
 */
export async function promptInteractive(
  current: Partial<SeedAdminInput>
): Promise<Partial<SeedAdminInput>> {
  // readline no ofrece modo contraseña nativo: redirigimos su eco a un Writable
  // mutable para que la contraseña nunca quede visible ni en el scrollback de terminal.
  let passwordEchoMuted = false;
  const mutableOutput = new Writable({
    write(chunk, encoding, callback) {
      if (!passwordEchoMuted) {
        output.write(chunk, encoding);
      }
      callback();
    },
  });
  const rl = readline.createInterface({ input, output: mutableOutput, terminal: true });
  try {
    const dni = current.dni || (await rl.question('Ingrese DNI del administrador (8 digitos): '));
    const name = current.name || (await rl.question('Ingrese nombre completo: '));
    let password = current.password;
    if (!password) {
      output.write('Ingrese contraseña (minimo 8 caracteres): ');
      passwordEchoMuted = true;
      const passwordPromise = rl.question('');
      try {
        password = await passwordPromise;
      } finally {
        passwordEchoMuted = false;
        output.write('\n');
      }
    }
    let phone = current.phone;
    if (phone === undefined) {
      const answer = await rl.question('Ingrese telefono (opcional, presione Enter para omitir): ');
      phone = answer.trim() || undefined;
    }

    return {
      dni: dni.trim(),
      name: name.trim(),
      password,
      phone: phone ? phone.trim() : undefined,
    };
  } finally {
    rl.close();
  }
}

if (import.meta.main) {
  (async () => {
    try {
      console.log('[SEED_ADMIN] Iniciando aprovisionamiento de administrador inicial...');

      // 1. Combinar CLI y variables de entorno (CLI tiene precedencia)
      const cliArgs = parseCliArgs(process.argv.slice(2));
      const envVars = resolveEnvVars();

      let resolvedInput: Partial<SeedAdminInput> = {
        ...envVars,
        ...cliArgs,
      };

      // 2. Si faltan datos obligatorios y la terminal es interactiva (TTY), solicitarlos interactivamente
      const missingRequired = !resolvedInput.dni || !resolvedInput.name || !resolvedInput.password;
      if (missingRequired && process.stdin.isTTY) {
        console.log('[SEED_ADMIN] Modo interactivo detectado. Por favor ingrese los datos requeridos:');
        resolvedInput = await promptInteractive(resolvedInput);
      }

      // 3. Ejecutar seedAdmin
      const result = await seedAdmin(resolvedInput);

      console.log(`[SEED_ADMIN] ${result.message}`);
      console.log(`[SEED_ADMIN] ID de usuario: ${result.userId}`);
      console.log(`[SEED_ADMIN] Rol asignado: ${result.role}`);
      console.log(`[SEED_ADMIN] Estado: ACTIVO, must_change_password: FALSE`);
      process.exit(0);
    } catch (err: any) {
      console.error('[SEED_ADMIN_ERROR] Error durante el aprovisionamiento:', err.message || err);
      console.error(
        '[SEED_ADMIN_INFO] Parametros requeridos: DNI (8 digitos), Nombre, Contraseña (min 8 car.)'
      );
      console.error(
        '[SEED_ADMIN_INFO] Uso con variables de entorno:\n  ADMIN_DNI=10000001 ADMIN_NAME="Ing. Admin" ADMIN_PASSWORD="<CONTRASEÑA_SEGURA>" bun run seed:admin'
      );
      console.error(
        '[SEED_ADMIN_INFO] Uso interactivo o complementario con argumentos no secretos:\n  bun run seed:admin -- --dni 10000001 --name "Ing. Admin" --phone 987654321\n  Evite pasar contraseñas reales como argumentos CLI porque quedan en historial/procesos.'
      );
      process.exit(1);
    }
  })();
}
