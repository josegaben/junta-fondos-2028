// Servidor para Azure App Service: entrega el frontend (dist/) y atiende /api/*.
// `npm run build:azure` lo empaqueta en azure-dist/server.mjs.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authHandler from '../api/auth';
import configHandler from '../api/config';
import responsesHandler from '../api/responses';
import signedPdfHandler from '../api/signed-pdf';

type Handler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

const API: Record<string, Handler> = {
  '/api/auth': authHandler,
  '/api/config': configHandler,
  '/api/responses': responsesHandler,
  '/api/signed-pdf': signedPdfHandler,
};

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

// Margen para un PDF firmado de 4 MB codificado en base64.
const MAX_BODY_BYTES = 8 * 1024 * 1024;

if (process.env.NODE_ENV === 'production') {
  const missing = ['SESSION_SECRET', 'ADMIN_MASTER_KEY', 'SITE_ACCESS_PASSWORD'].filter(
    (name) => !process.env[name]?.trim(),
  );
  if (!process.env.AZURE_STORAGE_ACCOUNT && !process.env.AZURE_STORAGE_CONNECTION_STRING) {
    missing.push('AZURE_STORAGE_ACCOUNT');
  }
  if (missing.length) {
    console.error(`No se puede arrancar. Faltan variables: ${missing.join(', ')}`);
    process.exit(1);
  }
}

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');

async function fileExists(file: string): Promise<boolean> {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');

  const pathname = decodeURIComponent((req.url || '/').split('?')[0]);

  if (pathname.startsWith('/api/')) {
    const handler = API[pathname];
    if (!handler) {
      res.writeHead(404).end();
      return;
    }
    if (Number(req.headers['content-length'] || 0) > MAX_BODY_BYTES) {
      res.writeHead(413).end();
      return;
    }
    await handler(req, res);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }

  let file = path.join(root, path.normalize(pathname));
  if (!file.startsWith(root + path.sep) || !(await fileExists(file))) {
    // Rutas de la aplicación (/, /admin) -> index.html
    if (path.extname(pathname)) {
      res.writeHead(404).end();
      return;
    }
    file = path.join(root, 'index.html');
  }

  const ext = path.extname(file);
  res.setHeader('Content-Type', TYPES[ext] || 'application/octet-stream');
  res.setHeader(
    'Cache-Control',
    pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  );
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(file).pipe(res);
}

const port = Number(process.env.PORT || 8080);

http
  .createServer((req, res) => {
    handle(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) res.writeHead(400);
      res.end();
    });
  })
  .listen(port, () => console.log(`Consulta DGFE escuchando en el puerto ${port}`));
