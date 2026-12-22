import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { getAdminSession, hasSiteAccess } from './_lib/auth.js';
import { getQueryParams, readRequestBody, sendJson } from './_lib/http.js';
import { deleteBlob, listPrefix, readJson, writeJson } from './_lib/storage.js';
import type { ConsultationResponse } from '../src/types/schema.js';

const RESPONSES_PREFIX = 'responses/';

function generateTraceCode(): string {
  const now = new Date();
  const y = String(now.getUTCFullYear());
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `DGFE-2028-${y}${m}${d}-${suffix}`;
}

function computeContentHash(resp: Partial<ConsultationResponse>): string {
  const canonical = JSON.stringify({
    configVersion: resp.configVersion ?? 1,
    respondent: resp.respondent ?? {},
    block1Answers: resp.block1Answers ?? {},
    alignments: resp.alignments ?? [],
    actions: resp.actions ?? [],
    block2Answers: resp.block2Answers ?? {},
    block4Answers: resp.block4Answers ?? {},
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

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

      if (traceCode) {
        const blobs = await listPrefix(RESPONSES_PREFIX);
        const all = await Promise.all(blobs.map((b) => readJson<ConsultationResponse>(b.pathname)));
        const match = all.find(
          (item): item is ConsultationResponse =>
            Boolean(item && item.traceCode.toUpperCase() === traceCode.toUpperCase()),
        );
        if (!match) {
          sendJson(res, 404, { error: 'No existe ninguna consulta con ese código de trazabilidad.' });
          return;
        }
        if (!session && (!editToken || match.editToken !== editToken)) {
          sendJson(res, 401, {
            error: 'Se necesita el enlace o clave de recuperación válido para abrir este borrador.',
          });
          return;
        }
        sendJson(res, 200, { response: match });
        return;
      }

      if (!session) {
        sendJson(res, 401, { error: 'Acceso restringido a administradores.' });
        return;
      }

      const blobs = await listPrefix(RESPONSES_PREFIX);
      const items = await Promise.all(blobs.map((b) => readJson<ConsultationResponse>(b.pathname)));
      const valid = items
        .filter((item): item is ConsultationResponse => item !== null)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      sendJson(res, 200, { responses: valid });
      return;
    }

    if (method === 'POST') {
      const body = await readRequestBody<{
        action?: 'save' | 'seed_demo';
        response?: Partial<ConsultationResponse>;
        responses?: ConsultationResponse[];
      }>(req);

      if (body.action === 'seed_demo') {
        const session = getAdminSession(req);
        if (!session) {
          sendJson(res, 401, { error: 'Acceso restringido a administradores.' });
          return;
        }
        const list = Array.isArray(body.responses) ? body.responses : [];
        await Promise.all(
          list.map((item) =>
            writeJson(`${RESPONSES_PREFIX}${String(item.id).replace(/[^a-zA-Z0-9_-]/g, '')}.json`, item),
          ),
        );
        sendJson(res, 200, { ok: true, count: list.length });
        return;
      }

      const incoming = body.response;
      if (!incoming || !incoming.respondent) {
        sendJson(res, 400, { error: 'Payload de consulta incompleto.' });
        return;
      }

      const session = getAdminSession(req);
      const now = new Date().toISOString();
      const targetId = (incoming.id || '').replace(/[^a-zA-Z0-9_-]/g, '') || crypto.randomUUID();
      const pathname = `${RESPONSES_PREFIX}${targetId}.json`;
      const existing = await readJson<ConsultationResponse>(pathname);

      if (existing) {
        const tokenMatches = Boolean(incoming.editToken && incoming.editToken === existing.editToken);
        if (!session && !tokenMatches) {
          sendJson(res, 401, { error: 'El token de edición no coincide con el registro existente.' });
          return;
        }
      }

      // Una consulta firmada queda bloqueada para que el PDF y los datos sigan coincidiendo.
      if (existing?.status === 'firmada') {
        const sameContent =
          computeContentHash({ ...incoming, configVersion: existing.configVersion }) === existing.contentHash;
        if (sameContent) {
          sendJson(res, 200, { response: existing });
        } else {
          sendJson(res, 409, { error: 'La consulta ya está firmada y no admite cambios.' });
        }
        return;
      }

      // El estado "firmada" solo lo asigna /api/signed-pdf al recibir el PDF.
      const nextStatus =
        incoming.status === 'enviada' || incoming.status === 'borrador'
          ? incoming.status
          : existing?.status || 'borrador';

      const merged: ConsultationResponse = {
        id: targetId,
        // Código, clave, PDF firmado y marca de demo los decide el servidor, nunca el navegador.
        traceCode: existing?.traceCode || generateTraceCode(),
        editToken: existing?.editToken || crypto.randomBytes(16).toString('hex'),
        status: nextStatus,
        createdAt: existing?.createdAt || incoming.createdAt || now,
        updatedAt: now,
        submittedAt:
          nextStatus === 'enviada'
            ? existing?.submittedAt || incoming.submittedAt || now
            : existing?.submittedAt,
        contentHash: computeContentHash(incoming),
        configVersion: incoming.configVersion ?? existing?.configVersion ?? 1,
        isDemo: existing?.isDemo,
        respondent: incoming.respondent,
        block1Answers: incoming.block1Answers ?? {},
        alignments: incoming.alignments ?? [],
        actions: incoming.actions ?? [],
        block2Answers: incoming.block2Answers ?? {},
        block4Answers: incoming.block4Answers ?? {},
        signedPdf: existing?.signedPdf,
      };

      await writeJson(pathname, merged);
      sendJson(res, 200, { response: merged });
      return;
    }

    if (method === 'DELETE') {
      const session = getAdminSession(req);
      if (!session) {
        sendJson(res, 401, { error: 'Acceso restringido a administradores.' });
        return;
      }
      const id = (query.get('id') || '').replace(/[^a-zA-Z0-9_-]/g, '');
      if (!id) {
        sendJson(res, 400, { error: 'Falta el id de respuesta.' });
        return;
      }
      const pathname = `${RESPONSES_PREFIX}${id}.json`;
      const existing = await readJson<ConsultationResponse>(pathname);
      if (existing?.signedPdf?.pathname.startsWith('signed-pdfs/')) {
        await deleteBlob(existing.signedPdf.pathname);
      }
      await deleteBlob(pathname);
      sendJson(res, 200, { ok: true });
      return;
    }

    sendJson(res, 405, { error: `Método ${method} no permitido.` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error interno en /api/responses';
    sendJson(res, 500, { error: message });
  }
}
