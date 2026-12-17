import { del, get, list, put } from '@vercel/blob';
import fs from 'node:fs/promises';
import path from 'node:path';

const LOCAL_DATA_DIR = path.resolve(process.cwd(), '.local-data');

function useVercelBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_BLOB_API_URL);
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
