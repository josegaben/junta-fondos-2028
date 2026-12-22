import { DefaultAzureCredential } from '@azure/identity';
import { BlobServiceClient, type ContainerClient } from '@azure/storage-blob';
import { del, get, list, put } from '@vercel/blob';
import fs from 'node:fs/promises';
import path from 'node:path';

const LOCAL_DATA_DIR = path.resolve(process.cwd(), '.local-data');

function useVercelBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_BLOB_API_URL);
}

// Azure Blob Storage. En App Service se usa la Managed Identity (sin claves).
// AZURE_STORAGE_CONNECTION_STRING solo sirve para pruebas locales con Azurite.
let azureContainer: ContainerClient | null = null;

function useAzureBlob(): boolean {
  return Boolean(process.env.AZURE_STORAGE_ACCOUNT || process.env.AZURE_STORAGE_CONNECTION_STRING);
}

function azure(): ContainerClient {
  if (!azureContainer) {
    const connection = process.env.AZURE_STORAGE_CONNECTION_STRING;
    const service = connection
      ? BlobServiceClient.fromConnectionString(connection)
      : new BlobServiceClient(
          `https://${process.env.AZURE_STORAGE_ACCOUNT}.blob.core.windows.net`,
          new DefaultAzureCredential(),
        );
    azureContainer = service.getContainerClient(process.env.AZURE_STORAGE_CONTAINER || 'consulta-2028');
  }
  return azureContainer;
}

function azureBlob(pathname: string) {
  if (pathname.split('/').includes('..')) throw new Error('Ruta de almacenamiento no válida.');
  return azure().getBlockBlobClient(pathname.replace(/^\/+/, ''));
}

/** Devuelve null solo si no existe. Cualquier otro fallo se propaga para no sobrescribir datos. */
async function azureDownload(pathname: string): Promise<Buffer | null> {
  try {
    return await azureBlob(pathname).downloadToBuffer();
  } catch (err) {
    if ((err as { statusCode?: number }).statusCode === 404) return null;
    throw err;
  }
}

async function azureUpload(pathname: string, data: Buffer, contentType: string): Promise<void> {
  await azureBlob(pathname).uploadData(data, { blobHTTPHeaders: { blobContentType: contentType } });
}

function localPathFor(pathname: string): string {
  const safe = pathname.replace(/^\/+/, '').replace(/\.\./g, '');
  return path.join(LOCAL_DATA_DIR, safe);
}

async function streamToBuffer(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function readJson<T>(pathname: string): Promise<T | null> {
  if (useAzureBlob()) {
    const buf = await azureDownload(pathname);
    return buf ? (JSON.parse(buf.toString('utf8')) as T) : null;
  }

  if (!useVercelBlob()) {
    try {
      const raw = await fs.readFile(localPathFor(pathname), 'utf8');
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  try {
    const result = await get(pathname, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const buf = await streamToBuffer(result.stream);
    return JSON.parse(buf.toString('utf8')) as T;
  } catch {
    return null;
  }
}

export async function writeJson(pathname: string, data: unknown): Promise<void> {
  const payload = JSON.stringify(data, null, 2);
  if (useAzureBlob()) {
    await azureUpload(pathname, Buffer.from(payload, 'utf8'), 'application/json; charset=utf-8');
    return;
  }
  if (!useVercelBlob()) {
    const target = localPathFor(pathname);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, payload, 'utf8');
    return;
  }

  await put(pathname, payload, {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json; charset=utf-8',
  });
}

export async function readBinary(pathname: string): Promise<Buffer | null> {
  if (useAzureBlob()) return azureDownload(pathname);

  if (!useVercelBlob()) {
    try {
      return await fs.readFile(localPathFor(pathname));
    } catch {
      return null;
    }
  }

  try {
    const result = await get(pathname, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return await streamToBuffer(result.stream);
  } catch {
    return null;
  }
}

export async function writeBinary(pathname: string, buffer: Buffer, contentType: string): Promise<void> {
  if (useAzureBlob()) {
    await azureUpload(pathname, buffer, contentType);
    return;
  }
  if (!useVercelBlob()) {
    const target = localPathFor(pathname);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, buffer);
    return;
  }

  await put(pathname, buffer, {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType,
  });
}

export async function deleteBlob(pathname: string): Promise<void> {
  if (useAzureBlob()) {
    await azureBlob(pathname).deleteIfExists();
    return;
  }

  if (!useVercelBlob()) {
    try {
      await fs.unlink(localPathFor(pathname));
    } catch {
      /* ignore missing */
    }
    return;
  }

  try {
    await del(pathname);
  } catch {
    /* ignore missing */
  }
}

export async function listPrefix(prefix: string): Promise<Array<{ pathname: string; uploadedAt: string; size: number }>> {
  if (useAzureBlob()) {
    const found: Array<{ pathname: string; uploadedAt: string; size: number }> = [];
    for await (const blob of azure().listBlobsFlat({ prefix })) {
      found.push({
        pathname: blob.name,
        uploadedAt: blob.properties.lastModified.toISOString(),
        size: blob.properties.contentLength ?? 0,
      });
    }
    return found.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  }

  if (!useVercelBlob()) {
    const root = LOCAL_DATA_DIR;
    const out: Array<{ pathname: string; uploadedAt: string; size: number }> = [];
    async function walk(dir: string) {
      let entries;
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(full);
        } else {
          const rel = path.relative(root, full).split(path.sep).join('/');
          if (rel.startsWith(prefix)) {
            const stat = await fs.stat(full);
            out.push({
              pathname: rel,
              uploadedAt: stat.mtime.toISOString(),
              size: stat.size,
            });
          }
        }
      }
    }
    await walk(root);
    return out.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  }

  const all: Array<{ pathname: string; uploadedAt: string; size: number }> = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, limit: 1000, cursor });
    for (const blob of page.blobs) {
      all.push({
        pathname: blob.pathname,
        uploadedAt: blob.uploadedAt.toISOString(),
        size: blob.size,
      });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  return all.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}
