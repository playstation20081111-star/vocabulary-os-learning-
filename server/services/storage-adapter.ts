import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type StorageProviderId = 'local_disk' | 'supabase' | 'r2' | 'gcs';

export interface StoredObjectMeta {
  provider: StorageProviderId;
  storageKey: string;
  sizeBytes: number;
  sha256: string;
  publicUrl: string | null;
}

export interface StorageHealth {
  provider: StorageProviderId;
  configured: boolean;
  ok: boolean;
  detail: string;
}

export interface StorageAdapter {
  readonly id: StorageProviderId;
  putObject(key: string, data: Buffer, contentType: string): Promise<StoredObjectMeta>;
  exists(key: string): Promise<boolean>;
  deleteObject(key: string): Promise<boolean>;
  getLocalPath(key: string): string | null;
  getSignedOrPublicUrl(key: string): Promise<string | null>;
  healthCheck(): Promise<StorageHealth>;
}

const DEFAULT_MEDIA_DIR = path.resolve(process.cwd(), 'data', 'media');

export function resolveSafeStoragePath(baseDir: string, storageKey: string): string {
  const normalizedBase = path.resolve(baseDir);
  if (!storageKey || storageKey.includes('\0') || storageKey.startsWith('/') || storageKey.startsWith('\\')) {
    throw new Error('Invalid storage key.');
  }
  const cleanedKey = storageKey.replace(/\\/g, '/');
  if (cleanedKey.split('/').some((seg) => seg === '..' || seg === '.' || seg === '')) {
    throw new Error('Path traversal rejected in storage key.');
  }
  const resolved = path.resolve(normalizedBase, cleanedKey);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error('Storage key escapes media root directory.');
  }
  return resolved;
}

