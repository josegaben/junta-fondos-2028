import type { IncomingMessage, ServerResponse } from 'node:http';
import { getAdminSession, hasSiteAccess } from './_lib/auth.js';
import { getQueryParams, readRequestBody, sendJson } from './_lib/http.js';
import { deleteBlob, listPrefix, readJson, writeJson } from './_lib/storage.js';
import type { ConfigHistorySummary, FormConfig } from '../src/types/schema.js';

const ACTIVE_CONFIG_PATH = 'config/active-config.json';
const HISTORY_PREFIX = 'config/history/';
const MAX_HISTORY_SNAPSHOTS = 25;

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const query = getQueryParams(req);

  try {
    if (!hasSiteAccess(req)) {
      sendJson(res, 401, { error: 'Acceso restringido. Introduzca la clave del entorno de pruebas.' });
      return;
    }

    if (method === 'GET') {
      if (query.get('history') === '1') {
        const session = getAdminSession(req);
        if (!session) {
          sendJson(res, 401, { error: 'Acceso restringido a administradores.' });
          return;
        }
        const blobs = await listPrefix(HISTORY_PREFIX);
        const recent = blobs.slice(0, MAX_HISTORY_SNAPSHOTS);
        const snapshots = await Promise.all(
          recent.map(async (b) => {
            const cfg = await readJson<FormConfig>(b.pathname);
            if (!cfg) return null;
            const summary: ConfigHistorySummary = {
              pathname: b.pathname,
              version: cfg.version,
              updatedAt: cfg.updatedAt,
              updatedBy: cfg.updatedBy,
              changeNote: cfg.changeNote,
            };
            return summary;
          }),
        );
        const valid = snapshots
          .filter((item): item is ConfigHistorySummary => item !== null)
          .sort((a, b) => b.version - a.version || b.updatedAt.localeCompare(a.updatedAt));
        sendJson(res, 200, { history: valid });
        return;
      }

      const stored = await readJson<FormConfig>(ACTIVE_CONFIG_PATH);
      if (!stored) {
        sendJson(res, 200, { config: null, source: 'seed' });
        return;
      }
      sendJson(res, 200, { config: stored, source: 'cloud' });
      return;
    }

    if (method === 'PUT') {
      const session = getAdminSession(req);
      if (!session) {
        sendJson(res, 401, { error: 'Necesitas iniciar sesión como administrador para publicar cambios.' });
        return;
      }

      const body = await readRequestBody<{
        config?: FormConfig;
        changeNote?: string;
        baselineConfig?: FormConfig;
      }>(req);
      if (!body.config || typeof body.config !== 'object') {
        sendJson(res, 400, { error: 'Falta el objeto config en la petición.' });
        return;
      }

      const previous = await readJson<FormConfig>(ACTIVE_CONFIG_PATH);
      const nextVersion = Math.max(previous?.version ?? 0, body.config.version ?? 0) + 1;
      const now = new Date().toISOString();

      const updated: FormConfig = {
        ...body.config,
        version: nextVersion,
        updatedAt: now,
        updatedBy: session.name || session.email,
        changeNote: body.changeNote || body.config.changeNote || `Actualización v${nextVersion}`,
      };

      const snapshotToArchive = previous ?? body.baselineConfig;
      if (snapshotToArchive) {
        const snapName = `${HISTORY_PREFIX}v${String(snapshotToArchive.version).padStart(4, '0')}-${Date.now()}.json`;
        await writeJson(snapName, snapshotToArchive);
      }

      await writeJson(ACTIVE_CONFIG_PATH, updated);

      // Limpieza de snapshots antiguos > 25
      const allHistory = await listPrefix(HISTORY_PREFIX);
      if (allHistory.length > MAX_HISTORY_SNAPSHOTS) {
        const toRemove = allHistory.slice(MAX_HISTORY_SNAPSHOTS);
        await Promise.all(toRemove.map((b) => deleteBlob(b.pathname)));
      }

      sendJson(res, 200, { config: updated, source: 'cloud' });
      return;
    }

    if (method === 'POST' && query.get('action') === 'restore') {
      const session = getAdminSession(req);
      if (!session) {
        sendJson(res, 401, { error: 'Acceso restringido a administradores.' });
        return;
      }

      const body = await readRequestBody<{ pathname?: string }>(req);
      if (!body.pathname || !body.pathname.startsWith(HISTORY_PREFIX)) {
        sendJson(res, 400, { error: 'Ruta de snapshot inválida.' });
        return;
      }

      const snapshot = await readJson<FormConfig>(body.pathname);
      if (!snapshot) {
        sendJson(res, 404, { error: 'No se encontró la versión solicitada.' });
        return;
      }

      const current = await readJson<FormConfig>(ACTIVE_CONFIG_PATH);
      const nextVersion = Math.max(current?.version ?? 0, snapshot.version) + 1;
      if (current) {
        await writeJson(`${HISTORY_PREFIX}v${String(current.version).padStart(4, '0')}-${Date.now()}.json`, current);
      }

      const restored: FormConfig = {
        ...snapshot,
        version: nextVersion,
        updatedAt: new Date().toISOString(),
        updatedBy: session.name || session.email,
        changeNote: `Restaurado desde v${snapshot.version}`,
      };
      await writeJson(ACTIVE_CONFIG_PATH, restored);
      sendJson(res, 200, { config: restored });
      return;
    }

    sendJson(res, 405, { error: `Método ${method} no permitido.` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error interno en /api/config';
    sendJson(res, 500, { error: message });
  }
}
