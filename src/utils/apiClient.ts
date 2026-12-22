import { DEFAULT_FORM_CONFIG } from '../data/defaultConfig';
import type {
  AdminUserPublic,
  ConfigHistorySummary,
  ConsultationResponse,
  FormConfig,
} from '../types/schema';

const IS_STATIC_MODE = import.meta.env.VITE_STATIC_MODE === 'true';

const LS_CONFIG_KEY = 'ja_dgfe_static_config_v2';
const LS_HISTORY_KEY = 'ja_dgfe_static_history_v2';
const LS_RESPONSES_KEY = 'ja_dgfe_static_responses_v2';
const LS_ADMIN_SESSION_KEY = 'ja_dgfe_static_admin_session_v2';
const LS_ADMINS_KEY = 'ja_dgfe_static_admins_v2';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignorar errores de cuota en modo vista previa estática
  }
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return Array.from(input)
    .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7)
    .toString(16)
    .padStart(16, '0');
}

function generateTraceCode(): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DGFE-2028-${ymd}-${rand}`;
}

function generateEditToken(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replaceAll('-', '').slice(0, 20);
  }
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Error HTTP ${res.status}`);
  }
  return data as T;
}

export async function fetchActiveConfig(): Promise<{ config: FormConfig | null; source: string }> {
  if (IS_STATIC_MODE) {
    const stored = readStorage<FormConfig | null>(LS_CONFIG_KEY, null);
    return { config: stored || DEFAULT_FORM_CONFIG, source: stored ? 'localStorage' : 'default' };
  }
  return requestJson('/api/config');
}

export async function publishConfig(
  config: FormConfig,
  changeNote?: string,
  baselineConfig?: FormConfig,
): Promise<FormConfig> {
  if (IS_STATIC_MODE) {
    const current = readStorage<FormConfig | null>(LS_CONFIG_KEY, null) || baselineConfig || DEFAULT_FORM_CONFIG;
    const history = readStorage<Array<ConfigHistorySummary & { snapshot: FormConfig }>>(
      LS_HISTORY_KEY,
      [],
    );
    const nextVersion = (current.version || 1) + 1;
    const updated: FormConfig = {
      ...config,
      version: nextVersion,
      updatedAt: new Date().toISOString(),
    };
    const pathname = `static/v${current.version || 1}-${Date.now()}.json`;
    history.unshift({
      pathname,
      version: current.version || 1,
      updatedAt: current.updatedAt || new Date().toISOString(),
      updatedBy: 'Modo vista previa',
      changeNote: changeNote || 'Versión guardada localmente en navegador',
      snapshot: current,
    });
    writeStorage(LS_HISTORY_KEY, history.slice(0, 15));
    writeStorage(LS_CONFIG_KEY, updated);
    return updated;
  }
  const res = await requestJson<{ config: FormConfig }>('/api/config', {
    method: 'PUT',
    body: JSON.stringify({ config, changeNote, baselineConfig }),
  });
  return res.config;
}

export async function fetchConfigHistory(): Promise<ConfigHistorySummary[]> {
  if (IS_STATIC_MODE) {
    const history = readStorage<Array<ConfigHistorySummary & { snapshot: FormConfig }>>(
      LS_HISTORY_KEY,
      [],
    );
    return history.map(({ snapshot: _s, ...meta }) => meta);
  }
  const res = await requestJson<{ history: ConfigHistorySummary[] }>('/api/config?history=1');
  return res.history;
}

export async function restoreConfigSnapshot(pathname: string): Promise<FormConfig> {
  if (IS_STATIC_MODE) {
    const history = readStorage<Array<ConfigHistorySummary & { snapshot: FormConfig }>>(
      LS_HISTORY_KEY,
      [],
    );
    const match = history.find((h) => h.pathname === pathname);
    if (!match) throw new Error('No se encontró la versión seleccionada en el navegador.');
    const restored: FormConfig = {
      ...match.snapshot,
      version: (readStorage<FormConfig>(LS_CONFIG_KEY, DEFAULT_FORM_CONFIG).version || 1) + 1,
      updatedAt: new Date().toISOString(),
    };
    writeStorage(LS_CONFIG_KEY, restored);
    return restored;
  }
  const res = await requestJson<{ config: FormConfig }>('/api/config?action=restore', {
    method: 'POST',
    body: JSON.stringify({ pathname }),
  });
  return res.config;
}

