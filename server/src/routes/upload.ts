// server/src/routes/upload.ts
// Carga Segura e Idempotente de Evidencias Fotográficas de Campo vía /api/upload/:evidenceId

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import path from 'path';
import fs from 'fs';
import fsPromises from 'fs/promises';
import { authenticateToken } from './auth';
import { withTx } from '../db';
import { errorMessage } from '../../../packages/contracts/src';

export const uploadRouter = new Hono();

// CORS permisivo para subidas multipart de evidencias fotográficas
uploadRouter.use(
  '*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-AGRO-Token'],
    exposeHeaders: ['Content-Disposition'],
    maxAge: 600,
  })
);

export const UPLOADS_BASE_DIR =
  process.env.UPLOADS_DIR || path.resolve(process.cwd(), 'uploads');

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/** Forma común de un archivo multipart en Bun/Hono (File de fetch API). */
interface UploadedFileLike {
  type?: string;
  size?: number;
  name?: string;
  arrayBuffer(): Promise<ArrayBuffer>;
}

function asUploadedFile(value: unknown): UploadedFileLike | null {
  if (
    value !== null &&
    typeof value === 'object' &&
    'arrayBuffer' in (value as Record<string, unknown>)
  ) {
    return value as UploadedFileLike;
  }
  return null;
}

/**
 * POST /api/upload/:evidenceId
 * Fase B: Subida binaria multipart independiente, autenticada e idempotente.
 */
uploadRouter.post('/:evidenceId', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');
  const user = await authenticateToken(token);
  if (!user) {
    return c.json({ ok: false, error: 'No autorizado para subir archivos' }, 401);
  }

  const evidenceId = c.req.param('evidenceId');
  if (!evidenceId || !UUID_REGEX.test(evidenceId)) {
    return c.json({ ok: false, error: 'Identificador de evidencia inválido' }, 400);
  }

  try {
    return await withTx(async (client) => {
      // 1. Verificar existencia de la evidencia y relaciones
      const evRes = await client.query(
        `SELECT e.id, e.activity_id, e.lot_id, e.remote_url, e.upload_status,
                a.producer_id as "activityProducerId", l.producer_id as "lotProducerId"
         FROM evidences e
         JOIN activities a ON a.id = e.activity_id
         JOIN lots l ON l.id = e.lot_id
         WHERE e.id = $1`,
        [evidenceId]
      );

      if (!evRes.rowCount || evRes.rowCount === 0) {
        return c.json({ ok: false, error: 'Evidencia no encontrada' }, 404);
      }

      const ev = evRes.rows[0];

      // 2. Control de Acceso por Roles (RBAC) y Pertenencia Agronómica
      if (user.role === 'productor') {
        const prodRes = await client.query(
          'SELECT id FROM producers WHERE user_id = $1',
          [user.id]
        );
        if (
          !prodRes.rowCount ||
          (prodRes.rows[0].id !== ev.activityProducerId &&
            prodRes.rows[0].id !== ev.lotProducerId)
        ) {
          return c.json(
            { ok: false, error: 'No autorizado para subir archivos en esta evidencia' },
            403
          );
        }
      }

      // 3. Idempotencia Transaccional: Si ya está subida, responder 200 con la URL existente
      if (ev.upload_status === 'UPLOADED' && ev.remote_url) {
        return c.json(
          {
            ok: true,
            evidenceId,
            remoteUrl: ev.remote_url,
            alreadyUploaded: true,
          },
          200
        );
      }

      // 4. Extracción y validación del archivo binario
      const body = await c.req.parseBody();
      const file = asUploadedFile(body['file'] || body['photo']);
      if (!file) {
        return c.json(
          { ok: false, error: 'Archivo no encontrado en el campo "file"' },
          400
        );
      }

      let fileBuffer: ArrayBuffer;
      let mimeType = '';
      let size = 0;

      fileBuffer = await file.arrayBuffer();
      mimeType = (file.type || '').split(';')[0].trim().toLowerCase();
      size = file.size || 0;
      if (!size) size = fileBuffer.byteLength;

      const allowedMimes = [
        'image/jpeg',
        'image/png',
        'image/jpg',
        'image/pjpeg',
      ];
      if (!allowedMimes.includes(mimeType)) {
        return c.json(
          {
            ok: false,
            error:
              'Tipo de archivo no permitido. Solo se acepta image/jpeg o image/png (formatos permitidos: image/jpeg, image/png, image/jpg, image/pjpeg)',
          },
          400
        );
      }

      if (size > MAX_FILE_SIZE_BYTES) {
        return c.json(
          {
            ok: false,
            error: 'El archivo excede el tamaño máximo permitido de 5 MB',
          },
          413
        );
      }

      // 5. Persistencia física en volumen/disco (uploads/{lotId}/{evidenceId}.jpg|.png)
      const ext = mimeType === 'image/png' ? '.png' : '.jpg';
      const lotDir = path.join(UPLOADS_BASE_DIR, ev.lot_id);
      await fsPromises.mkdir(lotDir, { recursive: true });

      const filename = `${evidenceId}${ext}`;
      const destinationPath = path.join(lotDir, filename);
      await fsPromises.writeFile(destinationPath, Buffer.from(fileBuffer));

      const remoteUrl = `/uploads/${ev.lot_id}/${filename}`;

      // 6. Actualización en base de datos: estado UPLOADED y remote_url canónica limpia
      await client.query(
        `UPDATE evidences
         SET remote_url = $1, upload_status = 'UPLOADED', uploaded_at = NOW()
         WHERE id = $2`,
        [remoteUrl, evidenceId]
      );

      return c.json({
        ok: true,
        evidenceId,
        remoteUrl,
      });
    });
  } catch (err) {
    return c.json({ ok: false, error: errorMessage(err) }, 500);
  }
});

/**
 * Ruta genérica de retrocompatibilidad /api/upload
 */
uploadRouter.post('/', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');
  const user = await authenticateToken(token);
  if (!user) {
    return c.json({ ok: false, error: 'No autorizado para subir archivos' }, 401);
  }

  try {
    const contentType = c.req.header('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = await c.req.json();
      const { base64, filename } = body;
      if (!base64) {
        return c.json({ ok: false, error: 'Contenido base64 requerido' }, 400);
      }
      const photoId = crypto.randomUUID();
      const remoteUrl = `/uploads/${photoId}_${filename || 'evidencia.jpg'}`;
      return c.json({
        ok: true,
        photoId,
        remoteUrl,
      });
    }

    const body = await c.req.parseBody();
    const file = asUploadedFile(body['file']);
    const photoId = crypto.randomUUID();
    const filename = file?.name || 'evidencia.jpg';
    const remoteUrl = `/uploads/${photoId}_${filename}`;

    return c.json({
      ok: true,
      photoId,
      remoteUrl,
    });
  } catch (err) {
    return c.json({ ok: false, error: errorMessage(err) }, 500);
  }
});
