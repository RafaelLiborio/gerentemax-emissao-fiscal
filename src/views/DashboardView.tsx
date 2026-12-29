import React, { useState } from 'react';
import type { AnyFiscalDoc, MDFeDraft, OportunidadeCRM } from '../engine/types.ts';
import type { NavView } from '../components/Sidebar.tsx';
import { formatBRL } from '../engine/money.ts';
import { ModeloPill } from '../components/Badges.tsx';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  FileCode2,
  FileSpreadsheet,
  Files,
  MapPin,
  Receipt,
  Route,
  ScrollText,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';

export function DashboardView({
  docs,
  oportunidades,
  activeFilialId,
  activeAmbiente,
  onNavigate,
  onInvoiceOpportunity,
}: {
  docs: AnyFiscalDoc[];
  oportunidades: OportunidadeCRM[];
  activeFilialId: string;
  activeAmbiente: string;
  onNavigate: (view: NavView) => void;
  onInvoiceOpportunity: (opp: OportunidadeCRM, qty: number) => void;
}) {
  const [selectedOpp, setSelectedOpp] = useState<OportunidadeCRM | null>(null);
  const [invoiceQty, setInvoiceQty] = useState<number>(1);

  const contextDocs = docs.filter((d) => d.filialId === activeFilialId && d.ambiente === activeAmbiente);
  const contextOpps = oportunidades.filter((o) => o.filialId === activeFilialId && o.ambiente === activeAmbiente);
  const pendingCount = contextDocs.filter((d) => d.status === 'com_pendencias' || d.status === 'rejeitado').length;
  const authorizedCount = contextDocs.filter((d) => d.status === 'autorizado' || d.status === 'encerrado').length;

  const mdfeV024 = docs.find((d) => d.id === 'mdfe-v024') as MDFeDraft | undefined;
  const hasF113 = Boolean(mdfeV024?.lastValidation?.issues.some((i) => i.ruleCode === 'F113'));

  const flows: {
    id: NavView;
    title: string;
    modelo: string;
    tag: string;
    desc: string;
    accent: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'cte',
      title: 'CT-e',
      modelo: '57',
      tag: 'Intermunicipal / Interestadual',
      desc: 'A transportadora presta serviço de carga? Preço, tomador e tributos próprios com DACTE vinculado.',
      accent: '#4F46E5',
      icon: <Truck className="w-5 h-5" />,
    },
    {
      id: 'mdfe',
      title: 'MDF-e',
      modelo: '58',
      tag: 'Manifesto da viagem',
      desc: 'Defina emitente, composição veicular e descargas. Valide F113/F55a/F55b e controle o encerramento.',
      accent: '#0D9488',
      icon: <FileSpreadsheet className="w-5 h-5" />,
    },
    {
      id: 'ciot',
      title: 'CIOT',
      modelo: 'CIOT',
      tag: 'Frete remunerado de terceiros',
      desc: 'Identifique executor e declarante. Avalie lotação/fracionada, piso mínimo e registro na ANTT.',
      accent: '#D97706',
      icon: <ScrollText className="w-5 h-5" />,
    },
    {
      id: 'nfse',
      title: 'NFS-e',
      modelo: 'DPS',
      tag: 'Serviço municipal (ISS)',
      desc: 'Transporte intramunicipal? Confira enquadramento, perfil ativo do município e DPS nacional 1.02.',
      accent: '#7C3AED',
      icon: <Receipt className="w-5 h-5" />,
    },
    {
      id: 'nfe',
      title: 'NF-e',
      modelo: '55',
      tag: 'Circulação de mercadoria',
      desc: 'Parta do pedido, confira até 990 itens, precisão decimal, impostos (IBS/CBS), XML e DANFE.',
      accent: '#0284C7',
      icon: <FileCode2 className="w-5 h-5" />,
    },
  ];

  const openPartialModal = (opp: OportunidadeCRM) => {
    const remaining = Math.max(0, opp.quantidadeTotal - opp.quantidadeFaturada);
    setSelectedOpp(opp);
    setInvoiceQty(remaining > 0 ? Math.min(remaining, Math.max(1, Math.floor(remaining / 2))) : 0);
  };

  return (
    <div className="space-y-6">
      {/* Hero Command Banner */}
      <section
        className="rounded-3xl p-6 sm:p-8 lg:p-10 text-white relative overflow-hidden"
        style={{
          background: 'linear-gradient(125deg, #061626 0%, #0B2540 54%, #0C4B52 100%)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        <div className="absolute inset-0 gm-hero-grid opacity-30 pointer-events-none" />
        <div
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(45,212,191,0.28) 0%, transparent 70%)' }}
        />

        <div className="relative grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-white/10 border border-white/15 text-[#5EEAD4]">
              <Sparkles className="w-3.5 h-3.5" />
              Guia de Produto · Especificação v1.0
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight leading-[1.12]">
              Emissão fiscal e gestão de fretes,{' '}
              <span className="text-[#5EEAD4]">sem retrabalho.</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-200/90 max-w-2xl leading-relaxed">
              Do pedido à entrega, com cadastros compartilhados e uma revisão própria para cada documento — mantendo filial, ambiente e série sempre visíveis.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" onClick={() => onNavigate('viagem')} className="gm-btn-teal !px-5 !py-2.5">
                <Route className="w-4 h-4" /> Abrir Viagem V-024
              </button>
              <button
                type="button"
                onClick={() => onNavigate('aceite')}
                className="px-5 py-2.5 rounded-[10px] text-sm font-semibold bg-white/10 hover:bg-white/18 border border-white/20 cursor-pointer inline-flex items-center gap-2 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 text-[#5EEAD4]" /> 14 Casos de Aceite
              </button>
            </div>
          </div>

          {/* Embedded Viagem V-024 Telemetry Mini-Card */}
          <div className="xl:col-span-5">
            <div className="rounded-2xl p-4 sm:p-5 bg-white/[0.08] backdrop-blur-md border border-white/15 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#5EEAD4]">
                    Fluxo em destaque · Bahia
                  </div>
                  <div className="text-base font-extrabold mt-0.5">Viagem V-024</div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full border whitespace-nowrap shrink-0 ${
                    hasF113
                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                      : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  }`}
                >
                  {hasF113 ? 'Pendente F113' : 'CIOT vinculado'}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-200">
                <MapPin className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" />
                <span className="font-semibold truncate">LEM, BA</span>
                <div className="flex-1 border-t border-dashed border-white/30 mx-1 relative" />
                <span className="font-mono text-[10px] text-slate-300 shrink-0">92 km</span>
                <div className="flex-1 border-t border-dashed border-white/30 mx-1" />
                <span className="font-semibold truncate">Barreiras, BA</span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
                {[
                  { label: 'NF-e', ok: true },
                  { label: 'CT-e', ok: true },
                  { label: 'CIOT', ok: !hasF113 },
                  { label: 'MDF-e', ok: !hasF113 },
                ].map((s) => (
                  <div
                    key={s.label}
                    className={`rounded-lg py-1.5 px-1 border ${
                      s.ok
                        ? 'bg-emerald-500/18 border-emerald-400/35 text-emerald-200'
                        : 'bg-white/5 border-white/15 text-slate-300'
                    }`}
                  >
                    {s.ok ? '✓ ' : '• '}
                    {s.label}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                <span className="text-slate-300 tabular-nums">1.250 kg · R$ 48.000,00</span>
                <button
                  type="button"
                  onClick={() => onNavigate('viagem')}
                  className="text-[#5EEAD4] hover:text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  Revisar <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Docs no contexto',
            value: contextDocs.length,
            hint: 'Isolados por filial/ambiente',
            accent: '#0284C7',
            icon: <Files className="w-4 h-4" />,
          },
          {
            label: 'Com pendências',
            value: pendingCount,
            hint: 'Bloqueios locais ou rejeições',
            accent: pendingCount > 0 ? '#DC2626' : '#64748B',
            icon: <AlertTriangle className="w-4 h-4" />,
          },
          {
            label: 'Autorizados',
            value: authorizedCount,
            hint: 'Conteúdo congelado',
            accent: '#059669',
            icon: <FileCheck2 className="w-4 h-4" />,
          },
          {
            label: 'Oportunidades CRM',
            value: contextOpps.length,
            hint: 'Prontas para faturar',
            accent: '#7C3AED',
            icon: <Briefcase className="w-4 h-4" />,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="gm-card p-4 sm:p-5 relative overflow-hidden">
            <div
              className="absolute top-0 left-0 right-0 h-[3px]"
              style={{ background: kpi.accent, opacity: 0.75 }}
            />
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {kpi.label}
              </div>
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: `color-mix(in srgb, ${kpi.accent} 13%, transparent)`,
                  color: kpi.accent,
                }}
              >
                {kpi.icon}
              </span>
            </div>
            <div className="text-3xl font-extrabold mt-2 tabular-nums tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {kpi.value}
            </div>
            <div className="text-[11px] mt-1" style={{ color: 'var(--text-secondary)' }}>
              {kpi.hint}
            </div>
          </div>
        ))}
      </div>

      {/* Qual fluxo abrir? */}
      <section className="space-y-3.5">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Qual fluxo abrir?</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Escolha o documento fiscal adequado à natureza da operação rodoviária ou comercial.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {flows.map((flow) => (
            <button
              key={flow.id}
              type="button"
              onClick={() => onNavigate(flow.id)}
              className="gm-card gm-card-hover p-5 text-left flex flex-col justify-between gap-4 cursor-pointer group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                      style={{
                        background: `color-mix(in srgb, ${flow.accent} 14%, transparent)`,
                        color: flow.accent,
                      }}
                    >
                      {flow.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-base" style={{ color: 'var(--text-primary)' }}>
                          {flow.title}
                        </span>
                        <ModeloPill modelo={flow.modelo} />
                      </div>
                      <div className="text-[11px] font-semibold mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                        {flow.tag}
                      </div>
                    </div>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1"
                    style={{ color: flow.accent }}
                  />
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {flow.desc}
                </p>
              </div>
              <div
                className="text-[11px] font-bold flex items-center gap-1 pt-2 border-t"
                style={{ borderColor: 'var(--border-subtle)', color: flow.accent }}
              >
                Abrir editor dedicado
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Exemplo de viagem na Bahia */}
      <div className="gm-mint-box p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
            <Route className="w-3.5 h-3.5" /> Exemplo prático na Bahia · BR-242
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
            Loja em <strong>Luís Eduardo Magalhães</strong> vende para <strong>Barreiras</strong> (92 km) e emite a NF-e. Com transportadora contratada, avalie CT-e, MDF-e e CIOT (Viagem V-024). Com veículo próprio sem frete contratado, use MDF-e de carga própria (<code>tpEmit = 2</code> sem <code>tpTransp</code>).
          </p>
        </div>
        <button type="button" onClick={() => onNavigate('viagem')} className="gm-btn-primary shrink-0">
          Ver Viagem V-024 <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Do CRM ao rascunho fiscal */}
      <section className="gm-card overflow-hidden">
        <div
          className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="text-base font-extrabold tracking-tight">Do CRM ao rascunho fiscal</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Preserve o vínculo com a oportunidade e acompanhe visualmente o saldo restante a faturar.
            </p>
          </div>
        </div>
        <div className="gm-table-wrap">
          <table className="gm-table">
            <thead>
              <tr>
                <th>Oportunidade</th>
                <th>Cliente</th>
                <th>Produto</th>
                <th className="min-w-[160px]">Progresso</th>
                <th className="text-right">Restante</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {contextOpps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Nenhuma oportunidade cadastrada para a filial e ambiente selecionados.
                  </td>
                </tr>
              ) : (
                contextOpps.map((opp) => {
                  const restante = Math.max(0, opp.quantidadeTotal - opp.quantidadeFaturada);
                  const pct = opp.quantidadeTotal > 0 ? Math.min(100, Math.round((opp.quantidadeFaturada / opp.quantidadeTotal) * 100)) : 0;
                  return (
                    <tr key={opp.id}>
                      <td className="font-mono text-xs font-bold whitespace-nowrap" style={{ color: 'var(--brand-teal-deep)' }}>
                        {opp.codigo}
                      </td>
                      <td>
                        <div className="font-bold text-[13px]">{opp.clienteNome}</div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{opp.titulo}</div>
                      </td>
                      <td>
                        <div className="font-medium text-xs">{opp.produtoDescricao}</div>
                        <div className="text-[11px] tabular-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          {formatBRL(opp.precoUnitario)} / {opp.unidade}
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {opp.quantidadeFaturada}/{opp.quantidadeTotal} {opp.unidade}
                          </span>
                          <span className="font-bold">{pct}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-subtle)' }}>
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #0D9488 0%, #2DD4BF 100%)' }}
                          />
                        </div>
                      </td>
                      <td className="text-right tabular-nums font-extrabold text-sm" style={{ color: restante > 0 ? 'var(--brand-teal-deep)' : 'var(--text-muted)' }}>
                        {restante}
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={restante <= 0}
                          onClick={() => openPartialModal(opp)}
                          className="gm-btn-secondary !py-1.5 !px-3 !text-xs whitespace-nowrap"
                        >
                          {restante > 0 ? 'Faturar parcial →' : 'Concluído'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4">
          <div className="gm-card gm-animate-in w-full max-w-md p-6 space-y-5" style={{ boxShadow: 'var(--shadow-lg)' }}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
                  Faturamento parcial · {selectedOpp.codigo}
                </div>
                <h3 className="text-base font-extrabold mt-1">{selectedOpp.clienteNome}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                aria-label="Fechar"
                className="p-1 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {selectedOpp.produtoDescricao} — Saldo disponível:{' '}
              <strong>{selectedOpp.quantidadeTotal - selectedOpp.quantidadeFaturada} {selectedOpp.unidade}</strong>
            </p>
            <div>
              <label className="gm-label" htmlFor="partial-qty">Quantidade a enviar para o rascunho de NF-e</label>
              <input
                id="partial-qty"
                type="number"
                min={1}
                max={selectedOpp.quantidadeTotal - selectedOpp.quantidadeFaturada}
                value={invoiceQty}
                onChange={(e) => setInvoiceQty(Number(e.target.value))}
                className="gm-input tabular-nums font-bold"
              />
              <div className="mt-2.5 gm-surface-subtle px-3 py-2 flex items-center justify-between text-xs">
                <span style={{ color: 'var(--text-secondary)' }}>Subtotal estimado</span>
                <strong className="text-sm tabular-nums" style={{ color: 'var(--brand-teal-deep)' }}>
                  {formatBRL(invoiceQty * selectedOpp.precoUnitario)}
                </strong>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className="gm-btn-secondary" onClick={() => setSelectedOpp(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="gm-btn-teal"
                disabled={invoiceQty <= 0 || invoiceQty > selectedOpp.quantidadeTotal - selectedOpp.quantidadeFaturada}
                onClick={() => {
                  onInvoiceOpportunity(selectedOpp, invoiceQty);
                  setSelectedOpp(null);
                }}
              >
                Gerar rascunho NF-e
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
