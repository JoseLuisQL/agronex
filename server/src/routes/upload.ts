// server/src/routes/upload.ts
// Carga de Evidencias Fotográficas de Campo

import { Hono } from 'hono';
import { authenticateToken } from './auth';

export const uploadRouter = new Hono();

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

    // Para multipart/form-data
    const body = await c.req.parseBody();
    const file = body['file'];
    const photoId = crypto.randomUUID();
    const filename = typeof file === 'object' && 'name' in file ? (file as any).name : 'evidencia.jpg';
    const remoteUrl = `/uploads/${photoId}_${filename}`;

    return c.json({
      ok: true,
      photoId,
      remoteUrl,
    });
  } catch (err: any) {
    return c.json({ ok: false, error: err.message }, 500);
  }
});
