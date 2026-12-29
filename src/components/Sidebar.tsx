import React from 'react';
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

const NAV_GROUPS: { title: string; items: { id: NavView; label: string; icon: React.ReactNode; badge?: string }[] }[] = [
  {
    title: 'Operação',
    items: [
      { id: 'dashboard', label: 'Início & CRM', icon: <Home className="w-4 h-4" /> },
      { id: 'viagem', label: 'Viagem V-024', icon: <Route className="w-4 h-4" />, badge: 'F113' },
      { id: 'lista', label: 'Lista Fiscal', icon: <ListFilter className="w-4 h-4" /> },
    ],
  },
  {
    title: 'Documentos',
    items: [
      { id: 'cte', label: 'CT-e · 57', icon: <Truck className="w-4 h-4" /> },
      { id: 'mdfe', label: 'MDF-e · 58', icon: <FileSpreadsheet className="w-4 h-4" /> },
      { id: 'ciot', label: 'CIOT · ANTT', icon: <ScrollText className="w-4 h-4" /> },
      { id: 'nfse', label: 'NFS-e · DPS', icon: <Receipt className="w-4 h-4" /> },
      { id: 'nfe', label: 'NF-e · 55', icon: <FileCode2 className="w-4 h-4" /> },
    ],
  },
  {
    title: 'Especificação & QA',
    items: [
      { id: 'catalogo', label: 'Catálogo de Tags', icon: <BookOpen className="w-4 h-4" />, badge: '2.320' },
      { id: 'aceite', label: 'Casos de Aceite', icon: <ClipboardCheck className="w-4 h-4" />, badge: '14' },
    ],
  },
];

export function Sidebar({
  activeView,
  onSelect,
  mobileOpen,
  onCloseMobile,
  pendingCount,
  viagemHasF113,
}: {
  activeView: NavView;
  onSelect: (v: NavView) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  pendingCount: number;
  viagemHasF113: boolean;
}) {
  const navContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 lg:hidden border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Navegação Fiscal</span>
        <button type="button" onClick={onCloseMobile} aria-label="Fechar menu" className="p-1 rounded cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {group.title}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = activeView === item.id;
                const badgeText =
                  item.id === 'lista'
                    ? pendingCount > 0 ? String(pendingCount) : undefined
                    : item.id === 'viagem'
                      ? viagemHasF113 ? 'F113' : undefined
                      : item.badge;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item.id);
                        onCloseMobile();
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left"
                      style={{
                        background: isActive ? 'var(--brand-navy)' : 'transparent',
                        color: isActive ? '#FFFFFF' : 'var(--text-primary)',
                      }}
                    >
                      <span className="flex items-center gap-2.5 min-w-0 truncate">
                        <span className={isActive ? 'text-[#5CE1CE]' : ''} style={!isActive ? { color: 'var(--text-muted)' } : undefined}>
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badgeText && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0"
                          style={{
                            background: isActive
                              ? 'rgba(92,225,206,0.2)'
                              : item.id === 'lista'
                                ? 'var(--status-error-bg)'
                                : 'var(--surface-subtle)',
                            color: isActive
                              ? '#5CE1CE'
                              : item.id === 'lista'
                                ? 'var(--status-error-text)'
                                : 'var(--text-secondary)',
                          }}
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
      <div className="p-3 border-t text-[11px] leading-relaxed" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
        <div className="font-semibold" style={{ color: 'var(--text-secondary)' }}>Regras v2026.12.29-v1.0</div>
        Dados fictícios para validação. Sem transmissão real à SEFAZ/ANTT.
      </div>
    </div>
  );

  return (
    <>
      <aside
        className="hidden lg:block w-60 shrink-0 border-r sticky top-[54px] h-[calc(100vh-54px)] no-print"
        style={{ background: 'var(--surface-card)', borderColor: 'var(--border-subtle)' }}
      >
        {navContent}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={onCloseMobile} />
          <aside
            className="relative z-50 w-64 max-w-[85vw] h-full shadow-2xl"
            style={{ background: 'var(--surface-card)' }}
          >
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
