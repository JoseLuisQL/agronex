// server/src/routes/upload.ts
// Carga Segura e Idempotente de Evidencias Fotográficas de Campo vía /api/upload/:evidenceId

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import path from 'path';
import fs from 'fs';
import fsPromises from 'fs/promises';
import { authenticateToken } from './auth';
import { withTx } from '../db';
import { binaryMatchesEvidenceMimeType, errorMessage } from '../../../packages/contracts/src';
import { signLocalMediaUrl } from '../security/mediaAccess';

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

async function appSignedMediaUrl(remoteUrl: string): Promise<string> {
  return (await signLocalMediaUrl(remoteUrl, 'app')) || remoteUrl;
}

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

function parseCertificationAttachments(raw: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Array<Record<string, unknown>>) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function certificationUploadExtension(mimeType: string): string {
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg' || mimeType === 'image/pjpeg') return '.jpg';
  if (mimeType === 'application/pdf') return '.pdf';
  if (mimeType === 'text/plain') return '.txt';
  return '.bin';
}

/**
 * POST /api/upload/certification/:requirementId/:attachmentId
 * Subida binaria idempotente de documentos, fotos y registros asociados al
 * checklist inteligente de certificaciones. El canal de metadatos permanece
 * en /api/sync; este endpoint solo materializa el archivo y su URL remota.
 */
