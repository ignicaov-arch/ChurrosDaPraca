import { useState, type FormEvent } from 'react';
import { adminApi, ApiError } from '../../shared/api/client';
import { ShieldLockIcon } from '../../shared/icons/ChurrosIcons';

interface AdminLoginGateProps {
  onAuthenticated: (csrfToken: string) => void;
  onNavigate: (path: string) => void;
}

export function AdminLoginGate({ onAuthenticated, onNavigate }: AdminLoginGateProps) {
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleAdminLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminApi.login(token);
      setToken('');
      onAuthenticated(res.csrfToken);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setError(`Muitas tentativas. Aguarde ${err.retryAfterSec ?? 60}s.`);
      } else {
        setError(err instanceof ApiError ? err.message : 'Falha na autenticação.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-[32px] bg-[#FAF6F2] p-6 text-[#1F140E] shadow-2xl border border-[#E8A85A]/30 sm:p-8">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#24160E] text-[#E8A85A]">
          <ShieldLockIcon size={24} />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9A4707]">
            Acesso Restrito
          </p>
          <h1 className="text-xl font-semibold text-[#1F140E]">Painel Super Admin</h1>
        </div>
      </div>

      <form onSubmit={handleAdminLoginSubmit} className="space-y-4">
        <div>
          <label htmlFor="admin-token" className="mb-1 block text-xs font-semibold text-[#4A3528]">
            Token de acesso
          </label>
          <div className="relative">
            <input
              id="admin-token"
              type={showToken ? 'text' : 'password'}
              required
              autoComplete="one-time-code"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Digite seu token"
              className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-white px-3.5 pr-20 text-base text-[#1F140E] focus:border-[#B45309] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowToken((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] rounded-lg px-2.5 text-xs font-semibold text-[#5E473A] hover:bg-[#EFE6DD] cursor-pointer"
            >
              {showToken ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 border border-red-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="min-h-[48px] w-full rounded-full bg-[#24160E] px-6 text-base font-semibold text-[#FAF6F2] hover:bg-[#3A2215] disabled:opacity-60 cursor-pointer"
        >
          {loading ? 'Validando...' : 'Entrar no painel'}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="min-h-[44px] w-full text-xs font-semibold text-[#5E473A] hover:text-[#1F140E] cursor-pointer"
        >
          Voltar para a tela do cliente
        </button>
      </form>
    </section>
  );
}
