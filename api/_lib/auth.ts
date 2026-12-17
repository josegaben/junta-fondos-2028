import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJson, writeJson } from './storage.js';

export interface StoredAdminRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface AdminAuthStore {
  admins: StoredAdminRecord[];
}

export interface AdminSession {
  email: string;
  name: string;
  role: string;
  exp: number;
}

const AUTH_PATH = 'config/admin-auth.json';
const COOKIE_NAME = 'ja_dgfe_admin';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 días

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || 'dev-local-session-secret-junta-andalucia-2028';
}

export function getMasterKey(): string {
  return process.env.ADMIN_MASTER_KEY || 'DGFE-2028-Admin';
}

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signSession(session: AdminSession): string {
  const payload = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): AdminSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AdminSession;
    if (!parsed.email || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(req: IncomingMessage): Record<string, string> {
  const header = req.headers.cookie || '';
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function getAdminSession(req: IncomingMessage): AdminSession | null {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[COOKIE_NAME]);
}

export function setSessionCookie(res: ServerResponse, session: AdminSession): void {
  const token = signSession(session);
  const isProd = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: ServerResponse): void {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export async function readAdminStore(): Promise<AdminAuthStore> {
  const existing = await readJson<AdminAuthStore>(AUTH_PATH);
  if (existing && Array.isArray(existing.admins)) {
    return existing;
  }
  return { admins: [] };
}

export async function writeAdminStore(store: AdminAuthStore): Promise<void> {
  await writeJson(AUTH_PATH, store);
}

export function createSessionPayload(email: string, name: string, role: string): AdminSession {
  return {
    email,
    name,
    role,
    exp: Date.now() + SESSION_TTL_MS,
  };
}