uploadRouter.post('/certification/:requirementId/:attachmentId', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');
  const user = await authenticateToken(token);
  if (!user) {
    return c.json({ ok: false, error: 'No autorizado para subir archivos' }, 401);
  }

  const requirementId = c.req.param('requirementId');
  const attachmentId = c.req.param('attachmentId');
  if (!UUID_REGEX.test(requirementId) || !UUID_REGEX.test(attachmentId)) {
    return c.json({ ok: false, error: 'Identificadores de evidencia de certificación inválidos' }, 400);
  }

  try {
    return await withTx(async (client) => {
      const reqRes = await client.query(
        `SELECT id, producer_id, evidence_attachments
         FROM certification_requirements
         WHERE id = $1`,
        [requirementId]
      );

      if (!reqRes.rowCount || reqRes.rowCount === 0) {
        return c.json({ ok: false, error: 'Requisito de certificación no encontrado' }, 404);
      }

      const requirement = reqRes.rows[0];

      if (user.role === 'productor') {
        const prodRes = await client.query(
          'SELECT id FROM producers WHERE user_id = $1',
          [user.id]
        );
        if (!prodRes.rowCount || prodRes.rows[0].id !== requirement.producer_id) {
          return c.json(
            { ok: false, error: 'No autorizado para subir evidencias de esta certificación' },
            403
          );
        }
      } else if (user.role !== 'admin') {
        return c.json(
          { ok: false, error: 'No autorizado para subir evidencias de certificación' },
          403
        );
      }

      const attachments = parseCertificationAttachments(requirement.evidence_attachments);
      const attachmentIndex = attachments.findIndex((item) => item.id === attachmentId);
      if (attachmentIndex < 0) {
        return c.json({ ok: false, error: 'Adjunto de certificación no encontrado' }, 404);
      }

      const existing = attachments[attachmentIndex];
      if (existing.uploadStatus === 'UPLOADED' && typeof existing.remoteUrl === 'string') {
        return c.json({
          ok: true,
          requirementId,
          attachmentId,
          remoteUrl: await appSignedMediaUrl(existing.remoteUrl),
          alreadyUploaded: true,
        });
      }

      const body = await c.req.parseBody();
      const file = asUploadedFile(body['file'] || body['document'] || body['photo']);
      if (!file) {
        return c.json(
          { ok: false, error: 'Archivo no encontrado en el campo "file"' },
          400
        );
      }

      const fileBuffer = await file.arrayBuffer();
      const mimeType = (file.type || '').split(';')[0].trim().toLowerCase();
      const size = Math.max(file.size || 0, fileBuffer.byteLength);
      const allowedMimes = [
        'image/jpeg',
        'image/png',
        'image/jpg',
        'image/pjpeg',
        'application/pdf',
        'text/plain',
      ];

      if (!allowedMimes.includes(mimeType)) {
        return c.json(
          {
            ok: false,
            error: 'Tipo de archivo no permitido. Use JPG, PNG, PDF o TXT para evidencias de certificación',
          },
          400
        );
      }

      if (size > MAX_FILE_SIZE_BYTES) {
        return c.json(
          { ok: false, error: 'El archivo excede el tamaño máximo permitido de 5 MB' },
          413
        );
      }

      if (!binaryMatchesEvidenceMimeType(mimeType, fileBuffer)) {
        return c.json(
          {
            ok: false,
            error: 'El contenido del archivo no coincide con el tipo JPG, PNG, PDF o TXT declarado',
          },
          400
        );
      }

      const ext = certificationUploadExtension(mimeType);
      const directoryName = `cert-${requirementId}`;
      const certDir = path.join(UPLOADS_BASE_DIR, directoryName);
      await fsPromises.mkdir(certDir, { recursive: true });

      const filename = `${attachmentId}${ext}`;
      const destinationPath = path.join(certDir, filename);
      await fsPromises.writeFile(destinationPath, Buffer.from(fileBuffer));

      const remoteUrl = `/uploads/${directoryName}/${filename}`;
      const latestRes = await client.query(
        `SELECT evidence_attachments
         FROM certification_requirements
         WHERE id = $1
         FOR UPDATE`,
        [requirementId]
      );
      const latestAttachments = parseCertificationAttachments(latestRes.rows[0]?.evidence_attachments);
      const latestIndex = latestAttachments.findIndex((item) => item.id === attachmentId);
      if (latestIndex < 0) {
        await fsPromises.unlink(destinationPath).catch(() => {});
        return c.json(
          { ok: false, error: 'El adjunto fue retirado mientras se subía el archivo' },
          409
        );
      }

      const updatedAttachments = latestAttachments.map((item, index) => {
        if (index !== latestIndex) return item;
        const { localUri: _localUri, ...canonical } = item;
        return {
          ...canonical,
          remoteUrl,
          uploadStatus: 'UPLOADED',
          uploadedAt: new Date().toISOString(),
        };
      });

      await client.query(
        `UPDATE certification_requirements
         SET evidence_attachments = $2::jsonb, updated_at = NOW()
         WHERE id = $1`,
        [requirementId, JSON.stringify(updatedAttachments)]
      );

      return c.json({
        ok: true,
        requirementId,
        attachmentId,
        remoteUrl: await appSignedMediaUrl(remoteUrl),
      });
    });
  } catch (err) {
    return c.json({ ok: false, error: errorMessage(err) }, 500);
  }
});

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
      } else if (user.role !== 'admin') {
        return c.json(
          { ok: false, error: 'No autorizado para subir archivos en esta evidencia' },
          403
        );
      }

      // 3. Idempotencia Transaccional: Si ya está subida, responder 200 con la URL existente
      if (ev.upload_status === 'UPLOADED' && ev.remote_url) {
        return c.json(
          {
            ok: true,
            evidenceId,
            remoteUrl: await appSignedMediaUrl(ev.remote_url),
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
      size = Math.max(file.size || 0, fileBuffer.byteLength);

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

      if (!binaryMatchesEvidenceMimeType(mimeType, fileBuffer)) {
        return c.json(
          {
            ok: false,
            error: 'El contenido del archivo no coincide con una imagen JPEG o PNG válida.',
          },
          400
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
        remoteUrl: await appSignedMediaUrl(remoteUrl),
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
        remoteUrl: await appSignedMediaUrl(remoteUrl),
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
      remoteUrl: await appSignedMediaUrl(remoteUrl),
    });
  } catch (err) {
    return c.json({ ok: false, error: errorMessage(err) }, 500);
  }
});