export async function fetchAuthState(): Promise<{
  authenticated: boolean;
  user: { email: string; name: string; role: string } | null;
  admins: AdminUserPublic[];
  siteGateEnabled?: boolean;
  siteAccessGranted?: boolean;
}> {
  if (IS_STATIC_MODE) {
    const user = readStorage<{ email: string; name: string; role: string } | null>(
      LS_ADMIN_SESSION_KEY,
      null,
    );
    const admins = readStorage<AdminUserPublic[]>(LS_ADMINS_KEY, []);
    return {
      authenticated: Boolean(user),
      user,
      admins,
      siteGateEnabled: false,
      siteAccessGranted: true,
    };
  }
  return requestJson('/api/auth');
}

export async function unlockSiteAccess(password: string): Promise<{
  ok: boolean;
  siteGateEnabled: boolean;
  siteAccessGranted: boolean;
}> {
  if (IS_STATIC_MODE) {
    return { ok: true, siteGateEnabled: false, siteAccessGranted: true };
  }
  return requestJson('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'site_unlock', password }),
  });
}

export async function loginAdmin(email: string, password: string): Promise<{
  authenticated: boolean;
  user: { email: string; name: string; role: string } | null;
  admins: AdminUserPublic[];
}> {
  if (IS_STATIC_MODE) {
    const user = {
      email: (email || '').trim() || 'demo@juntadeandalucia.es',
      name: 'Administrador (Vista previa local)',
      role: 'Administrador DGFE',
    };
    if (!password.trim()) {
      throw new Error('Introduzca una clave para entrar en la vista previa.');
    }
    const admins = readStorage<AdminUserPublic[]>(LS_ADMINS_KEY, []);
    writeStorage(LS_ADMIN_SESSION_KEY, user);
    return { authenticated: true, user, admins };
  }
  return requestJson('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', email, password }),
  });
}

export async function logoutAdmin(): Promise<void> {
  if (IS_STATIC_MODE) {
    window.localStorage.removeItem(LS_ADMIN_SESSION_KEY);
    return;
  }
  await requestJson('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'logout' }),
  });
}

export async function addAdminUser(payload: {
  name: string;
  email: string;
  password: string;
  role: string;
}): Promise<AdminUserPublic[]> {
  if (IS_STATIC_MODE) {
    const admins = readStorage<AdminUserPublic[]>(LS_ADMINS_KEY, []);
    const next: AdminUserPublic = {
      id: `adm-${Date.now()}`,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      createdAt: new Date().toISOString(),
    };
    const updated = [...admins, next];
    writeStorage(LS_ADMINS_KEY, updated);
    return updated;
  }
  const res = await requestJson<{ admins: AdminUserPublic[] }>('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'add_admin', ...payload }),
  });
  return res.admins;
}

export async function removeAdminUser(id: string): Promise<AdminUserPublic[]> {
  if (IS_STATIC_MODE) {
    const admins = readStorage<AdminUserPublic[]>(LS_ADMINS_KEY, []);
    const updated = admins.filter((a) => a.id !== id);
    writeStorage(LS_ADMINS_KEY, updated);
    return updated;
  }
  const res = await requestJson<{ admins: AdminUserPublic[] }>('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'remove_admin', id }),
  });
  return res.admins;
}

