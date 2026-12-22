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
const SITE_COOKIE_NAME = 'ja_dgfe_site_access';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 días

export function isProduction(): boolean {
  return Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
}

/** En producción no hay valores por defecto: si falta la variable, la petición falla. */
function requiredSecret(name: string, localFallback: string): string {
  const value = (process.env[name] || '').trim();
  if (value) return value;
  if (isProduction()) throw new Error(`Falta la variable de servidor ${name}.`);
  return localFallback;
}

function getSessionSecret(): string {
  return requiredSecret('SESSION_SECRET', 'solo-desarrollo-local');
}

export function getMasterKey(): string {
  return requiredSecret('ADMIN_MASTER_KEY', 'solo-desarrollo-local');
}

export function getSiteAccessPassword(): string {
  return requiredSecret('SITE_ACCESS_PASSWORD', '');
}

export function isSiteGateEnabled(): boolean {
  return getSiteAccessPassword().length > 0;
}

export function verifySiteAccessPassword(candidate: string): boolean {
  const expectedPassword = getSiteAccessPassword();
  if (!expectedPassword) return false;
  const a = Buffer.from(candidate.trim(), 'utf8');
  const b = Buffer.from(expectedPassword, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function appendSetCookie(res: ServerResponse, cookieValue: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', [cookieValue]);
    return;
  }
  if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing.map(String), cookieValue]);
    return;
  }
  res.setHeader('Set-Cookie', [String(existing), cookieValue]);
}

function signSiteAccessToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ scope: 'site', exp: Date.now() + SESSION_TTL_MS }),
    'utf8',
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySiteAccessToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      scope?: string;
      exp?: number;
    };
    return parsed.scope === 'site' && typeof parsed.exp === 'number' && parsed.exp >= Date.now();
  } catch {
    return false;
  }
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

export function hasSiteAccess(req: IncomingMessage): boolean {
  if (!isSiteGateEnabled()) return true;
  const cookies = parseCookies(req);
  if (verifySiteAccessToken(cookies[SITE_COOKIE_NAME])) return true;
  return Boolean(verifySessionToken(cookies[COOKIE_NAME]));
}

export function setSessionCookie(res: ServerResponse, session: AdminSession): void {
  const token = signSession(session);
  const isProd = isProduction();
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isProd) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

export function clearSessionCookie(res: ServerResponse): void {
  appendSetCookie(res, `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export function setSiteAccessCookie(res: ServerResponse): void {
  const token = signSiteAccessToken();
  const isProd = isProduction();
  const parts = [
    `${SITE_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isProd) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

export function clearSiteAccessCookie(res: ServerResponse): void {
  appendSetCookie(res, `${SITE_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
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
