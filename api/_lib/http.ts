import type { IncomingMessage, ServerResponse } from 'node:http';

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readRequestBody<T = Record<string, unknown>>(req: IncomingMessage): Promise<T> {
  const maybeReq = req as IncomingMessage & { body?: unknown };
  if (maybeReq.body !== undefined) {
    if (typeof maybeReq.body === 'string') {
      return (maybeReq.body ? JSON.parse(maybeReq.body) : {}) as T;
    }
    return maybeReq.body as T;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

export function getQueryParams(req: IncomingMessage): URLSearchParams {
  const rawUrl = req.url || '/';
  const idx = rawUrl.indexOf('?');
  return new URLSearchParams(idx >= 0 ? rawUrl.slice(idx + 1) : '');
}
