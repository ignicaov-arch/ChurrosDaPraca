import type {
  AdminCustomerDetailDto,
  AdminCustomerDto,
  AdminOverviewDto,
  AuditLogDto,
  CustomerCardDto,
  PublicProgramConfig
} from '../types';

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
  getConfig: () => requestJson<PublicProgramConfig>('/api/public/config'),
  getMe: () => requestJson<CustomerCardDto>('/api/customers/me'),
  register: (payload: Record<string, unknown>) =>
    requestJson<CustomerCardDto>('/api/customers/register', {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify(payload)
    }),
  lookup: (payload: Record<string, unknown>) =>
    requestJson<CustomerCardDto>('/api/customers/lookup', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  logout: () => requestJson<{ ok: boolean }>('/api/customers/me/logout', { method: 'POST' }),
  exportMe: () => requestJson<Record<string, unknown>>('/api/customers/me/export'),
  deleteMe: () => requestJson<{ anonymized: boolean }>('/api/customers/me', { method: 'DELETE' })
};

export const adminApi = {
  login: (token: string) =>
    requestJson<{ authenticated: boolean; csrfToken: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ token })
    }),
  me: () => requestJson<{ authenticated: boolean; csrfToken: string }>('/api/admin/me'),
  logout: (csrf: string) =>
    requestJson<{ ok: boolean }>('/api/admin/logout', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrf }
    }),
  revokeAll: (csrf: string) =>
    requestJson<{ revoked: boolean }>('/api/admin/sessions/revoke-all', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrf }
    }),
  getOverview: () => requestJson<AdminOverviewDto>('/api/admin/overview'),
  getCustomers: (search: string, filter: 'all' | 'ready') =>
    requestJson<{ customers: AdminCustomerDto[]; pointsRequired: number }>(
      `/api/admin/customers?search=${encodeURIComponent(search)}&filter=${filter}&limit=30`
    ),
  getCustomerDetail: (id: string) =>
    requestJson<AdminCustomerDetailDto>(`/api/admin/customers/${encodeURIComponent(id)}`),
  awardPoints: (id: string, payload: Record<string, unknown>, csrf: string) =>
    requestJson<{ pointsBalance: number; lifetimePoints: number }>(
      `/api/admin/customers/${encodeURIComponent(id)}/points`,
      {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrf, 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify(payload)
      }
    ),
  redeemReward: (id: string, note: string, csrf: string) =>
    requestJson<{ receiptCode: string; pointsBalance: number }>(
      `/api/admin/customers/${encodeURIComponent(id)}/redeem`,
      {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrf, 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ note })
      }
    ),
  getSettings: () => requestJson<PublicProgramConfig>('/api/admin/settings'),
  updateSettings: (payload: Record<string, unknown>, csrf: string) =>
    requestJson<PublicProgramConfig>('/api/admin/settings', {
      method: 'PUT',
      headers: { 'X-CSRF-Token': csrf },
      body: JSON.stringify(payload)
    }),
  uploadHeroImage: (file: File, csrf: string) => {
    const fd = new FormData();
    fd.append('file', file);
    return requestJson<{ heroImageKey: string; mime: string }>('/api/admin/media/upload', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrf },
      body: fd
    });
  },
  getAuditLogs: () => requestJson<{ logs: AuditLogDto[] }>('/api/admin/audit-logs')
};
