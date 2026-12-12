import type { ReactNode } from 'react';
import { BrandMark } from '../../shared/BrandMark';
import { ShieldLockIcon } from '../../shared/icons/ChurrosIcons';
import type { PublicProgramConfig } from '../../shared/types';

interface HeroBackdropProps {
  config: PublicProgramConfig;
  isAdmin?: boolean;
  onNavigate: (path: string) => void;
  children: ReactNode;
}

export function HeroBackdrop({ config, isAdmin = false, onNavigate, children }: HeroBackdropProps) {
  const imageSrc = `/cupom/media/${config.heroImageKey}`;

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#180d07]">
      <img
        src={imageSrc}
        onError={(e) => {
          const el = e.currentTarget;
          if (!el.dataset.fallback) {
            el.dataset.fallback = '1';
            el.src = '/cupom/images/churros-hero.webp';
          }
        }}
        alt={config.brandName}
        width={1920}
        height={1080}
        fetchPriority="high"
        loading="eager"
        className="fixed inset-0 h-full w-full object-cover object-center"
      />

      <div
        aria-hidden="true"
        className="fixed inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(20,11,6,0.74) 0%, rgba(20,11,6,0.68) 45%, rgba(20,11,6,0.88) 100%)'
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-7xl flex-col px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
        <header className="no-print flex flex-wrap items-center justify-between gap-3">
          <a
            href="/cupom"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/cupom');
            }}
            style={{ color: '#FAF6F2', textDecoration: 'none', backgroundColor: config.surfaceDarkColor }}
            className="inline-flex items-center gap-3 rounded-full px-4 py-2 text-[#FAF6F2] border border-[#E8A85A]/30 cursor-pointer"
          >
            <BrandMark config={config} size={22} />
            <span className="text-sm font-semibold tracking-tight sm:text-base">
              {config.brandName}
            </span>
          </a>

          <nav className="flex items-center gap-2">
            <a
              href="/cupom/privacidade"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/cupom/privacidade');
              }}
              style={{ color: '#FAF6F2', textDecoration: 'none' }}
              className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-xs font-medium text-[#FAF6F2]/90 hover:bg-white/10 transition-colors cursor-pointer sm:text-sm"
            >
              Privacidade
            </a>
            <a
              href="/adminchurros"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/adminchurros');
              }}
              aria-label="Acessar painel administrativo"
              style={{ color: '#FAF6F2', textDecoration: 'none', backgroundColor: config.surfaceDarkColor }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-xs font-medium text-[#FAF6F2] border border-white/15 hover:opacity-90 transition-opacity cursor-pointer sm:text-sm"
            >
              <ShieldLockIcon size={16} className="text-[#E8A85A]" />
              <span>Admin</span>
            </a>
          </nav>
        </header>

        <main
          className={`flex flex-1 justify-center py-6 sm:py-8 ${
            isAdmin ? 'items-start' : 'items-center'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
