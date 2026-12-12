import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { WorkerEnv } from '../../src/infra/env';

function createD1Adapter(sqlite: DatabaseSync): D1Database {
  const makePrepared = (sql: string, bound: unknown[] = []) => ({
    bind: (...args: unknown[]) => makePrepared(sql, args),
    first: async <T = unknown>() => {
      const row = sqlite.prepare(sql).get(...(bound as never[]));
      return (row ?? null) as T | null;
    },
    all: async <T = unknown>() => {
      const results = sqlite.prepare(sql).all(...(bound as never[]));
      return { results: results as T[], success: true, meta: { duration: 0 } };
    },
    run: async () => {
      const info = sqlite.prepare(sql).run(...(bound as never[]));
      return {
        success: true,
        meta: { changes: Number(info.changes), last_row_id: Number(info.lastInsertRowid), duration: 0 }
      };
    },
    raw: async () => []
  });

  return {
    prepare: (sql: string) => makePrepared(sql) as unknown as D1PreparedStatement,
    batch: async (stmts: D1PreparedStatement[]) => {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const out: D1Result[] = [];
        for (const s of stmts) {
          out.push(await s.run());
        }
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    exec: async (sql: string) => {
      sqlite.exec(sql);
      return { count: 1, duration: 0 };
    },
    dump: async () => new ArrayBuffer(0)
  } as unknown as D1Database;
}

function createKvAdapter(): KVNamespace {
  const store = new Map<string, string>();
  return {
    get: async (key: string, type?: string) => {
      const val = store.get(key);
      if (val === undefined) return null;
      return type === 'json' ? JSON.parse(val) : val;
    },
    put: async (key: string, value: string) => {
      store.set(key, value);
    },
    delete: async (key: string) => {
      store.delete(key);
    }
  } as unknown as KVNamespace;
}

function createR2Adapter(): R2Bucket {
  const bucket = new Map<string, { body: Uint8Array; httpMetadata?: R2HTTPMetadata }>();
  return {
    put: async (key: string, value: ArrayBuffer | Uint8Array, opts?: R2PutOptions) => {
      const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
      bucket.set(key, { body: bytes, httpMetadata: opts?.httpMetadata as R2HTTPMetadata });
      return {} as R2Object;
    },
    get: async (key: string) => {
      const item = bucket.get(key);
      if (!item) return null;
      return {
        body: item.body.buffer.slice(item.body.byteOffset, item.body.byteOffset + item.body.byteLength),
        httpMetadata: item.httpMetadata
      } as unknown as R2ObjectBody;
    }
  } as unknown as R2Bucket;
}

export function createTestEnv(): { env: WorkerEnv; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  const migrationSql = fs.readFileSync(
    path.resolve(process.cwd(), 'migrations/0001_init.sql'),
    'utf8'
  );
  sqlite.exec(migrationSql);

  const env: WorkerEnv = {
    DB: createD1Adapter(sqlite),
    LOYALTY_KV: createKvAdapter(),
    MEDIA_BUCKET: createR2Adapter(),
    APP_PUBLIC_URL: 'https://cupom-fidelidade.test/cupom',
    APP_ENVIRONMENT: 'test',
    ADMIN_ACCESS_TOKEN: '99999999999',
    SESSION_SECRET: 'test-session-secret-0123456789abcdef0123456789abcdef',
    CSRF_SECRET: 'test-csrf-secret-0123456789abcdef0123456789abcdef',
    IP_HMAC_SECRET: 'test-ip-hmac-secret-0123456789abcdef0123456789ab'
  };

  return { env, sqlite };
}

export function extractCookie(res: Response, name: string): string {
  const raw = res.headers.get('set-cookie') || '';
  const match = raw.match(new RegExp(`${name}=([^;]+)`));
  return match ? `${name}=${match[1]}` : '';
}
