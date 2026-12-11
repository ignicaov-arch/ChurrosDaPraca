const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export async function hmacSha256Bytes(secret: string, data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return new Uint8Array(sig);
}

export async function hmacSha256Hex(secret: string, data: string): Promise<string> {
  const bytes = await hmacSha256Bytes(secret, data);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function verifyAdminTokenConstantTime(
  candidateRaw: string,
  expectedRaw: string,
  pepper: string
): Promise<boolean> {
  const candidate = candidateRaw.trim();
  const expected = expectedRaw.trim();
  if (!candidate || !expected) return false;
  const [h1, h2] = await Promise.all([
    hmacSha256Bytes(pepper, candidate),
    hmacSha256Bytes(pepper, expected)
  ]);
  return constantTimeEqual(h1, h2);
}

export interface SessionClaims {
  sub: string;
  role: 'admin' | 'member';
  jti: string;
  epoch: number;
  iss: string;
  aud: string;
  iat: number;
  exp: number;
}

export async function signSessionToken(
  claims: Omit<SessionClaims, 'iss' | 'aud' | 'iat' | 'exp'>,
  secret: string,
  ttlSeconds: number
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payload = toBase64Url(
    encoder.encode(
      JSON.stringify({
        ...claims,
        iss: 'churros-da-praca',
        aud: 'churros-loyalty',
        iat: now,
        exp: now + ttlSeconds
      })
    )
  );
  const sig = toBase64Url(await hmacSha256Bytes(secret, `${header}.${payload}`));
  return `${header}.${payload}.${sig}`;
}

export async function verifySessionToken(
  token: string,
  secret: string,
  expectedRole: 'admin' | 'member'
): Promise<SessionClaims | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, p, s] = parts;
  const hBytes = fromBase64Url(h);
  const pBytes = fromBase64Url(p);
  const sBytes = fromBase64Url(s);
  if (!hBytes || !pBytes || !sBytes) return null;

  const expectedSig = await hmacSha256Bytes(secret, `${h}.${p}`);
  if (!constantTimeEqual(sBytes, expectedSig)) return null;

  try {
    const header = JSON.parse(new TextDecoder().decode(hBytes)) as { alg?: string };
    if (header.alg !== 'HS256') return null;
    const claims = JSON.parse(new TextDecoder().decode(pBytes)) as SessionClaims;
    const now = Math.floor(Date.now() / 1000);
    if (
      claims.role !== expectedRole ||
      claims.iss !== 'churros-da-praca' ||
      claims.aud !== 'churros-loyalty' ||
      typeof claims.exp !== 'number' ||
      claims.exp <= now
    ) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export function normalizeIpBucket(rawIp: string | undefined): string {
  const ip = (rawIp || '0.0.0.0').trim();
  if (!ip.includes(':')) return ip;
  const blocks = ip.split(':').slice(0, 4).join(':');
  return `${blocks}::/64`;
}

function canonicalize(val: unknown): string {
  if (val === null || typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return `[${val.map(canonicalize).join(',')}]`;
  const rec = val as Record<string, unknown>;
  return `{${Object.keys(rec)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonicalize(rec[k])}`)
    .join(',')}}`;
}

export async function canonicalJsonSha256(payload: unknown): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(canonicalize(payload ?? {})));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
