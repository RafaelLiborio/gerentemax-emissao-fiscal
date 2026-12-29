import React from 'react';
import type { Ambiente, Filial, ModeloCodigo, NetworkSimMode, PerfilAcesso } from '../engine/types.ts';
import { Menu, Moon, Shield, Sun, Wifi, WifiOff, AlertOctagon } from 'lucide-react';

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

  return (
    <header
      className="sticky top-0 z-30 border-b px-3 sm:px-5 py-2.5 no-print"
      style={{ background: 'var(--brand-navy-deep)', color: '#F8FAFC', borderColor: 'rgba(255,255,255,0.12)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir navegação"
            className="lg:hidden p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5CE1CE] truncate">
              GerenteMax / Produto Fiscal
            </div>
            <div className="text-sm font-bold truncate leading-tight">
              Emissão Fiscal e Gestão de Fretes
            </div>
          </div>
          <span
            className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
              activeAmbiente === 'producao'
                ? 'bg-red-600 text-white'
                : 'bg-[#0E9F8B] text-white'
            }`}
          >
            {activeAmbiente === 'producao' ? 'PRODUÇÃO (Simulada)' : 'SIMULAÇÃO · Homologação'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="sr-only" htmlFor="ctx-filial">Filial ativa</label>
          <select
            id="ctx-filial"
            value={activeFilial.id}
            onChange={(e) => onChangeFilial(e.target.value)}
            className="bg-white/10 text-white border border-white/20 rounded-md px-2 py-1 text-xs font-medium max-w-[200px] sm:max-w-[240px]"
          >
            {filiais.map((f) => (
              <option key={f.id} value={f.id} className="text-slate-900">
                {f.codigo} · {f.xMun}/{f.uf}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="ctx-ambiente">Ambiente</label>
          <select
            id="ctx-ambiente"
            value={activeAmbiente}
            onChange={(e) => onChangeAmbiente(e.target.value as Ambiente)}
            className="bg-white/10 text-white border border-white/20 rounded-md px-2 py-1 text-xs font-medium"
          >
            <option value="homologacao" className="text-slate-900">Simulação (Homolog.)</option>
            <option value="producao" className="text-slate-900">Produção (Isolado)</option>
          </select>

          <span className="hidden xl:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 border border-white/15 font-mono text-[11px]">
            Série {serieCfg?.serie ?? '—'} · Últ. {serieCfg?.ultimoNumero ?? 0}
          </span>

          <label className="sr-only" htmlFor="ctx-perfil">Perfil de acesso</label>
          <div className="hidden md:flex items-center gap-1 bg-white/10 border border-white/20 rounded-md px-1.5 py-0.5">
            <Shield className="w-3.5 h-3.5 text-[#5CE1CE]" />
            <select
              id="ctx-perfil"
              value={perfil}
              onChange={(e) => onChangePerfil(e.target.value as PerfilAcesso)}
              className="bg-transparent text-white text-xs font-medium outline-none"
            >
              <option value="fiscal" className="text-slate-900">Fiscal</option>
              <option value="operador" className="text-slate-900">Operador</option>
              <option value="administrador" className="text-slate-900">Admin</option>
              <option value="auditor" className="text-slate-900">Auditor (leitura)</option>
            </select>
          </div>

          <label className="sr-only" htmlFor="ctx-net">Simulador de rede</label>
          <div className="hidden md:flex items-center gap-1 bg-white/10 border border-white/20 rounded-md px-1.5 py-0.5">
            {networkMode === 'normal' && <Wifi className="w-3.5 h-3.5 text-[#5CE1CE]" />}
            {networkMode === 'timeout' && <WifiOff className="w-3.5 h-3.5 text-amber-300" />}
            {networkMode === 'sefaz_rejection' && <AlertOctagon className="w-3.5 h-3.5 text-red-300" />}
            <select
              id="ctx-net"
              value={networkMode}
              onChange={(e) => onChangeNetworkMode(e.target.value as NetworkSimMode)}
              className="bg-transparent text-white text-xs font-medium outline-none"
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
            title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
            className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 border border-white/20 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
