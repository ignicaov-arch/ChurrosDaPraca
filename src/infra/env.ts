export interface WorkerEnv {
  DB: D1Database;
  LOYALTY_KV: KVNamespace;
  MEDIA_BUCKET: R2Bucket;
  ASSETS?: Fetcher;
  APP_PUBLIC_URL: string;
  APP_ENVIRONMENT: string;
  ADMIN_ACCESS_TOKEN: string;
  SESSION_SECRET: string;
  CSRF_SECRET: string;
  IP_HMAC_SECRET: string;
}

const MIN_LENGTHS: Partial<Record<keyof WorkerEnv, number>> = {
  ADMIN_ACCESS_TOKEN: 8,
  SESSION_SECRET: 32,
  CSRF_SECRET: 32,
  IP_HMAC_SECRET: 32,
  APP_PUBLIC_URL: 8
};

export function assertRuntimeSecrets(env: WorkerEnv): void {
  const required: Array<keyof WorkerEnv> = [
    'ADMIN_ACCESS_TOKEN',
    'SESSION_SECRET',
    'CSRF_SECRET',
    'IP_HMAC_SECRET',
    'APP_PUBLIC_URL'
  ];
  for (const key of required) {
    const val = env[key];
    const minLen = MIN_LENGTHS[key] ?? 1;
    if (typeof val !== 'string' || val.trim().length < minLen) {
      throw new Error(`CRITICAL_BOOT_ERROR: Invalid or missing secret ${String(key)}`);
    }
  }
}

export function isHttpsOrigin(env: WorkerEnv): boolean {
  return env.APP_PUBLIC_URL.startsWith('https://');
}
