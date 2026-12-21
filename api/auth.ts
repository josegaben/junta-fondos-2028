import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  clearSessionCookie,
  clearSiteAccessCookie,
  createSessionPayload,
  getAdminSession,
  getMasterKey,
  hashPassword,
  hasSiteAccess,
  isSiteGateEnabled,
  readAdminStore,
  setSessionCookie,
  setSiteAccessCookie,
  verifyPassword,
  verifySiteAccessPassword,
  writeAdminStore,
} from './_lib/auth.js';
import { readRequestBody, sendJson } from './_lib/http.js';
import type { AdminUserPublic } from '../src/types/schema.js';

function sanitizeAdmins(admins: Awaited<ReturnType<typeof readAdminStore>>['admins']): AdminUserPublic[] {
  return admins.map((a) => ({
    id: a.id,
    name: a.name,
    email: a.email,
    role: a.role,
    createdAt: a.createdAt,
  }));
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();

  try {
    if (method === 'GET') {
      const siteGateEnabled = isSiteGateEnabled();
      const siteAccessGranted = hasSiteAccess(req);
      const session = getAdminSession(req);
      if (!session) {
        sendJson(res, 200, {
          authenticated: false,
          user: null,
          admins: [],
          siteGateEnabled,
          siteAccessGranted,
        });
        return;
      }
      const store = await readAdminStore();
      sendJson(res, 200, {
        authenticated: true,
        user: {
          email: session.email,
          name: session.name,
          role: session.role,
        },
        admins: sanitizeAdmins(store.admins),
        siteGateEnabled,
        siteAccessGranted,
      });
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, { error: `Método ${method} no permitido.` });
      return;
    }

    const body = await readRequestBody<{
      action?: 'login' | 'logout' | 'add_admin' | 'remove_admin' | 'site_unlock' | 'site_lock';
      email?: string;
      name?: string;
      password?: string;
      role?: string;
      id?: string;
    }>(req);

    if (body.action === 'site_unlock') {
      if (!isSiteGateEnabled()) {
        sendJson(res, 200, { ok: true, siteGateEnabled: false, siteAccessGranted: true });
        return;
      }
      const candidate = body.password || '';
      if (!verifySiteAccessPassword(candidate)) {
        sendJson(res, 401, { error: 'Clave de acceso incorrecta. Verifique la contraseña facilitada.' });
        return;
      }
      setSiteAccessCookie(res);
      sendJson(res, 200, { ok: true, siteGateEnabled: true, siteAccessGranted: true });
      return;
    }

    if (body.action === 'site_lock') {
      clearSiteAccessCookie(res);
      sendJson(res, 200, {
        ok: true,
        siteGateEnabled: isSiteGateEnabled(),
        siteAccessGranted: !isSiteGateEnabled(),
      });
      return;
    }

    if (body.action === 'logout') {
      clearSessionCookie(res);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (body.action === 'login') {
      const email = (body.email || '').trim().toLowerCase();
      const password = (body.password || '').trim();
      if (!password) {
        sendJson(res, 400, { error: 'Introduce tu clave de acceso.' });
        return;
      }

      const store = await readAdminStore();
      const matched = email ? store.admins.find((a) => a.email.toLowerCase() === email) : undefined;

      if (matched && verifyPassword(password, matched.salt, matched.passwordHash)) {
        const session = createSessionPayload(matched.email, matched.name, matched.role);
        setSessionCookie(res, session);
        if (isSiteGateEnabled()) {
          setSiteAccessCookie(res);
        }
        sendJson(res, 200, {
          authenticated: true,
          user: { email: session.email, name: session.name, role: session.role },
          admins: sanitizeAdmins(store.admins),
        });
        return;
      }

      // Acceso con clave maestra (ideal para el primer acceso de Jose, Jaime o DGFE)
      const master = getMasterKey();
      const a = Buffer.from(password);
      const b = Buffer.from(master);
      const isMasterMatch = a.length === b.length && crypto.timingSafeEqual(a, b);

      if (isMasterMatch) {
        const displayEmail = email || 'admin@juntadeandalucia.es';
        const displayName =
          matched?.name ||
          (email.includes('jaime') ? 'Jaime Berasategui' : email ? email.split('@')[0] : 'Administrador DGFE');
        const session = createSessionPayload(displayEmail, displayName, matched?.role || 'Administrador DGFE');
        setSessionCookie(res, session);
        if (isSiteGateEnabled()) {
          setSiteAccessCookie(res);
        }
        sendJson(res, 200, {
          authenticated: true,
          user: { email: session.email, name: session.name, role: session.role },
          admins: sanitizeAdmins(store.admins),
        });
        return;
      }

      sendJson(res, 401, { error: 'Credenciales incorrectas. Verifica tu correo y clave de acceso.' });
      return;
    }

    // Acciones protegidas por sesión
    const session = getAdminSession(req);
    if (!session) {
      sendJson(res, 401, { error: 'Sesión de administrador requerida.' });
      return;
    }

    if (body.action === 'add_admin') {
      const name = (body.name || '').trim();
      const email = (body.email || '').trim().toLowerCase();
      const password = (body.password || '').trim();
      const role = (body.role || 'Editor DGFE').trim();

      if (!name || !email || password.length < 6) {
        sendJson(res, 400, { error: 'Nombre, correo válido y clave de al menos 6 caracteres son obligatorios.' });
        return;
      }

      const store = await readAdminStore();
      const { salt, hash } = hashPassword(password);
      const existingIdx = store.admins.findIndex((item) => item.email.toLowerCase() === email);
      const nextRecord = {
        id: existingIdx >= 0 ? store.admins[existingIdx].id : crypto.randomUUID(),
        name,
        email,
        role,
        salt,
        passwordHash: hash,
        createdAt: existingIdx >= 0 ? store.admins[existingIdx].createdAt : new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        store.admins[existingIdx] = nextRecord;
      } else {
        store.admins.push(nextRecord);
      }
      await writeAdminStore(store);

      sendJson(res, 200, { admins: sanitizeAdmins(store.admins) });
      return;
    }

    if (body.action === 'remove_admin') {
      const targetId = (body.id || '').trim();
      if (!targetId) {
        sendJson(res, 400, { error: 'Falta el id del administrador.' });
        return;
      }
      const store = await readAdminStore();
      store.admins = store.admins.filter((a) => a.id !== targetId);
      await writeAdminStore(store);
      sendJson(res, 200, { admins: sanitizeAdmins(store.admins) });
      return;
    }

    sendJson(res, 400, { error: 'Acción no reconocida.' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error interno en /api/auth';
    sendJson(res, 500, { error: message });
  }
}
