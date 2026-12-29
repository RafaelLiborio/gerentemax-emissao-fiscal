import React from 'react';
import type { Ambiente, Filial, ModeloCodigo, NetworkSimMode, PerfilAcesso } from '../engine/types.ts';
import { AlertOctagon, Building2, Menu, Moon, Shield, Sun, Wifi, WifiOff } from 'lucide-react';

export function TopBar({
  filiais,
  activeFilial,
  activeAmbiente,
  activeModelo,
  perfil,
  networkMode,
  theme,
  onChangeFilial,
  onChangeAmbiente,
  onChangePerfil,
  onChangeNetworkMode,
  onToggleTheme,
  onOpenMobileMenu,
}: {
  filiais: Filial[];
  activeFilial: Filial;
  activeAmbiente: Ambiente;
  activeModelo: ModeloCodigo;
  perfil: PerfilAcesso;
  networkMode: NetworkSimMode;
  theme: 'light' | 'dark';
  onChangeFilial: (id: string) => void;
  onChangeAmbiente: (amb: Ambiente) => void;
  onChangePerfil: (p: PerfilAcesso) => void;
  onChangeNetworkMode: (m: NetworkSimMode) => void;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
}) {
  const serieCfg = activeFilial.series.find(
    (s) => s.modelo === activeModelo && s.ambiente === activeAmbiente
  );
  const isProd = activeAmbiente === 'producao';

  return (
    <header
      className="sticky top-0 z-30 gm-glass border-b px-3 sm:px-5 py-2.5 no-print"
      style={{ borderColor: 'var(--border-subtle)', boxShadow: 'var(--shadow-xs)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 max-w-[1640px] mx-auto">
        {/* Brand lockup */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir navegação"
            className="lg:hidden p-2 rounded-xl border cursor-pointer shrink-0 transition-colors hover:bg-[var(--surface-subtle)]"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          >
            <Menu className="w-4 h-4" />
          </button>

          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
            style={{
              background: 'linear-gradient(135deg, #0B2540 0%, #0D9488 100%)',
            }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
              <path
                d="M4 12.5L9.5 7L14 11.5L20 5.5"
                stroke="#5EEAD4"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M4 18.5H20"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.85"
              />
              <circle cx="9.5" cy="7" r="1.6" fill="#FFFFFF" />
              <circle cx="14" cy="11.5" r="1.6" fill="#FFFFFF" />
            </svg>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold tracking-tight truncate" style={{ color: 'var(--text-primary)' }}>
                GerenteMax
              </span>
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md hidden sm:inline-block"
                style={{ background: 'var(--brand-mint)', color: 'var(--brand-teal-deep)' }}
              >
                Fiscal
              </span>
            </div>
            <div className="text-[11px] truncate leading-tight" style={{ color: 'var(--text-muted)' }}>
              Emissão Fiscal &amp; Gestão de Fretes
            </div>
          </div>

          <span
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border ml-1"
            style={
              isProd
                ? {
                    background: 'var(--status-error-bg)',
                    borderColor: 'var(--status-error-border)',
                    color: 'var(--status-error-text)',
                  }
                : {
                    background: 'var(--brand-mint)',
                    borderColor: 'var(--brand-mint-border)',
                    color: 'var(--brand-teal-deep)',
                  }
            }
          >
            <span
              className={`w-1.5 h-1.5 rounded-full gm-pulse-dot ${isProd ? 'bg-red-500' : 'bg-teal-500'}`}
            />
            {isProd ? 'PRODUÇÃO · Isolado' : 'SIMULAÇÃO · Homolog.'}
          </span>
        </div>

        {/* Context controls */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs">
          <label className="sr-only" htmlFor="ctx-filial">Filial ativa</label>
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border"
            style={{ background: 'var(--surface-card)', borderColor: 'var(--border-subtle)', boxShadow: 'var(--shadow-xs)' }}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--brand-teal)' }} />
            <select
              id="ctx-filial"
              value={activeFilial.id}
              onChange={(e) => onChangeFilial(e.target.value)}
              className="bg-transparent text-xs font-semibold outline-none max-w-[180px] sm:max-w-[235px] truncate cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              {filiais.map((f) => (
                <option key={f.id} value={f.id} className="text-slate-900">
                  {f.codigo} · {f.xMun}/{f.uf}
                </option>
              ))}
            </select>
          </div>

          <label className="sr-only" htmlFor="ctx-ambiente">Ambiente</label>
          <select
            id="ctx-ambiente"
            value={activeAmbiente}
            onChange={(e) => onChangeAmbiente(e.target.value as Ambiente)}
            className="px-2.5 py-1.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer"
            style={{
              background: 'var(--surface-card)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            <option value="homologacao" className="text-slate-900">Simulação</option>
            <option value="producao" className="text-slate-900">Produção</option>
          </select>

          <span
            className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border font-mono text-[11px] font-medium tabular-nums"
            style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            Série {serieCfg?.serie ?? '—'} · #{serieCfg?.ultimoNumero ?? 0}
          </span>

          <label className="sr-only" htmlFor="ctx-perfil">Perfil de acesso</label>
          <div
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border"
            style={{ background: 'var(--surface-card)', borderColor: 'var(--border-subtle)', boxShadow: 'var(--shadow-xs)' }}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--brand-teal)' }} />
            <select
              id="ctx-perfil"
              value={perfil}
              onChange={(e) => onChangePerfil(e.target.value as PerfilAcesso)}
              className="bg-transparent text-xs font-semibold outline-none cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              <option value="fiscal" className="text-slate-900">Fiscal</option>
              <option value="operador" className="text-slate-900">Operador</option>
              <option value="administrador" className="text-slate-900">Admin</option>
              <option value="auditor" className="text-slate-900">Auditor (leitura)</option>
            </select>
          </div>

          <label className="sr-only" htmlFor="ctx-net">Simulador de rede</label>
          <div
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border"
            style={{
              background:
                networkMode === 'normal'
                  ? 'var(--surface-card)'
                  : networkMode === 'timeout'
                    ? 'var(--status-warn-bg)'
                    : 'var(--status-error-bg)',
              borderColor:
                networkMode === 'normal'
                  ? 'var(--border-subtle)'
                  : networkMode === 'timeout'
                    ? 'var(--status-warn-border)'
                    : 'var(--status-error-border)',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            {networkMode === 'normal' && <Wifi className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--brand-teal)' }} />}
            {networkMode === 'timeout' && <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-300" />}
            {networkMode === 'sefaz_rejection' && <AlertOctagon className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-300" />}
            <select
              id="ctx-net"
              value={networkMode}
              onChange={(e) => onChangeNetworkMode(e.target.value as NetworkSimMode)}
              className="bg-transparent text-xs font-semibold outline-none cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
              title="Simulação do autorizador no envio"
            >
              <option value="normal" className="text-slate-900">Rede: Normal</option>
              <option value="timeout" className="text-slate-900">Simular Timeout</option>
              <option value="sefaz_rejection" className="text-slate-900">Simular Rejeição</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            title={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
            className="p-2 rounded-xl border cursor-pointer transition-colors hover:bg-[var(--surface-subtle)]"
            style={{ background: 'var(--surface-card)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-xs)' }}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
