import type { IncomingMessage, ServerResponse } from 'node:http';
import { getAdminSession, hasSiteAccess } from './_lib/auth.js';
import { getQueryParams, readRequestBody, sendJson } from './_lib/http.js';
import { listPrefix, readBinary, readJson, writeBinary, writeJson } from './_lib/storage.js';
import type { ConsultationResponse, FormConfig } from '../src/types/schema.js';

const MAX_PDF_BYTES = 4 * 1024 * 1024; // 4 MB

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const query = getQueryParams(req);

  try {
    if (!hasSiteAccess(req)) {
      sendJson(res, 401, { error: 'Acceso restringido. Introduzca la clave del entorno de pruebas.' });
      return;
    }

    if (method === 'GET') {
      const traceCode = (query.get('traceCode') || '').trim();
      const editToken = (query.get('editToken') || '').trim();
      const session = getAdminSession(req);

      if (!traceCode) {
        sendJson(res, 400, { error: 'Falta traceCode.' });
        return;
      }

      const blobs = await listPrefix('responses/');
      const all = await Promise.all(blobs.map((b) => readJson<ConsultationResponse>(b.pathname)));
      const record = all.find(
        (item): item is ConsultationResponse =>
          Boolean(item && item.traceCode.toUpperCase() === traceCode.toUpperCase()),
      );
      if (!record || !record.signedPdf) {
        sendJson(res, 404, { error: 'No hay ningún PDF firmado adjunto a esta consulta.' });
        return;
      }

      if (!session && (!editToken || record.editToken !== editToken)) {
        sendJson(res, 401, { error: 'No autorizado para descargar este PDF.' });
        return;
      }

      if (!record.signedPdf.pathname.startsWith('signed-pdfs/')) {
        sendJson(res, 404, { error: 'Archivo PDF no encontrado en almacenamiento.' });
        return;
      }
      const pdfBuf = await readBinary(record.signedPdf.pathname);
      if (!pdfBuf) {
        sendJson(res, 404, { error: 'Archivo PDF no encontrado en almacenamiento.' });
        return;
      }

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${record.signedPdf.filename.replace(/"/g, '')}"`,
      );
      res.end(pdfBuf);
      return;
    }

    if (method === 'POST') {
      const activeCfg = await readJson<FormConfig>('config/active-config.json');
      if (activeCfg && activeCfg.block4 && !activeCfg.block4.enableSignedPdfUpload) {
        sendJson(res, 403, { error: 'La subida de PDF firmado está desactivada por la DGFE.' });
        return;
      }

      const body = await readRequestBody<{
        id?: string;
        traceCode?: string;
        editToken?: string;
        filename?: string;
        base64?: string;
      }>(req);

      const id = (body.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const editToken = (body.editToken || '').trim();
      const base64 = (body.base64 || '').replace(/^data:application\/pdf;base64,/, '').trim();
      const filename = (body.filename || 'consulta-firmada.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');

      if (!id || !base64) {
        sendJson(res, 400, { error: 'Faltan datos del archivo PDF.' });
        return;
      }

      const respPath = `responses/${id}.json`;
      const existing = await readJson<ConsultationResponse>(respPath);
      if (!existing) {
        sendJson(res, 404, { error: 'Guarda o confirma primero la consulta antes de adjuntar el PDF firmado.' });
        return;
      }

      const session = getAdminSession(req);
      if (!session && existing.editToken !== editToken) {
        sendJson(res, 401, { error: 'Token de recuperación inválido.' });
        return;
      }

      const buffer = Buffer.from(base64, 'base64');
      if (buffer.byteLength > MAX_PDF_BYTES) {
        sendJson(res, 413, { error: 'El PDF supera el tamaño máximo permitido de 4 MB.' });
        return;
      }
      if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        sendJson(res, 400, { error: 'El archivo adjunto no es un documento PDF válido.' });
        return;
      }

      const pdfPathname = `signed-pdfs/${id}.pdf`;
      await writeBinary(pdfPathname, buffer, 'application/pdf');

      const updated: ConsultationResponse = {
        ...existing,
        status: 'firmada',
        updatedAt: new Date().toISOString(),
        submittedAt: existing.submittedAt || new Date().toISOString(),
        signedPdf: {
          filename,
          uploadedAt: new Date().toISOString(),
          sizeBytes: buffer.byteLength,
          pathname: pdfPathname,
        },
      };
      await writeJson(respPath, updated);

      sendJson(res, 200, { response: updated });
      return;
    }

    sendJson(res, 405, { error: `Método ${method} no permitido.` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error interno en /api/signed-pdf';
    sendJson(res, 500, { error: message });
  }
}
