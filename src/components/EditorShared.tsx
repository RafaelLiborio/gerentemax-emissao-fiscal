import React, { useState } from 'react';
import type { AnyFiscalDoc, ValidationIssue, ValidationResult } from '../engine/types.ts';
import { buildDocumentPayload } from '../engine/payloads.ts';
import { SeverityPill } from './Badges.tsx';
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
      <div className="gm-surface-subtle p-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
        Clique em <strong>Validar</strong> para executar as 6 camadas de conferência sobre o rascunho atual.
      </div>
    );
  }

  if (validation.issues.length === 0) {
    return (
      <div
        className="p-4 rounded-xl border flex items-start gap-3"
        style={{ background: 'var(--status-ok-bg)', borderColor: 'var(--status-ok-border)', color: 'var(--status-ok-text)' }}
      >
        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="font-semibold text-sm">Nenhuma pendência encontrada</div>
          <p className="text-xs mt-1 opacity-90">
            Documento pronto para transmissão em ambiente simulado. Versão das regras: <code>{validation.rulePackVersion}</code>.
          </p>
        </div>
      </div>
    );
  }

  // Group issues by section (PDF p. 6)
  const grouped = new Map<string, ValidationIssue[]>();
  for (const issue of validation.issues) {
    const list = grouped.get(issue.section) ?? [];
    list.push(issue);
    grouped.set(issue.section, list);
  }

  return (
    <div className="space-y-3">
      {Array.from(grouped.entries()).map(([section, items]) => (
        <div key={section} className="gm-card overflow-hidden">
          <div
            className="px-3.5 py-2 text-xs font-bold uppercase tracking-wide flex items-center justify-between"
            style={{ background: 'var(--surface-subtle)', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-subtle)' }}
          >
            <span>{section}</span>
            <span className="tabular-nums opacity-75">{items.length} item(ns)</span>
          </div>
          <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {items.map((issue) => (
              <li key={issue.id} className="p-3.5 flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityPill severity={issue.severity} />
                  <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ background: 'var(--surface-subtle)', color: 'var(--text-primary)' }}>
                    {issue.ruleCode}{issue.sefazCode ? ` · cód. ${issue.sefazCode}` : ''}
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {issue.originLabel}
                  </span>
                </div>
                <p className="text-sm wrap-anywhere" style={{ color: 'var(--text-primary)' }}>
                  {issue.message}
                </p>
                {issue.actionHint && (
                  <p className="text-xs wrap-anywhere" style={{ color: 'var(--text-secondary)' }}>
                    <strong>Como resolver:</strong> {issue.actionHint}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {issue.fieldId && onFocusIssue && (
                    <button type="button" className="gm-btn-secondary !py-1 !px-2.5 !text-xs" onClick={() => onFocusIssue(issue)}>
                      Ir para o campo
                    </button>
                  )}
                  {issue.targetRoute && onOpenRoute && (
                    <button type="button" className="gm-btn-primary !py-1 !px-2.5 !text-xs" onClick={() => onOpenRoute(issue.targetRoute!)}>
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
    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t no-print" style={{ borderColor: 'var(--border-subtle)' }}>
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
          <FileText className="w-4 h-4" /> Prévia PDF/Impressão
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6">
      <div className="gm-card w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div
          className="px-4 py-3 flex items-center justify-between gap-3"
          style={{ background: 'var(--brand-navy)', color: '#FFFFFF' }}
        >
          <div className="min-w-0">
            <h3 className="text-sm font-bold truncate">
              Payload {format} — {doc.modelo} série {doc.serie} / nº {doc.numero || 'rascunho'}
            </h3>
            <p className="text-[11px] opacity-80">Versão das regras: {doc.rulePackVersion}</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleCopy} className="px-2.5 py-1 rounded text-xs font-semibold bg-white/15 hover:bg-white/25 flex items-center gap-1 cursor-pointer">
              <Copy className="w-3.5 h-3.5" /> {copied ? 'Copiado!' : 'Copiar'}
            </button>
            <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 rounded hover:bg-white/15 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <pre
          className="p-4 text-xs font-mono overflow-auto flex-1 m-0"
          style={{ background: 'var(--surface-readonly)', color: 'var(--text-primary)' }}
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6">
      <div className="gm-card w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-4 py-3 flex items-center justify-between gap-2 no-print" style={{ background: 'var(--brand-navy)', color: '#FFFFFF' }}>
          <span className="text-sm font-bold truncate">{titleMap[doc.docKind]}</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => window.print()} className="px-2.5 py-1 rounded text-xs font-semibold bg-white/15 hover:bg-white/25 flex items-center gap-1 cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> Imprimir
            </button>
            <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 rounded hover:bg-white/15 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="p-6 overflow-auto flex-1 gm-watermark space-y-4 text-sm">
          <div className="flex flex-wrap justify-between gap-4 border-b pb-3" style={{ borderColor: 'var(--border-strong)' }}>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
                GERENTEMAX · PRÉVIA DE SIMULAÇÃO
              </div>
              <h2 className="text-lg font-bold mt-0.5">{titleMap[doc.docKind]}</h2>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                Sem valor fiscal. Não houve transmissão real à SEFAZ, ANTT ou ADN.
              </p>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>AMBIENTE</div>
              <div className="font-bold">{doc.ambiente === 'producao' ? 'PRODUÇÃO (Simulada)' : 'HOMOLOGAÇÃO / SIMULAÇÃO'}</div>
              <div className="text-xs mt-1">Série {doc.serie} · Nº {doc.numero || '—'}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="gm-surface-subtle p-3">
              <div className="font-semibold uppercase opacity-70">Cliente / Tomador</div>
              <div className="text-sm font-semibold mt-0.5 wrap-anywhere">{doc.clienteNome}</div>
            </div>
            <div className="gm-surface-subtle p-3">
              <div className="font-semibold uppercase opacity-70">Valor Total</div>
              <div className="text-sm font-bold mt-0.5 tabular-nums">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(doc.valorTotal)}
              </div>
            </div>
            <div className="gm-surface-subtle p-3 sm:col-span-2">
              <div className="font-semibold uppercase opacity-70">Chave / Protocolo</div>
              <div className="font-mono text-xs mt-1 break-all">
                {doc.chaveAcesso ?? (doc.docKind === 'ciot' && doc.ciotCodigo12 ? `${doc.ciotCodigo12}-${doc.ciotVerificador}` : 'Aguardando reserva / autorização')}
              </div>
              {doc.protocolo && <div className="mt-1">Protocolo: <strong>{doc.protocolo}</strong></div>}
            </div>
          </div>

          {doc.docKind === 'ciot' && doc.avisoTransportador && (
            <div className="gm-mint-box p-3 text-xs wrap-anywhere">{doc.avisoTransportador}</div>
          )}

          {doc.docKind === 'nfe' && (
            <div className="gm-table-wrap border rounded-lg" style={{ borderColor: 'var(--border-subtle)' }}>
              <table className="gm-table">
                <thead>
                  <tr><th>#</th><th>Produto</th><th>NCM</th><th>Qtd</th><th>Unit.</th><th>Total</th></tr>
                </thead>
                <tbody>
                  {doc.itens.slice(0, 10).map((it) => (
                    <tr key={it.id}>
                      <td>{it.nItem}</td>
                      <td>{it.xProd}</td>
                      <td className="tabular-nums">{it.ncm}</td>
                      <td className="tabular-nums">{it.qCom}</td>
                      <td className="tabular-nums">{Number(it.vUnCom).toFixed(2)}</td>
                      <td className="tabular-nums font-semibold">R$ {it.vProdDeclared.toFixed(2)}</td>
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
