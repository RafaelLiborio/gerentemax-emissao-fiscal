import React, { useState } from 'react';
import type { AnyFiscalDoc, ValidationIssue, ValidationResult } from '../engine/types.ts';
import { buildDocumentPayload } from '../engine/payloads.ts';
import { ModeloPill, SeverityPill, StatusBadge } from './Badges.tsx';
import {
  CheckCircle2,
  Code2,
  Copy,
  FileText,
  Printer,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';

const MODEL_ACCENT: Record<string, string> = {
  cte: '#4F46E5',
  mdfe: '#0D9488',
  ciot: '#D97706',
  nfse: '#7C3AED',
  nfe: '#0284C7',
};

export function EditorHeader({
  doc,
  eyebrow,
  title,
  subtitle,
  rightExtra,
}: {
  doc: AnyFiscalDoc;
  eyebrow: string;
  title: string;
  subtitle: React.ReactNode;
  rightExtra?: React.ReactNode;
}) {
  const accent = MODEL_ACCENT[doc.docKind] ?? '#0D9488';
  return (
    <div className="relative pb-4">
      <div
        className="absolute -top-5 -left-5 -right-5 h-1 rounded-t-2xl sm:-top-6 sm:-left-6 sm:-right-6"
        style={{ background: accent }}
      />
      <div className="flex flex-wrap items-start justify-between gap-3 pt-1">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <ModeloPill modelo={doc.modelo} />
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {eyebrow}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold mt-1.5 tracking-tight wrap-anywhere">
            {title}
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={doc.status} />
          {rightExtra}
        </div>
      </div>
    </div>
  );
}

export function EditorStepTabs({
  steps,
  activeIndex,
  onSelect,
  validation,
}: {
  steps: string[];
  activeIndex: number;
  onSelect: (idx: number) => void;
  validation?: ValidationResult;
}) {
  const blockCount = validation?.issues.filter((i) => i.severity !== 'alerta').length ?? 0;

  return (
    <div
      className="flex flex-wrap gap-1.5 p-1.5 rounded-xl border"
      style={{ background: 'var(--surface-subtle)', borderColor: 'var(--border-subtle)' }}
    >
      {steps.map((label, idx) => {
        const isActive = activeIndex === idx;
        const isReview = label.toLowerCase().includes('revis');
        return (
          <button
            key={label}
            type="button"
            onClick={() => onSelect(idx)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all inline-flex items-center gap-1.5"
            style={{
              background: isActive ? 'var(--surface-card)' : 'transparent',
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: isActive ? 'var(--shadow-xs)' : 'none',
            }}
          >
            <span>{label}</span>
            {isReview && blockCount > 0 && (
              <span
                className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-full tabular-nums"
                style={{ background: 'var(--status-error-bg)', color: 'var(--status-error-text)' }}
              >
                {blockCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ReviewIssuesPanel({
  validation,
  onFocusIssue,
  onOpenRoute,
}: {
  validation?: ValidationResult;
  onFocusIssue?: (issue: ValidationIssue) => void;
  onOpenRoute?: (route: string) => void;
}) {
  if (!validation) {
    return (
      <div className="gm-surface-subtle p-5 text-sm text-center" style={{ color: 'var(--text-secondary)' }}>
        Clique em <strong>Validar</strong> para executar as 6 camadas de conferência sobre o rascunho atual.
      </div>
    );
  }

  if (validation.issues.length === 0) {
    return (
      <div
        className="p-5 rounded-2xl border flex items-start gap-3.5"
        style={{ background: 'var(--status-ok-bg)', borderColor: 'var(--status-ok-border)', color: 'var(--status-ok-text)' }}
      >
        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="font-extrabold text-sm">Nenhuma pendência encontrada</div>
          <p className="text-xs mt-1 opacity-90">
            Documento pronto para transmissão em ambiente simulado. Versão das regras:{' '}
            <code className="font-bold">{validation.rulePackVersion}</code>.
          </p>
        </div>
      </div>
    );
  }

  const grouped = new Map<string, ValidationIssue[]>();
  for (const issue of validation.issues) {
    const list = grouped.get(issue.section) ?? [];
    list.push(issue);
    grouped.set(issue.section, list);
  }

  return (
    <div className="space-y-3.5">
      {Array.from(grouped.entries()).map(([section, items]) => (
        <div key={section} className="gm-card overflow-hidden">
          <div
            className="px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-between"
            style={{ background: 'var(--surface-subtle)', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-subtle)' }}
          >
            <span>{section}</span>
            <span className="tabular-nums opacity-70">{items.length} item(ns)</span>
          </div>
          <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {items.map((issue) => (
              <li key={issue.id} className="p-4 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityPill severity={issue.severity} />
                  <span
                    className="text-[11px] font-bold font-mono px-2 py-0.5 rounded-md border"
                    style={{ background: 'var(--surface-subtle)', color: 'var(--text-primary)', borderColor: 'var(--border-subtle)' }}
                  >
                    {issue.ruleCode}{issue.sefazCode ? ` · cód. ${issue.sefazCode}` : ''}
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {issue.originLabel}
                  </span>
                </div>
                <p className="text-sm wrap-anywhere leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {issue.message}
                </p>
                {issue.actionHint && (
                  <p className="text-xs wrap-anywhere" style={{ color: 'var(--text-secondary)' }}>
                    <strong>Como resolver:</strong> {issue.actionHint}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {issue.fieldId && onFocusIssue && (
                    <button type="button" className="gm-btn-secondary !py-1.5 !px-3 !text-xs" onClick={() => onFocusIssue(issue)}>
                      Ir para o campo
                    </button>
                  )}
                  {issue.targetRoute && onOpenRoute && (
                    <button type="button" className="gm-btn-primary !py-1.5 !px-3 !text-xs" onClick={() => onOpenRoute(issue.targetRoute!)}>
                      Abrir contrato / vínculo
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function EditorActionBar({
  doc,
  readOnly,
  onSave,
  onValidate,
  onSubmit,
  onConsult,
  onOpenPayload,
  onOpenPreview,
  extraActions,
}: {
  doc: AnyFiscalDoc;
  readOnly: boolean;
  onSave: () => void;
  onValidate: () => void;
  onSubmit: () => void;
  onConsult?: () => void;
  onOpenPayload: () => void;
  onOpenPreview: () => void;
  extraActions?: React.ReactNode;
}) {
  const isFinal = doc.status === 'autorizado' || doc.status === 'encerrado' || doc.status === 'cancelado';
  const isAwaiting = doc.status === 'aguardando_consulta';

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2.5 pt-4 mt-2 border-t no-print"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="gm-btn-secondary" onClick={onSave} disabled={readOnly || isFinal}>
          <Save className="w-4 h-4" /> Salvar rascunho
        </button>
        <button type="button" className="gm-btn-secondary" onClick={onValidate}>
          <ShieldCheck className="w-4 h-4" /> Validar
        </button>
        {isAwaiting && onConsult ? (
          <button type="button" className="gm-btn-teal" onClick={onConsult}>
            <RefreshCw className="w-4 h-4" /> Consultar tentativa
          </button>
        ) : (
          <button type="button" className="gm-btn-teal" onClick={onSubmit} disabled={readOnly || isFinal}>
            <Send className="w-4 h-4" /> {doc.docKind === 'ciot' ? 'Emitir CIOT' : 'Solicitar autorização'}
          </button>
        )}
        {extraActions}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="gm-btn-secondary" onClick={onOpenPayload}>
          <Code2 className="w-4 h-4" /> {doc.docKind === 'ciot' ? 'Ver JSON' : 'Ver XML'}
        </button>
        <button type="button" className="gm-btn-secondary" onClick={onOpenPreview}>
          <FileText className="w-4 h-4" /> Prévia PDF
        </button>
      </div>
    </div>
  );
}

export function PayloadModal({ doc, onClose }: { doc: AnyFiscalDoc; onClose: () => void }) {
  const { format, content } = buildDocumentPayload(doc);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-[2px] p-3 sm:p-6">
      <div className="gm-card gm-animate-in w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border-slate-700">
        <div
          className="px-5 py-3.5 flex items-center justify-between gap-3"
          style={{ background: '#0B1220', color: '#F8FAFC' }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-400/30">
                {format}
              </span>
              <h3 className="text-sm font-bold truncate">
                {doc.modelo} · série {doc.serie} / nº {doc.numero || 'rascunho'}
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 font-mono">Regras: {doc.rulePackVersion}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/15 flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> {copied ? 'Copiado!' : 'Copiar'}
            </button>
            <button type="button" onClick={onClose} aria-label="Fechar" className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <pre
          className="p-5 text-xs font-mono overflow-auto flex-1 m-0 leading-relaxed"
          style={{ background: '#070D17', color: '#D1E0EE' }}
        >
          {content}
        </pre>
      </div>
    </div>
  );
}

export function AuxiliaryPreviewModal({ doc, onClose }: { doc: AnyFiscalDoc; onClose: () => void }) {
  const titleMap: Record<AnyFiscalDoc['docKind'], string> = {
    nfe: 'DANFE — Documento Auxiliar da Nota Fiscal Eletrônica',
    cte: 'DACTE — Documento Auxiliar do Conhecimento de Transporte',
    mdfe: 'DAMDFE — Documento Auxiliar do Manifesto de Documentos Fiscais',
    ciot: 'AvisoTransportador — Registro de CIOT (ANTT)',
    nfse: 'DANFSe — Representação Auxiliar da NFS-e Nacional',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-[2px] p-3 sm:p-6">
      <div className="gm-card gm-animate-in w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div
          className="px-5 py-3.5 flex items-center justify-between gap-2 no-print"
          style={{ background: 'linear-gradient(125deg, #061626 0%, #0B2540 100%)', color: '#FFFFFF' }}
        >
          <span className="text-sm font-bold truncate">{titleMap[doc.docKind]}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 border border-white/15 flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Imprimir
            </button>
            <button type="button" onClick={onClose} aria-label="Fechar" className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 overflow-auto flex-1 gm-watermark space-y-5 text-sm">
          <div className="flex flex-wrap justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border-strong)' }}>
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-[0.14em]" style={{ color: 'var(--brand-teal-deep)' }}>
                GerenteMax · Prévia de Simulação
              </div>
              <h2 className="text-lg font-extrabold mt-1">{titleMap[doc.docKind]}</h2>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                Sem valor fiscal. Não houve transmissão real à SEFAZ, ANTT ou ADN.
              </p>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Ambiente
              </div>
              <div className="font-extrabold text-sm mt-0.5">
                {doc.ambiente === 'producao' ? 'PRODUÇÃO (Simulada)' : 'SIMULAÇÃO'}
              </div>
              <div className="text-xs mt-1 font-mono" style={{ color: 'var(--text-secondary)' }}>
                Série {doc.serie} · Nº {doc.numero || '—'}
              </div>
            </div>
          </div>

          {/* Decorative barcode strip */}
          <div className="gm-surface-subtle p-3 flex flex-col items-center gap-1.5">
            <svg viewBox="0 0 360 36" className="w-full max-w-md h-8" aria-hidden="true">
              {Array.from({ length: 64 }).map((_, i) => (
                <rect
                  key={i}
                  x={i * 5.6}
                  y={0}
                  width={i % 3 === 0 ? 3.2 : i % 2 === 0 ? 1.8 : 2.6}
                  height={36}
                  fill="currentColor"
                  opacity={i % 5 === 0 ? 0.55 : 0.85}
                />
              ))}
            </svg>
            <div className="font-mono text-[11px] break-all text-center">
              {doc.chaveAcesso ?? (doc.docKind === 'ciot' && doc.ciotCodigo12 ? `${doc.ciotCodigo12}-${doc.ciotVerificador}` : 'Aguardando reserva / autorização')}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="gm-surface-subtle p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Cliente / Tomador
              </div>
              <div className="text-sm font-bold mt-1 wrap-anywhere">{doc.clienteNome}</div>
            </div>
            <div className="gm-surface-subtle p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Valor Total
              </div>
              <div className="text-base font-extrabold mt-1 tabular-nums" style={{ color: 'var(--brand-teal-deep)' }}>
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(doc.valorTotal)}
              </div>
            </div>
            {doc.protocolo && (
              <div className="gm-surface-subtle p-3.5 sm:col-span-2">
                <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Protocolo de autorização
                </div>
                <div className="font-mono font-bold mt-1">{doc.protocolo}</div>
              </div>
            )}
          </div>

          {doc.docKind === 'ciot' && doc.avisoTransportador && (
            <div className="gm-mint-box p-3.5 text-xs wrap-anywhere leading-relaxed">{doc.avisoTransportador}</div>
          )}

          {doc.docKind === 'nfe' && (
            <div className="gm-table-wrap border rounded-xl overflow-hidden" style={{ borderColor: 'var(--border-subtle)' }}>
              <table className="gm-table">
                <thead>
                  <tr><th>#</th><th>Produto</th><th>NCM</th><th>Qtd</th><th>Unit.</th><th className="text-right">Total</th></tr>
                </thead>
                <tbody>
                  {doc.itens.slice(0, 10).map((it) => (
                    <tr key={it.id}>
                      <td className="font-bold">{it.nItem}</td>
                      <td>{it.xProd}</td>
                      <td className="tabular-nums font-mono text-xs">{it.ncm}</td>
                      <td className="tabular-nums font-mono text-xs">{it.qCom}</td>
                      <td className="tabular-nums font-mono text-xs">{Number(it.vUnCom).toFixed(2)}</td>
                      <td className="tabular-nums font-bold text-right">R$ {it.vProdDeclared.toFixed(2)}</td>
                    </tr>
                  ))}
                  {doc.itens.length > 10 && (
                    <tr><td colSpan={6} className="text-center text-xs opacity-70">+ {doc.itens.length - 10} itens no rascunho</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