export async function saveConsultationResponse(
  response: Partial<ConsultationResponse>,
): Promise<ConsultationResponse> {
  if (IS_STATIC_MODE) {
    const all = readStorage<ConsultationResponse[]>(LS_RESPONSES_KEY, []);
    const now = new Date().toISOString();
    const existingIdx = all.findIndex(
      (r) =>
        (response.id && r.id === response.id) ||
        (response.traceCode && r.traceCode === response.traceCode),
    );
    const id = response.id || (existingIdx >= 0 ? all[existingIdx].id : `resp-${Date.now()}`);
    const traceCode =
      response.traceCode || (existingIdx >= 0 ? all[existingIdx].traceCode : generateTraceCode());
    const editToken =
      response.editToken || (existingIdx >= 0 ? all[existingIdx].editToken : generateEditToken());

    const hashPayload = JSON.stringify({
      respondent: response.respondent,
      alignments: response.alignments,
      actions: response.actions,
      block1Answers: response.block1Answers,
      block2Answers: response.block2Answers,
      block4Answers: response.block4Answers,
    });
    const contentHash = await sha256Hex(hashPayload);

    const saved: ConsultationResponse = {
      ...(existingIdx >= 0 ? all[existingIdx] : {}),
      ...(response as ConsultationResponse),
      id,
      traceCode,
      editToken,
      contentHash,
      createdAt: existingIdx >= 0 ? all[existingIdx].createdAt : now,
      updatedAt: now,
    };

    if (existingIdx >= 0) {
      all[existingIdx] = saved;
    } else {
      all.unshift(saved);
    }
    writeStorage(LS_RESPONSES_KEY, all);
    return saved;
  }
  const res = await requestJson<{ response: ConsultationResponse }>('/api/responses', {
    method: 'POST',
    body: JSON.stringify({ action: 'save', response }),
  });
  return res.response;
}

export async function recoverConsultationResponse(
  traceCode: string,
  editToken: string,
): Promise<ConsultationResponse> {
  if (IS_STATIC_MODE) {
    const all = readStorage<ConsultationResponse[]>(LS_RESPONSES_KEY, []);
    const found = all.find(
      (r) => r.traceCode === traceCode && (!editToken || r.editToken === editToken),
    );
    if (!found) {
      throw new Error(
        'No se encontró ese borrador en este navegador. En la vista previa de GitHub Pages los borradores se guardan localmente.',
      );
    }
    return found;
  }
  const params = new URLSearchParams({ traceCode, editToken });
  const res = await requestJson<{ response: ConsultationResponse }>(`/api/responses?${params.toString()}`);
  return res.response;
}

export async function fetchAllResponses(): Promise<ConsultationResponse[]> {
  if (IS_STATIC_MODE) {
    return readStorage<ConsultationResponse[]>(LS_RESPONSES_KEY, []);
  }
  const res = await requestJson<{ responses: ConsultationResponse[] }>('/api/responses');
  return res.responses;
}

export async function seedDemoResponsesApi(responses: ConsultationResponse[]): Promise<void> {
  if (IS_STATIC_MODE) {
    const all = readStorage<ConsultationResponse[]>(LS_RESPONSES_KEY, []);
    const existingCodes = new Set(all.map((r) => r.traceCode));
    const merged = [...responses.filter((r) => !existingCodes.has(r.traceCode)), ...all];
    writeStorage(LS_RESPONSES_KEY, merged);
    return;
  }
  await requestJson('/api/responses', {
    method: 'POST',
    body: JSON.stringify({ action: 'seed_demo', responses }),
  });
}

export async function deleteConsultationResponse(id: string): Promise<void> {
  if (IS_STATIC_MODE) {
    const all = readStorage<ConsultationResponse[]>(LS_RESPONSES_KEY, []);
    writeStorage(
      LS_RESPONSES_KEY,
      all.filter((r) => r.id !== id),
    );
    return;
  }
  await requestJson(`/api/responses?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function uploadSignedPdf(payload: {
  id: string;
  traceCode: string;
  editToken: string;
  filename: string;
  base64: string;
}): Promise<ConsultationResponse> {
  if (IS_STATIC_MODE) {
    const all = readStorage<ConsultationResponse[]>(LS_RESPONSES_KEY, []);
    const idx = all.findIndex((r) => r.id === payload.id || r.traceCode === payload.traceCode);
    if (idx < 0) throw new Error('Confirme primero la consulta antes de adjuntar el PDF firmado.');
    const updated: ConsultationResponse = {
      ...all[idx],
      status: 'firmada',
      signedPdf: {
        filename: payload.filename,
        uploadedAt: new Date().toISOString(),
        sizeBytes: Math.round((payload.base64.length * 3) / 4),
        pathname: `local/${payload.traceCode}/${payload.filename}`,
      },
      updatedAt: new Date().toISOString(),
    };
    all[idx] = updated;
    writeStorage(LS_RESPONSES_KEY, all);
    return updated;
  }
  const res = await requestJson<{ response: ConsultationResponse }>('/api/signed-pdf', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.response;
}
