// Prepara azure-dist/: todo lo que se sube a App Service (sin node_modules).
import { build } from 'esbuild';
import { cp, rm, writeFile } from 'node:fs/promises';

await rm('azure-dist', { recursive: true, force: true });

await build({
  entryPoints: ['server/main.ts'],
  outfile: 'azure-dist/server.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});

await cp('dist', 'azure-dist/dist', { recursive: true });
await writeFile(
  'azure-dist/package.json',
  JSON.stringify({ type: 'module', scripts: { start: 'node server.mjs' } }, null, 2),
);

console.log('Listo: azure-dist/');