export function sha256Hex(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export class LocalDiskStorageAdapter implements StorageAdapter {
  readonly id: StorageProviderId = 'local_disk';
  private readonly baseDir: string;

  constructor(baseDir: string = DEFAULT_MEDIA_DIR) {
    this.baseDir = path.resolve(baseDir);
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  getBaseDir(): string {
    return this.baseDir;
  }

  async putObject(key: string, data: Buffer, _contentType: string): Promise<StoredObjectMeta> {
    const targetPath = resolveSafeStoragePath(this.baseDir, key);
    const parent = path.dirname(targetPath);
    if (!fs.existsSync(parent)) {
      fs.mkdirSync(parent, { recursive: true });
    }
    fs.writeFileSync(targetPath, data);
    return {
      provider: this.id,
      storageKey: key,
      sizeBytes: data.length,
      sha256: sha256Hex(data),
      publicUrl: null,
    };
  }

  async exists(key: string): Promise<boolean> {
    try {
      const targetPath = resolveSafeStoragePath(this.baseDir, key);
      return fs.existsSync(targetPath) && fs.statSync(targetPath).isFile();
    } catch {
      return false;
    }
  }

  async deleteObject(key: string): Promise<boolean> {
    const targetPath = resolveSafeStoragePath(this.baseDir, key);
    if (!fs.existsSync(targetPath)) return false;
    fs.unlinkSync(targetPath);
    return true;
  }

  getLocalPath(key: string): string | null {
    return resolveSafeStoragePath(this.baseDir, key);
  }

  async getSignedOrPublicUrl(_key: string): Promise<string | null> {
    return null; // Streamed through /api/media/:assetId/stream
  }

  async healthCheck(): Promise<StorageHealth> {
    try {
      if (!fs.existsSync(this.baseDir)) {
        fs.mkdirSync(this.baseDir, { recursive: true });
      }
      const probe = path.join(this.baseDir, '.healthcheck');
      fs.writeFileSync(probe, 'ok');
      fs.unlinkSync(probe);
      return {
        provider: this.id,
        configured: true,
        ok: true,
        detail: `Writable local media directory (${this.baseDir})`,
      };
    } catch (err) {
      return {
        provider: this.id,
        configured: true,
        ok: false,
        detail: err instanceof Error ? err.message : 'Local media storage check failed.',
      };
    }
  }
}

export class SupabaseStorageAdapter implements StorageAdapter {
  readonly id: StorageProviderId = 'supabase';
  private readonly url = (process.env.SUPABASE_URL ?? '').replace(/\/+$/, '');
  private readonly key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  private readonly bucket = process.env.SUPABASE_MEDIA_BUCKET ?? '';

  isConfigured(): boolean {
    return Boolean(this.url && this.key && this.bucket);
  }

  async putObject(storageKey: string, data: Buffer, contentType: string): Promise<StoredObjectMeta> {
    if (!this.isConfigured()) {
      throw new Error('Supabase Storage is not configured (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_MEDIA_BUCKET).');
    }
    const encodedKey = storageKey.split('/').map(encodeURIComponent).join('/');
    const endpoint = `${this.url}/storage/v1/object/${encodeURIComponent(this.bucket)}/${encodedKey}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.key}`,
        apikey: this.key,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(data),
    });
    if (!res.ok) {
      throw new Error(`Supabase upload failed (HTTP ${res.status})`);
    }
    const publicUrl = `${this.url}/storage/v1/object/public/${encodeURIComponent(this.bucket)}/${encodedKey}`;
    return {
      provider: this.id,
      storageKey,
      sizeBytes: data.length,
      sha256: sha256Hex(data),
      publicUrl,
    };
  }

  async exists(storageKey: string): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const encodedKey = storageKey.split('/').map(encodeURIComponent).join('/');
    const res = await fetch(
      `${this.url}/storage/v1/object/info/${encodeURIComponent(this.bucket)}/${encodedKey}`,
      { headers: { Authorization: `Bearer ${this.key}`, apikey: this.key } }
    );
    return res.ok;
  }

  async deleteObject(storageKey: string): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const res = await fetch(`${this.url}/storage/v1/object/${encodeURIComponent(this.bucket)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${this.key}`,
        apikey: this.key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prefixes: [storageKey] }),
    });
    return res.ok;
  }

  getLocalPath(_key: string): string | null {
    return null;
  }

  async getSignedOrPublicUrl(storageKey: string): Promise<string | null> {
    if (!this.isConfigured()) return null;
    const encodedKey = storageKey.split('/').map(encodeURIComponent).join('/');
    const res = await fetch(
      `${this.url}/storage/v1/object/sign/${encodeURIComponent(this.bucket)}/${encodedKey}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.key}`,
          apikey: this.key,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: 3600 }),
      }
    );
    if (!res.ok) return null;
    const body = (await res.json().catch(() => ({}))) as { signedURL?: string };
    return body.signedURL ? `${this.url}/storage/v1${body.signedURL}` : null;
  }

  async healthCheck(): Promise<StorageHealth> {
    if (!this.isConfigured()) {
      return {
        provider: this.id,
        configured: false,
        ok: false,
        detail: 'Requires SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_MEDIA_BUCKET.',
      };
    }
    try {
      const res = await fetch(`${this.url}/storage/v1/bucket/${encodeURIComponent(this.bucket)}`, {
        headers: { Authorization: `Bearer ${this.key}`, apikey: this.key },
      });
      return {
        provider: this.id,
        configured: true,
        ok: res.ok,
        detail: res.ok ? `Bucket "${this.bucket}" reachable` : `HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        provider: this.id,
        configured: true,
        ok: false,
        detail: err instanceof Error ? err.message : 'Supabase health check failed.',
      };
    }
  }
}

export class GcsStorageAdapter implements StorageAdapter {
  readonly id: StorageProviderId = 'gcs';
  private readonly bucket = process.env.GCS_BUCKET ?? '';
  private readonly token = process.env.GCS_ACCESS_TOKEN ?? '';

  isConfigured(): boolean {
    return Boolean(this.bucket && this.token);
  }

  async putObject(storageKey: string, data: Buffer, contentType: string): Promise<StoredObjectMeta> {
    if (!this.isConfigured()) {
      throw new Error('Google Cloud Storage is not configured (GCS_BUCKET, GCS_ACCESS_TOKEN).');
    }
    const url = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(this.bucket)}/o?uploadType=media&name=${encodeURIComponent(storageKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': contentType },
      body: new Uint8Array(data),
    });
    if (!res.ok) throw new Error(`GCS upload failed (HTTP ${res.status})`);
    return {
      provider: this.id,
      storageKey,
      sizeBytes: data.length,
      sha256: sha256Hex(data),
      publicUrl: `https://storage.googleapis.com/${encodeURIComponent(this.bucket)}/${storageKey.split('/').map(encodeURIComponent).join('/')}`,
    };
  }

  async exists(storageKey: string): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(this.bucket)}/o/${encodeURIComponent(storageKey)}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${this.token}` } });
    return res.ok;
  }

  async deleteObject(storageKey: string): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(this.bucket)}/o/${encodeURIComponent(storageKey)}`;
    const res = await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${this.token}` } });
    return res.ok;
  }

  getLocalPath(_key: string): string | null {
    return null;
  }

  async getSignedOrPublicUrl(storageKey: string): Promise<string | null> {
    if (!this.isConfigured()) return null;
    return `https://storage.googleapis.com/${encodeURIComponent(this.bucket)}/${storageKey.split('/').map(encodeURIComponent).join('/')}`;
  }

  async healthCheck(): Promise<StorageHealth> {
    if (!this.isConfigured()) {
      return {
        provider: this.id,
        configured: false,
        ok: false,
        detail: 'Requires GCS_BUCKET and GCS_ACCESS_TOKEN (or service account token exchange).',
      };
    }
    try {
      const res = await fetch(`https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(this.bucket)}`, {
        headers: { Authorization: `Bearer ${this.token}` },
      });
      return {
        provider: this.id,
        configured: true,
        ok: res.ok,
        detail: res.ok ? `GCS bucket "${this.bucket}" reachable` : `HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        provider: this.id,
        configured: true,
        ok: false,
        detail: err instanceof Error ? err.message : 'GCS health check failed.',
      };
    }
  }
}

export class R2StorageAdapter implements StorageAdapter {
  readonly id: StorageProviderId = 'r2';
  private readonly endpoint = (process.env.R2_ENDPOINT ?? '').replace(/\/+$/, '');
  private readonly bucket = process.env.R2_BUCKET ?? '';
  private readonly accessKeyId = process.env.R2_ACCESS_KEY_ID ?? '';
  private readonly secretKey = process.env.R2_SECRET_ACCESS_KEY ?? '';
  private readonly publicUrl = (process.env.R2_PUBLIC_URL ?? '').replace(/\/+$/, '');

  isConfigured(): boolean {
    return Boolean(this.endpoint && this.bucket && this.accessKeyId && this.secretKey);
  }

  private signHeaders(method: string, canonicalPath: string, payloadHash: string, contentType?: string) {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const region = 'auto';
    const service = 's3';
    const host = new URL(this.endpoint).host;
    const headers: Record<string, string> = {
      host,
      'x-amz-date': amzDate,
      'x-amz-content-sha256': payloadHash,
    };
    if (contentType) headers['content-type'] = contentType;
    const sortedKeys = Object.keys(headers).sort();
    const canonicalHeaders = sortedKeys.map((k) => `${k}:${headers[k]}\n`).join('');
    const signedHeaders = sortedKeys.join(';');
    const canonicalRequest = [method, canonicalPath, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
    const scope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      scope,
      crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
    ].join('\n');
    const hmac = (key: Buffer | string, msg: string) => crypto.createHmac('sha256', key).update(msg).digest();
    const kDate = hmac(`AWS4${this.secretKey}`, dateStamp);
    const kRegion = hmac(kDate, region);
    const kService = hmac(kRegion, service);
    const kSigning = hmac(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
    const authorization = `AWS4-HMAC-SHA256 Credential=${this.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
    return { ...headers, Authorization: authorization };
  }

  async putObject(storageKey: string, data: Buffer, contentType: string): Promise<StoredObjectMeta> {
    if (!this.isConfigured()) {
      throw new Error('Cloudflare R2 is not configured (R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY).');
    }
    const encodedKey = storageKey.split('/').map(encodeURIComponent).join('/');
    const canonicalPath = `/${encodeURIComponent(this.bucket)}/${encodedKey}`;
    const hash = sha256Hex(data);
    const headers = this.signHeaders('PUT', canonicalPath, hash, contentType);
    const res = await fetch(`${this.endpoint}${canonicalPath}`, {
      method: 'PUT',
      headers,
      body: new Uint8Array(data),
    });
    if (!res.ok) throw new Error(`R2 upload failed (HTTP ${res.status})`);
    return {
      provider: this.id,
      storageKey,
      sizeBytes: data.length,
      sha256: hash,
      publicUrl: this.publicUrl ? `${this.publicUrl}/${encodedKey}` : null,
    };
  }

  async exists(storageKey: string): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const encodedKey = storageKey.split('/').map(encodeURIComponent).join('/');
    const canonicalPath = `/${encodeURIComponent(this.bucket)}/${encodedKey}`;
    const emptyHash = sha256Hex(Buffer.alloc(0));
    const headers = this.signHeaders('HEAD', canonicalPath, emptyHash);
    const res = await fetch(`${this.endpoint}${canonicalPath}`, { method: 'HEAD', headers });
    return res.ok;
  }

  async deleteObject(storageKey: string): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const encodedKey = storageKey.split('/').map(encodeURIComponent).join('/');
    const canonicalPath = `/${encodeURIComponent(this.bucket)}/${encodedKey}`;
    const emptyHash = sha256Hex(Buffer.alloc(0));
    const headers = this.signHeaders('DELETE', canonicalPath, emptyHash);
    const res = await fetch(`${this.endpoint}${canonicalPath}`, { method: 'DELETE', headers });
    return res.ok;
  }

  getLocalPath(_key: string): string | null {
    return null;
  }

  async getSignedOrPublicUrl(storageKey: string): Promise<string | null> {
    if (!this.publicUrl) return null;
    const encodedKey = storageKey.split('/').map(encodeURIComponent).join('/');
    return `${this.publicUrl}/${encodedKey}`;
  }

  async healthCheck(): Promise<StorageHealth> {
    if (!this.isConfigured()) {
      return {
        provider: this.id,
        configured: false,
        ok: false,
        detail: 'Requires R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY.',
      };
    }
    try {
      const canonicalPath = `/${encodeURIComponent(this.bucket)}`;
      const headers = this.signHeaders('HEAD', canonicalPath, sha256Hex(Buffer.alloc(0)));
      const res = await fetch(`${this.endpoint}${canonicalPath}`, { method: 'HEAD', headers });
      return {
        provider: this.id,
        configured: true,
        ok: res.ok,
        detail: res.ok ? `R2 bucket "${this.bucket}" reachable` : `HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        provider: this.id,
        configured: true,
        ok: false,
        detail: err instanceof Error ? err.message : 'R2 health check failed.',
      };
    }
  }
}

let cachedAdapter: StorageAdapter | null = null;

export function getActiveStorageAdapter(): StorageAdapter {
  if (cachedAdapter) return cachedAdapter;
  const preferred = (process.env.STORAGE_PROVIDER ?? '').toLowerCase().trim();
  const r2 = new R2StorageAdapter();
  const gcs = new GcsStorageAdapter();
  const supa = new SupabaseStorageAdapter();

  if (preferred === 'r2' && r2.isConfigured()) cachedAdapter = r2;
  else if (preferred === 'gcs' && gcs.isConfigured()) cachedAdapter = gcs;
  else if (preferred === 'supabase' && supa.isConfigured()) cachedAdapter = supa;
  else if (r2.isConfigured()) cachedAdapter = r2;
  else if (gcs.isConfigured()) cachedAdapter = gcs;
  else if (supa.isConfigured()) cachedAdapter = supa;
  else cachedAdapter = new LocalDiskStorageAdapter();

  return cachedAdapter;
}

export function getLocalDiskAdapter(): LocalDiskStorageAdapter {
  return new LocalDiskStorageAdapter();
}

export function computeLocalStorageStats(baseDir: string = DEFAULT_MEDIA_DIR): {
  totalFiles: number;
  totalBytes: number;
  byFolder: Record<string, { files: number; bytes: number }>;
  relativeKeys: string[];
} {
  const result = {
    totalFiles: 0,
    totalBytes: 0,
    byFolder: {} as Record<string, { files: number; bytes: number }>,
    relativeKeys: [] as string[],
  };
  if (!fs.existsSync(baseDir)) return result;

  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && !entry.name.startsWith('.')) {
        const stat = fs.statSync(full);
        const rel = path.relative(baseDir, full).replace(/\\/g, '/');
        const folder = rel.includes('/') ? rel.split('/')[0] : 'root';
        result.totalFiles += 1;
        result.totalBytes += stat.size;
        result.relativeKeys.push(rel);
        const cur = result.byFolder[folder] ?? { files: 0, bytes: 0 };
        cur.files += 1;
        cur.bytes += stat.size;
        result.byFolder[folder] = cur;
      }
    }
  };
  walk(baseDir);
  return result;
}
