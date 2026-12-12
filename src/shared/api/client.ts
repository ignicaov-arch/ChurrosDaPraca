import type {
  AdminCustomerDetailDto,
  AdminCustomerDto,
  AdminOverviewDto,
  AuditLogDto,
  CustomerCardDto,
  PublicProgramConfig
} from '../types';

const API_BASE = '/cupom/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly retryAfterSec?: number
  ) {
    super(message);
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init?.headers
    }
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    const retry = res.headers.get('retry-after');
    throw new ApiError(
      res.status,
      data.error || 'Erro ao comunicar com o servidor.',
      retry ? Number.parseInt(retry, 10) : undefined
    );
  }
  return data;
}

export const publicApi = {
  getConfig: () => requestJson<PublicProgramConfig>(`${API_BASE}/public/config`),
  getMe: () => requestJson<CustomerCardDto>(`${API_BASE}/customers/me`),
  register: (payload: Record<string, unknown>) =>
    requestJson<CustomerCardDto>(`${API_BASE}/customers/register`, {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify(payload)
    }),
  lookup: (payload: Record<string, unknown>) =>
    requestJson<CustomerCardDto>(`${API_BASE}/customers/lookup`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  logout: () => requestJson<{ ok: boolean }>(`${API_BASE}/customers/me/logout`, { method: 'POST' }),
  exportMe: () => requestJson<Record<string, unknown>>(`${API_BASE}/customers/me/export`),
  deleteMe: () => requestJson<{ anonymized: boolean }>(`${API_BASE}/customers/me`, { method: 'DELETE' })
};

export const adminApi = {
  login: (token: string) =>
    requestJson<{ authenticated: boolean; csrfToken: string }>(`${API_BASE}/admin/login`, {
      method: 'POST',
      body: JSON.stringify({ token })
    }),
  me: () => requestJson<{ authenticated: boolean; csrfToken: string }>(`${API_BASE}/admin/me`),
  logout: (csrf: string) =>
    requestJson<{ ok: boolean }>(`${API_BASE}/admin/logout`, {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrf }
    }),
  revokeAll: (csrf: string) =>
    requestJson<{ revoked: boolean }>(`${API_BASE}/admin/sessions/revoke-all`, {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrf }
    }),
  getOverview: () => requestJson<AdminOverviewDto>(`${API_BASE}/admin/overview`),
  getCustomers: (search: string, filter: 'all' | 'ready') =>
    requestJson<{ customers: AdminCustomerDto[]; pointsRequired: number }>(
      `${API_BASE}/admin/customers?search=${encodeURIComponent(search)}&filter=${filter}&limit=30`
    ),
  getCustomerDetail: (id: string) =>
    requestJson<AdminCustomerDetailDto>(`${API_BASE}/admin/customers/${encodeURIComponent(id)}`),
  awardPoints: (id: string, payload: Record<string, unknown>, csrf: string) =>
    requestJson<{ pointsBalance: number; lifetimePoints: number }>(
      `${API_BASE}/admin/customers/${encodeURIComponent(id)}/points`,
      {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrf, 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify(payload)
      }
    ),
  redeemReward: (id: string, note: string, csrf: string) =>
    requestJson<{ receiptCode: string; pointsBalance: number }>(
      `${API_BASE}/admin/customers/${encodeURIComponent(id)}/redeem`,
      {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrf, 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ note })
      }
    ),
  getSettings: () => requestJson<PublicProgramConfig>(`${API_BASE}/admin/settings`),
  updateSettings: (payload: Record<string, unknown>, csrf: string) =>
    requestJson<PublicProgramConfig>(`${API_BASE}/admin/settings`, {
      method: 'PUT',
      headers: { 'X-CSRF-Token': csrf },
      body: JSON.stringify(payload)
    }),
  uploadMedia: (file: File, target: 'hero' | 'logo', csrf: string) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('target', target);
    return requestJson<{ heroImageKey?: string; logoImageKey?: string; mime: string }>(
      `${API_BASE}/admin/media/upload`,
      {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrf },
        body: fd
      }
    );
  },
  resetLogo: (csrf: string) =>
    requestJson<{ logoImageKey: string }>(`${API_BASE}/admin/media/logo`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrf }
    }),
  getAuditLogs: () => requestJson<{ logs: AuditLogDto[] }>(`${API_BASE}/admin/audit-logs`)
};
