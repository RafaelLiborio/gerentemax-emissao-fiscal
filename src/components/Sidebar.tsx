import React from 'react';
import type { Filial } from '../engine/types.ts';
import { formatDocId } from '../engine/validators/format.ts';
import {
  BookOpen,
  ClipboardCheck,
  FileCode2,
  FileSpreadsheet,
  Home,
  ListFilter,
  Receipt,
  Route,
  ScrollText,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';

export type NavView =
  | 'dashboard'
  | 'viagem'
  | 'lista'
  | 'cte'
  | 'mdfe'
  | 'ciot'
  | 'nfse'
  | 'nfe'
  | 'catalogo'
  | 'aceite';

const NAV_GROUPS: {
  title: string;
  items: { id: NavView; label: string; icon: React.ReactNode; accent: string; badge?: string }[];
}[] = [
  {
    title: 'Operação',
    items: [
      { id: 'dashboard', label: 'Início & CRM', icon: <Home className="w-4 h-4" />, accent: '#0D9488' },
      { id: 'viagem', label: 'Viagem V-024', icon: <Route className="w-4 h-4" />, accent: '#0D9488', badge: 'F113' },
      { id: 'lista', label: 'Lista Fiscal', icon: <ListFilter className="w-4 h-4" />, accent: '#0284C7' },
    ],
  },
  {
    title: 'Documentos Fiscais',
    items: [
      { id: 'cte', label: 'CT-e · 57', icon: <Truck className="w-4 h-4" />, accent: '#4F46E5' },
      { id: 'mdfe', label: 'MDF-e · 58', icon: <FileSpreadsheet className="w-4 h-4" />, accent: '#0D9488' },
      { id: 'ciot', label: 'CIOT · ANTT', icon: <ScrollText className="w-4 h-4" />, accent: '#D97706' },
      { id: 'nfse', label: 'NFS-e · DPS', icon: <Receipt className="w-4 h-4" />, accent: '#7C3AED' },
      { id: 'nfe', label: 'NF-e · 55', icon: <FileCode2 className="w-4 h-4" />, accent: '#0284C7' },
    ],
  },
  {
    title: 'Especificação & QA',
    items: [
      { id: 'catalogo', label: 'Catálogo de Tags', icon: <BookOpen className="w-4 h-4" />, accent: '#64748B', badge: '2.320' },
      { id: 'aceite', label: 'Casos de Aceite', icon: <ClipboardCheck className="w-4 h-4" />, accent: '#10B981', badge: '14' },
    ],
  },
];

export function Sidebar({
  activeView,
  activeFilial,
  onSelect,
  mobileOpen,
  onCloseMobile,
  pendingCount,
  viagemHasF113,
}: {
  activeView: NavView;
  activeFilial: Filial;
  onSelect: (v: NavView) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  pendingCount: number;
  viagemHasF113: boolean;
}) {
  const navContent = (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center justify-between px-4 py-3.5 lg:hidden border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <span className="font-extrabold text-sm tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Navegação Fiscal
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fechar menu"
          className="p-1.5 rounded-lg cursor-pointer hover:bg-[var(--surface-subtle)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div
              className="px-2.5 mb-2 text-[10px] font-bold uppercase tracking-[0.1em]"
              style={{ color: 'var(--text-muted)' }}
            >
              {group.title}
            </div>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const isActive = activeView === item.id;
                const badgeText =
                  item.id === 'lista'
                    ? pendingCount > 0 ? String(pendingCount) : undefined
                    : item.id === 'viagem'
                      ? viagemHasF113 ? 'F113' : undefined
                      : item.badge;
                const isAlertBadge =
                  (item.id === 'lista' && pendingCount > 0) ||
                  (item.id === 'viagem' && viagemHasF113);

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item.id);
                        onCloseMobile();
                      }}
                      className="relative w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer text-left group"
                      style={{
                        background: isActive ? 'var(--brand-mint)' : 'transparent',
                        color: isActive ? 'var(--brand-teal-deep)' : 'var(--text-secondary)',
                      }}
                    >
                      {isActive && (
                        <span
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full"
                          style={{ background: 'var(--brand-teal)' }}
                        />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0 truncate">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                          style={{
                            background: isActive
                              ? 'color-mix(in srgb, var(--brand-teal) 18%, transparent)'
                              : 'var(--surface-subtle)',
                            color: isActive ? 'var(--brand-teal-deep)' : item.accent,
                          }}
                        >
                          {item.icon}
                        </span>
                        <span className={`truncate ${isActive ? 'font-bold' : 'group-hover:text-[var(--text-primary)]'}`}>
                          {item.label}
                        </span>
                      </span>
                      {badgeText && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 tabular-nums border"
                          style={
                            isAlertBadge
                              ? {
                                  background: 'var(--status-error-bg)',
                                  color: 'var(--status-error-text)',
                                  borderColor: 'var(--status-error-border)',
                                }
                              : isActive
                                ? {
                                    background: 'var(--surface-card)',
                                    color: 'var(--brand-teal-deep)',
                                    borderColor: 'var(--brand-mint-border)',
                                  }
                                : {
                                    background: 'var(--surface-subtle)',
                                    color: 'var(--text-muted)',
                                    borderColor: 'var(--border-subtle)',
                                  }
                          }
                        >
                          {badgeText}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Pinned Branch & Certificate Status Card */}
      <div className="p-3 border-t space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div
          className="rounded-xl p-3 border text-[11px] space-y-1.5"
          style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              Certificado A1
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'var(--status-ok-bg)', color: 'var(--status-ok-text)' }}>
              Válido
            </span>
          </div>
          <div className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
            CNPJ {formatDocId(activeFilial.cnpj)}
          </div>
          <div className="flex items-center justify-between text-[10px]" style={{ color: 'var(--text-muted)' }}>
            <span>RNTRC {activeFilial.rntrc}</span>
            <span className="tabular-nums">Val. {activeFilial.certificadoValidade.slice(0, 7)}</span>
          </div>
        </div>
        <div className="px-1 text-[10px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Regras <code className="font-semibold">v2026.12.29-v1.0</code> · Simulação local sem transmissão real.
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className="hidden lg:block w-64 shrink-0 border-r sticky top-[61px] h-[calc(100vh-61px)] no-print"
        style={{ background: 'var(--surface-card)', borderColor: 'var(--border-subtle)' }}
      >
        {navContent}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]" onClick={onCloseMobile} />
          <aside
            className="relative z-50 w-72 max-w-[86vw] h-full shadow-2xl"
            style={{ background: 'var(--surface-card)' }}
          >
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
