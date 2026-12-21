import type {
  AdminUserPublic,
  ConfigHistorySummary,
  ConsultationResponse,
  FormConfig,
} from '../types/schema';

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
  return requestJson('/api/config');
}

export async function publishConfig(
  config: FormConfig,
  changeNote?: string,
  baselineConfig?: FormConfig,
): Promise<FormConfig> {
  const res = await requestJson<{ config: FormConfig }>('/api/config', {
    method: 'PUT',
    body: JSON.stringify({ config, changeNote, baselineConfig }),
  });
  return res.config;
}

export async function fetchConfigHistory(): Promise<ConfigHistorySummary[]> {
  const res = await requestJson<{ history: ConfigHistorySummary[] }>('/api/config?history=1');
  return res.history;
}

export async function restoreConfigSnapshot(pathname: string): Promise<FormConfig> {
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
  return requestJson('/api/auth');
}

export async function unlockSiteAccess(password: string): Promise<{
  ok: boolean;
  siteGateEnabled: boolean;
  siteAccessGranted: boolean;
}> {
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
  return requestJson('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', email, password }),
  });
}

export async function logoutAdmin(): Promise<void> {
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
  const res = await requestJson<{ admins: AdminUserPublic[] }>('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'add_admin', ...payload }),
  });
  return res.admins;
}

export async function removeAdminUser(id: string): Promise<AdminUserPublic[]> {
  const res = await requestJson<{ admins: AdminUserPublic[] }>('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'remove_admin', id }),
  });
  return res.admins;
}

export async function saveConsultationResponse(
  response: Partial<ConsultationResponse>,
): Promise<ConsultationResponse> {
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
  const params = new URLSearchParams({ traceCode, editToken });
  const res = await requestJson<{ response: ConsultationResponse }>(`/api/responses?${params.toString()}`);
  return res.response;
}

export async function fetchAllResponses(): Promise<ConsultationResponse[]> {
  const res = await requestJson<{ responses: ConsultationResponse[] }>('/api/responses');
  return res.responses;
}

export async function seedDemoResponsesApi(responses: ConsultationResponse[]): Promise<void> {
  await requestJson('/api/responses', {
    method: 'POST',
    body: JSON.stringify({ action: 'seed_demo', responses }),
  });
}

export async function deleteConsultationResponse(id: string): Promise<void> {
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
  const res = await requestJson<{ response: ConsultationResponse }>('/api/signed-pdf', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.response;
}
