import React, { useState } from 'react';
import type { AnyFiscalDoc, OportunidadeCRM } from '../engine/types.ts';
import type { NavView } from '../components/Sidebar.tsx';
import { formatBRL } from '../engine/money.ts';
import { ArrowRight, CheckCircle2, FileCode2, FileSpreadsheet, Receipt, Route, ScrollText, Truck } from 'lucide-react';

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

  const flows: { id: NavView; title: string; tag: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: 'cte',
      title: 'CT-e · 57',
      tag: 'Intermunicipal / Interestadual',
      desc: 'A transportadora presta serviço de carga? A prestação tem preço, tomador e tributos próprios. O DACTE acompanha o documento.',
      icon: <Truck className="w-5 h-5" />,
    },
    {
      id: 'mdfe',
      title: 'MDF-e · 58',
      tag: 'Manifesto da viagem',
      desc: 'Defina emitente, composição veicular e descargas. Vincule CT-e/NF-e, valide F113/F55a/F55b e controle o encerramento.',
      icon: <FileSpreadsheet className="w-5 h-5" />,
    },
    {
      id: 'ciot',
      title: 'CIOT · ANTT',
      tag: 'Frete remunerado de terceiros',
      desc: 'Identifique quem executa e quem declara. Avalie tipo de viagem, piso mínimo e obtenha confirmação antes da partida.',
      icon: <ScrollText className="w-5 h-5" />,
    },
    {
      id: 'nfse',
      title: 'NFS-e · DPS',
      tag: 'Serviço municipal (ISS)',
      desc: 'Transporte de natureza municipal? Confira enquadramento, município, perfil ativo e emissor nacional (DPS 1.02).',
      icon: <Receipt className="w-5 h-5" />,
    },
    {
      id: 'nfe',
      title: 'NF-e · 55',
      tag: 'Circulação de mercadoria',
      desc: 'Parta do pedido, confira itens (até 990), precisão decimal, impostos (incluindo IBS/CBS), XML e DANFE.',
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
      {/* Hero Banner matching PDF Page 1 */}
      <section
        className="rounded-2xl p-5 sm:p-8 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, var(--brand-navy-deep) 0%, var(--brand-navy) 100%)', borderBottom: '4px solid var(--brand-teal)' }}
      >
        <div className="max-w-3xl">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5CE1CE]">
            Guia de Produto · Versão 1.0
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold mt-2 tracking-tight leading-tight">
            Emissão fiscal e gestão de fretes
          </h1>
          <p className="text-sm sm:text-base mt-3 text-slate-200 max-w-2xl leading-relaxed">
            Do pedido à entrega, com cadastros compartilhados e uma revisão própria para cada documento — mantendo filial, ambiente e série visíveis em todo o fluxo.
          </p>
          <div className="flex flex-wrap gap-2.5 mt-5">
            <button type="button" onClick={() => onNavigate('viagem')} className="gm-btn-teal">
              <Route className="w-4 h-4" /> Abrir Viagem V-024 (LEM → Barreiras)
            </button>
            <button type="button" onClick={() => onNavigate('aceite')} className="px-4 py-2 rounded-lg text-sm font-semibold bg-white/10 hover:bg-white/20 border border-white/25 cursor-pointer inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Executar 14 Casos de Aceite
            </button>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Docs no contexto', value: contextDocs.length, hint: 'Isolados por filial/ambiente' },
          { label: 'Com pendências', value: pendingCount, hint: 'Bloqueios locais ou rejeições' },
          { label: 'Autorizados', value: authorizedCount, hint: 'Conteúdo congelado' },
          { label: 'Oportunidades CRM', value: contextOpps.length, hint: 'Disponíveis para faturar' },
        ].map((kpi) => (
          <div key={kpi.label} className="gm-card p-4">
            <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{kpi.label}</div>
            <div className="text-2xl font-extrabold mt-1 tabular-nums">{kpi.value}</div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>{kpi.hint}</div>
          </div>
        ))}
      </div>

      {/* Qual fluxo abrir? */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Qual fluxo abrir?</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Selecione o documento de acordo com a natureza fiscal da operação.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {flows.map((flow) => (
            <button
              key={flow.id}
              type="button"
              onClick={() => onNavigate(flow.id)}
              className="gm-card p-4 text-left hover:border-[var(--brand-teal)] transition-colors flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-bold text-sm" style={{ color: 'var(--brand-navy)' }}>
                    <span className="p-2 rounded-lg" style={{ background: 'var(--brand-mint)', color: 'var(--brand-teal-deep)' }}>
                      {flow.icon}
                    </span>
                    <span style={{ color: 'var(--text-primary)' }}>{flow.title}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--brand-teal)' }} />
                </div>
                <div className="text-[11px] font-semibold mt-2.5" style={{ color: 'var(--brand-teal-deep)' }}>
                  {flow.tag}
                </div>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {flow.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Exemplo de viagem na Bahia */}
      <div className="gm-mint-box p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
            Exemplo de viagem na Bahia
          </div>
          <p className="text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-primary)' }}>
            Uma loja de <strong>Luís Eduardo Magalhães</strong> vende para <strong>Barreiras</strong> e emite a NF-e. Com transportadora contratada, avalie CT-e, MDF-e e CIOT (Viagem V-024). Se entregar com veículo próprio e sem frete contratado, avalie o MDF-e de carga própria (<code>tpEmit = 2</code> sem <code>tpTransp</code>).
          </p>
        </div>
        <button type="button" onClick={() => onNavigate('viagem')} className="gm-btn-primary shrink-0">
          Ver Viagem V-024
        </button>
      </div>

      {/* Do CRM ao rascunho fiscal (Page 2) */}
      <section className="gm-card overflow-hidden">
        <div className="px-4 py-3.5 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-base font-bold">Do CRM ao rascunho fiscal</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Preserve o vínculo com a oportunidade e permita faturamento parcial mostrando o saldo restante.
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
                <th className="text-right">Qtd. Total</th>
                <th className="text-right">Faturado</th>
                <th className="text-right">Restante</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {contextOpps.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Nenhuma oportunidade cadastrada para a filial e ambiente selecionados.
                  </td>
                </tr>
              ) : (
                contextOpps.map((opp) => {
                  const restante = Math.max(0, opp.quantidadeTotal - opp.quantidadeFaturada);
                  return (
                    <tr key={opp.id}>
                      <td className="font-mono text-xs font-semibold whitespace-nowrap">{opp.codigo}</td>
                      <td>
                        <div className="font-semibold">{opp.clienteNome}</div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{opp.titulo}</div>
                      </td>
                      <td>
                        <div>{opp.produtoDescricao}</div>
                        <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {formatBRL(opp.precoUnitario)} / {opp.unidade}
                        </div>
                      </td>
                      <td className="text-right tabular-nums">{opp.quantidadeTotal}</td>
                      <td className="text-right tabular-nums">{opp.quantidadeFaturada}</td>
                      <td className="text-right tabular-nums font-bold" style={{ color: restante > 0 ? 'var(--brand-teal-deep)' : 'var(--text-muted)' }}>
                        {restante}
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={restante <= 0}
                          onClick={() => openPartialModal(opp)}
                          className="gm-btn-secondary !py-1 !px-2.5 !text-xs whitespace-nowrap"
                        >
                          {restante > 0 ? 'Faturar parcial → NF-e' : 'Concluído'}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="gm-card w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div>
              <div className="text-xs font-bold uppercase" style={{ color: 'var(--brand-teal-deep)' }}>
                Faturamento parcial · {selectedOpp.codigo}
              </div>
              <h3 className="text-base font-bold mt-1">{selectedOpp.clienteNome}</h3>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {selectedOpp.produtoDescricao} — Saldo disponível:{' '}
                <strong>{selectedOpp.quantidadeTotal - selectedOpp.quantidadeFaturada} {selectedOpp.unidade}</strong>
              </p>
            </div>
            <div>
              <label className="gm-label" htmlFor="partial-qty">Quantidade a enviar para o rascunho de NF-e</label>
              <input
                id="partial-qty"
                type="number"
                min={1}
                max={selectedOpp.quantidadeTotal - selectedOpp.quantidadeFaturada}
                value={invoiceQty}
                onChange={(e) => setInvoiceQty(Number(e.target.value))}
                className="gm-input tabular-nums"
              />
              <div className="text-xs mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                Subtotal estimado: <strong>{formatBRL(invoiceQty * selectedOpp.precoUnitario)}</strong>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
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
