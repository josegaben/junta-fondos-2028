import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import authHandler from './api/auth';
import configHandler from './api/config';
import responsesHandler from './api/responses';
import signedPdfHandler from './api/signed-pdf';

export function localApiPlugin(): Plugin {
  return {
    name: 'junta-local-api',
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const url = req.url || '';
        const pathname = url.split('?')[0];
        if (!pathname.startsWith('/api/')) {
          next();
          return;
        }

        if (pathname === '/api/config') {
          await configHandler(req, res);
          return;
        }
        if (pathname === '/api/auth') {
          await authHandler(req, res);
          return;
        }
        if (pathname === '/api/responses') {
          await responsesHandler(req, res);
          return;
        }
        if (pathname === '/api/signed-pdf') {
          await signedPdfHandler(req, res);
          return;
        }

        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: `Endpoint no encontrado: ${pathname}` }));
      });
    },
  };
}
