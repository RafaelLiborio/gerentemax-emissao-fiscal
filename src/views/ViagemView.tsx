import React from 'react';
import type { AnyFiscalDoc, CIOTContract, MDFeDraft, Viagem } from '../engine/types.ts';
import type { NavView } from '../components/Sidebar.tsx';
import { formatBRL, formatNumber } from '../engine/money.ts';
import { ModeloPill, StatusBadge, ViagemStatusBadge } from '../components/Badges.tsx';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  MapPin,
  Package,
  ScrollText,
  Truck,
} from 'lucide-react';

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
    { num: '01', label: 'Percurso', done: true, active: false, view: 'mdfe' as NavView },
    { num: '02', label: 'Veículos', done: true, active: false, view: 'mdfe' as NavView },
    { num: '03', label: 'Documentos', done: true, active: false, view: 'mdfe' as NavView },
    { num: '04', label: 'Contratos', done: !f113Issue, active: Boolean(f113Issue), view: 'ciot' as NavView },
    { num: '05', label: 'Revisão', done: !f113Issue, active: !f113Issue, view: 'mdfe' as NavView },
  ];

  return (
    <div className="space-y-5">
      {/* Main Trip Cockpit Card */}
      <div className="gm-card overflow-hidden">
        {/* Route Banner */}
        <div
          className="px-5 sm:px-7 py-6 text-white relative overflow-hidden"
          style={{ background: 'linear-gradient(125deg, #061626 0%, #0B2540 58%, #0E4B52 100%)' }}
        >
          <div className="absolute inset-0 gm-hero-grid opacity-25 pointer-events-none" />
          <div className="relative space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5EEAD4]">
                  Cockpit da Viagem · {viagem.ambiente === 'producao' ? 'PRODUÇÃO' : 'SIMULAÇÃO'} · Filial BA
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight truncate">
                  Viagem {viagem.codigo} / Novo MDF-e
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">{viagem.titulo}</p>
              </div>
              <ViagemStatusBadge status={f113Issue ? 'com_pendencia_fiscal' : viagem.status} />
            </div>

            {/* Visual Route Strip */}
            <div className="rounded-2xl p-3.5 sm:p-4 bg-white/[0.08] border border-white/15 flex flex-wrap items-center gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2 font-bold">
                <span className="w-7 h-7 rounded-full bg-[#2DD4BF]/20 text-[#5EEAD4] flex items-center justify-center">
                  <MapPin className="w-3.5 h-3.5" />
                </span>
                <span>{viagem.origemLabel}</span>
              </div>
              <div className="flex-1 min-w-[80px] flex items-center gap-2 px-1">
                <div className="flex-1 border-t-2 border-dashed border-[#5EEAD4]/50" />
                <span className="font-mono text-[11px] font-semibold text-[#5EEAD4] whitespace-nowrap">
                  BR-242 · 92 km
                </span>
                <div className="flex-1 border-t-2 border-dashed border-[#5EEAD4]/50" />
              </div>
              <div className="flex items-center gap-2 font-bold">
                <span className="w-7 h-7 rounded-full bg-white/15 text-white flex items-center justify-center">
                  <MapPin className="w-3.5 h-3.5" />
                </span>
                <span>{viagem.destinoLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stepper Rail */}
        <div
          className="px-4 sm:px-7 py-3.5 border-b flex flex-wrap items-center gap-2"
          style={{ borderColor: 'var(--border-subtle)', background: 'var(--surface-subtle)' }}
        >
          {steps.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => onNavigate(s.view)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer border transition-all"
              style={
                s.active
                  ? {
                      background: 'var(--brand-navy)',
                      color: '#FFFFFF',
                      borderColor: 'transparent',
                      boxShadow: 'var(--shadow-xs)',
                    }
                  : s.done
                    ? {
                        background: 'var(--status-ok-bg)',
                        color: 'var(--status-ok-text)',
                        borderColor: 'var(--status-ok-border)',
                      }
                    : {
                        background: 'var(--surface-card)',
                        color: 'var(--text-secondary)',
                        borderColor: 'var(--border-subtle)',
                      }
              }
            >
              <span className="font-mono text-[10px] opacity-85">{s.done && !s.active ? '✓' : s.num}</span>
              <span>{s.label}</span>
            </button>
          ))}
        </div>

        {/* Two-column Body */}
        <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4 min-w-0">
            <h2 className="text-base font-extrabold tracking-tight">Revisar a viagem</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="gm-surface-subtle p-4">
                <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Operação selecionada
                </div>
                <div className="text-sm font-bold mt-1">{viagem.operacaoLabel}</div>
              </div>
              <div className="gm-surface-subtle p-4">
                <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Carregamento e descarga
                </div>
                <div className="text-sm font-bold mt-1">
                  {viagem.origemLabel} → {viagem.destinoLabel}
                </div>
              </div>
              <div className="gm-surface-subtle p-4 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Documentos por município
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: 'var(--brand-mint)', color: 'var(--brand-teal-deep)' }}>
                    1 DF-e direto
                  </span>
                </div>
                <div className="text-sm font-bold mt-1.5 flex items-center gap-2">
                  <Package className="w-4 h-4 shrink-0" style={{ color: 'var(--brand-teal)' }} />
                  <span>Barreiras · 1 CT-e · {viagem.nfeChavesCount} NF-e de origem</span>
                </div>
                <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Para as regras F55a e F55b, o MDF-e contabiliza os DF-e diretamente vinculados (1 CT-e). As 5 NF-e estão dentro do conhecimento.
                </p>
              </div>
            </div>

            {f113Issue ? (
              <div
                className="p-4 rounded-2xl border flex items-start gap-3.5"
                style={{
                  background: 'var(--status-error-bg)',
                  borderColor: 'var(--status-error-border)',
                  color: 'var(--status-error-text)',
                }}
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-extrabold text-sm">Falta vincular o CIOT.</div>
                  <p className="text-xs leading-relaxed">
                    Abra o contrato de frete e selecione ou emita o registro confirmado da viagem.{' '}
                    <strong>Validação local baseada na F113, código 684.</strong>
                  </p>
                </div>
              </div>
            ) : (
              <div
                className="p-4 rounded-2xl border flex items-start gap-3.5"
                style={{
                  background: 'var(--status-ok-bg)',
                  borderColor: 'var(--status-ok-border)',
                  color: 'var(--status-ok-text)',
                }}
              >
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-extrabold text-sm">CIOT vinculado ao MDF-e</div>
                  <p className="text-xs mt-0.5">
                    Código <code className="font-bold">{mdfe?.ciotCodigo}</code> validado localmente. Pendência F113 resolvida.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Summary Sidebar */}
          <aside
            className="rounded-2xl p-5 border flex flex-col justify-between gap-5"
            style={{
              background: 'var(--surface-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="space-y-4">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.12em]" style={{ color: 'var(--brand-teal-deep)' }}>
                Resumo da Carga
              </div>
              <div>
                <div className="text-3xl font-extrabold tabular-nums tracking-tight">
                  {formatNumber(viagem.pesoBrutoKg, 0)}{' '}
                  <span className="text-base font-bold opacity-70">kg</span>
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Peso bruto total
                </div>
              </div>
              <div className="pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Mercadorias (5 NF-e)</span>
                <strong className="text-sm font-extrabold tabular-nums">{formatBRL(viagem.valorMercadorias)}</strong>
              </div>
              <div className="pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Prestação (CT-e)</span>
                <strong className="text-sm font-extrabold tabular-nums" style={{ color: 'var(--brand-teal-deep)' }}>
                  {formatBRL(viagem.valorPrestacao)}
                </strong>
              </div>
            </div>
            <div className="space-y-2">
              {ciot && (
                <button type="button" onClick={() => onOpenDoc(ciot)} className="gm-btn-primary w-full !py-2.5">
                  {ciot.ciotCodigo12 ? 'Consultar contrato CIOT' : 'Abrir contrato'}
                </button>
              )}
              {mdfe && (
                <button type="button" onClick={() => onOpenDoc(mdfe)} className="gm-btn-secondary w-full !py-2.5">
                  Revisar MDF-e
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Linked Document Chain */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { doc: cte, title: 'CT-e', modelo: '57', accent: '#4F46E5', icon: <Truck className="w-4 h-4" />, subtitle: '1 conhecimento cobrindo 5 NF-e' },
          { doc: ciot, title: 'CIOT', modelo: 'CIOT', accent: '#D97706', icon: <ScrollText className="w-4 h-4" />, subtitle: ciot?.ciotCodigo12 ? `Registrado: ${ciot.ciotCodigo12}-${ciot.ciotVerificador}` : 'Aguardando emissão no contrato' },
          { doc: mdfe, title: 'MDF-e', modelo: '58', accent: '#0D9488', icon: <FileSpreadsheet className="w-4 h-4" />, subtitle: f113Issue ? 'Bloqueado pela F113 (684)' : 'Pronto / validado' },
        ].map(({ doc, title, modelo, accent, icon, subtitle }) => (
          <div key={title} className="gm-card gm-card-hover p-5 flex flex-col justify-between gap-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: accent, opacity: 0.75 }} />
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-extrabold text-sm whitespace-nowrap">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: `color-mix(in srgb, ${accent} 14%, transparent)`, color: accent }}
                  >
                    {icon}
                  </span>
                  <span>{title}</span>
                  <ModeloPill modelo={modelo} />
                </span>
                {doc && <StatusBadge status={doc.status} />}
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>
            </div>
            {doc && (
              <button type="button" onClick={() => onOpenDoc(doc)} className="gm-btn-secondary !py-2 !text-xs justify-between">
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
