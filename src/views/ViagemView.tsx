import React from 'react';
import type { AnyFiscalDoc, CIOTContract, MDFeDraft, Viagem } from '../engine/types.ts';
import type { NavView } from '../components/Sidebar.tsx';
import { formatBRL, formatNumber } from '../engine/money.ts';
import { StatusBadge, ViagemStatusBadge } from '../components/Badges.tsx';
import { AlertCircle, ArrowRight, CheckCircle2, FileSpreadsheet, ScrollText, Truck } from 'lucide-react';

export function ViagemView({
  viagem,
  docs,
  onOpenDoc,
  onNavigate,
}: {
  viagem: Viagem;
  docs: AnyFiscalDoc[];
  onOpenDoc: (doc: AnyFiscalDoc) => void;
  onNavigate: (view: NavView) => void;
}) {
  const mdfe = docs.find((d) => d.id === viagem.mdfeId) as MDFeDraft | undefined;
  const ciot = docs.find((d) => d.id === viagem.ciotId) as CIOTContract | undefined;
  const cte = docs.find((d) => d.id === viagem.cteId);
  const f113Issue = mdfe?.lastValidation?.issues.find((i) => i.ruleCode === 'F113');

  const steps = [
    { num: '01', label: 'Percurso', active: false, view: 'mdfe' as NavView },
    { num: '02', label: 'Veículos', active: false, view: 'mdfe' as NavView },
    { num: '03', label: 'Documentos', active: false, view: 'mdfe' as NavView },
    { num: '04', label: 'Contratos', active: false, view: 'ciot' as NavView },
    { num: '05', label: 'Revisão', active: true, view: 'mdfe' as NavView },
  ];

  return (
    <div className="space-y-5">
      {/* Header matching PDF Page 6 */}
      <div className="gm-card overflow-hidden">
        <div
          className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-white"
          style={{ background: 'var(--brand-navy-deep)' }}
        >
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold truncate">
              Viagem {viagem.codigo} / Novo MDF-e
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">{viagem.titulo}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold tracking-wider uppercase px-2.5 py-1 rounded bg-white/15">
              {viagem.ambiente === 'producao' ? 'PRODUÇÃO' : 'SIMULAÇÃO'} · Filial BA
            </span>
          </div>
        </div>

        {/* Step strip */}
        <div className="px-4 sm:px-6 py-3 border-b flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)', background: 'var(--surface-subtle)' }}>
          {steps.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => onNavigate(s.view)}
              className="cursor-pointer transition-colors"
              style={{
                color: s.active ? 'var(--brand-teal-deep)' : 'var(--text-secondary)',
                textDecoration: s.active ? 'underline' : 'none',
                textUnderlineOffset: '4px',
              }}
            >
              {s.num} {s.label}
            </button>
          ))}
        </div>

        {/* Two-column body (Summary stacks below on narrow screens per p. 6 Accessibility rule) */}
        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold">Revisar a viagem</h2>
              <ViagemStatusBadge status={f113Issue ? 'com_pendencia_fiscal' : viagem.status} />
            </div>

            <div className="space-y-3">
              <div className="gm-surface-subtle p-3.5">
                <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Operação selecionada</div>
                <div className="text-sm font-bold mt-0.5">{viagem.operacaoLabel}</div>
              </div>
              <div className="gm-surface-subtle p-3.5">
                <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Carregamento e descarga</div>
                <div className="text-sm font-bold mt-0.5">
                  {viagem.origemLabel} → {viagem.destinoLabel}
                </div>
              </div>
              <div className="gm-surface-subtle p-3.5">
                <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Documentos por município</div>
                <div className="text-sm font-bold mt-0.5">
                  Barreiras · 1 CT-e · {viagem.nfeChavesCount} NF-e de origem
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  Para as regras F55a e F55b, o MDF-e conta os DF-e diretamente vinculados (1 CT-e). As 5 NF-e estão dentro do CT-e.
                </p>
              </div>
            </div>

            {/* Dynamic F113 Alert or OK box */}
            {f113Issue ? (
              <div
                className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-start gap-3"
                style={{ background: 'var(--status-error-bg)', borderColor: 'var(--status-error-border)', color: 'var(--status-error-text)' }}
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm">Falta vincular o CIOT.</div>
                  <p className="text-xs mt-1 leading-relaxed">
                    Abra o contrato de frete e selecione ou emita o registro confirmado da viagem.{' '}
                    <strong>Validação local baseada na F113, código 684.</strong>
                  </p>
                </div>
              </div>
            ) : (
              <div
                className="p-4 rounded-xl border flex items-start gap-3"
                style={{ background: 'var(--status-ok-bg)', borderColor: 'var(--status-ok-border)', color: 'var(--status-ok-text)' }}
              >
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-bold text-sm">CIOT vinculado ao MDF-e</div>
                  <p className="text-xs mt-0.5">
                    Código {mdfe?.ciotCodigo} validado localmente. Pendência F113 resolvida.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Resumo Column */}
          <aside className="gm-surface-subtle p-4 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
                Resumo
              </div>
              <div>
                <div className="text-2xl font-extrabold tabular-nums">
                  {formatNumber(viagem.pesoBrutoKg, 0)} kg
                </div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Peso bruto da carga</div>
              </div>
              <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="text-lg font-bold tabular-nums">{formatBRL(viagem.valorMercadorias)}</div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Mercadorias (5 NF-e)</div>
              </div>
              <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="text-lg font-bold tabular-nums">{formatBRL(viagem.valorPrestacao)}</div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Prestação (CT-e)</div>
              </div>
            </div>
            <div className="space-y-2">
              {ciot && (
                <button type="button" onClick={() => onOpenDoc(ciot)} className="gm-btn-primary w-full">
                  {ciot.ciotCodigo12 ? 'Consultar contrato CIOT' : 'Abrir contrato'}
                </button>
              )}
              {mdfe && (
                <button type="button" onClick={() => onOpenDoc(mdfe)} className="gm-btn-secondary w-full">
                  Revisar MDF-e
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Document Cards Linked to the Trip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { doc: cte, title: 'CT-e · 57', icon: <Truck className="w-4 h-4" />, subtitle: '1 conhecimento cobrindo 5 NF-e' },
          { doc: ciot, title: 'CIOT · ANTT', icon: <ScrollText className="w-4 h-4" />, subtitle: ciot?.ciotCodigo12 ? `Registrado: ${ciot.ciotCodigo12}-${ciot.ciotVerificador}` : 'Aguardando emissão no contrato' },
          { doc: mdfe, title: 'MDF-e · 58', icon: <FileSpreadsheet className="w-4 h-4" />, subtitle: f113Issue ? 'Bloqueado pela F113 (684)' : 'Pronto / validado' },
        ].map(({ doc, title, icon, subtitle }) => (
          <div key={title} className="gm-card p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-sm">
                  {icon} {title}
                </span>
                {doc && <StatusBadge status={doc.status} />}
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>
            </div>
            {doc && (
              <button type="button" onClick={() => onOpenDoc(doc)} className="gm-btn-secondary !py-1.5 !text-xs justify-between">
                <span>Abrir documento</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
        Exemplo ilustrativo com dados fictícios. Os valores não representam cotação comercial ou cálculo oficial do piso mínimo.
      </p>
    </div>
  );
}
