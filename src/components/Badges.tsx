import React from 'react';
import type { DocumentoStatus, IssueSeverity, ViagemStatus } from '../engine/types.ts';
import { AlertTriangle, CheckCircle2, Clock, FileEdit, Lock, XCircle } from 'lucide-react';

export function StatusBadge({ status }: { status: DocumentoStatus }) {
  const map: Record<DocumentoStatus, { label: string; style: React.CSSProperties; icon: React.ReactNode }> = {
    rascunho: {
      label: 'Rascunho',
      style: { background: 'var(--surface-subtle)', color: 'var(--text-secondary)', borderColor: 'var(--border-strong)' },
      icon: <FileEdit className="w-3.5 h-3.5" />,
    },
    com_pendencias: {
      label: 'Com pendências',
      style: { background: 'var(--status-error-bg)', color: 'var(--status-error-text)', borderColor: 'var(--status-error-border)' },
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
    pronto: {
      label: 'Pronto',
      style: { background: 'var(--status-info-bg)', color: 'var(--status-info-text)', borderColor: 'var(--status-info-border)' },
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    em_processamento: {
      label: 'Em processamento',
      style: { background: 'var(--status-warn-bg)', color: 'var(--status-warn-text)', borderColor: 'var(--status-warn-border)' },
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    aguardando_consulta: {
      label: 'Aguardando consulta',
      style: { background: 'var(--status-warn-bg)', color: 'var(--status-warn-text)', borderColor: 'var(--status-warn-border)' },
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    rejeitado: {
      label: 'Rejeitado',
      style: { background: 'var(--status-error-bg)', color: 'var(--status-error-text)', borderColor: 'var(--status-error-border)' },
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
    autorizado: {
      label: 'Autorizado / Registrado',
      style: { background: 'var(--status-ok-bg)', color: 'var(--status-ok-text)', borderColor: 'var(--status-ok-border)' },
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    encerrado: {
      label: 'Encerrado',
      style: { background: 'var(--surface-subtle)', color: 'var(--text-primary)', borderColor: 'var(--border-strong)' },
      icon: <Lock className="w-3.5 h-3.5" />,
    },
    cancelado: {
      label: 'Cancelado',
      style: { background: 'var(--status-error-bg)', color: 'var(--status-error-text)', borderColor: 'var(--status-error-border)' },
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
  };
  const cfg = map[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap"
      style={cfg.style}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

export function ViagemStatusBadge({ status }: { status: ViagemStatus }) {
  const map: Record<ViagemStatus, { label: string; style: React.CSSProperties }> = {
    planejada: {
      label: 'Viagem: Planejada',
      style: { background: 'var(--surface-subtle)', color: 'var(--text-secondary)', borderColor: 'var(--border-strong)' },
    },
    com_pendencia_fiscal: {
      label: 'Viagem: Pendência fiscal',
      style: { background: 'var(--status-warn-bg)', color: 'var(--status-warn-text)', borderColor: 'var(--status-warn-border)' },
    },
    em_transito: {
      label: 'Viagem: Em trânsito',
      style: { background: 'var(--status-info-bg)', color: 'var(--status-info-text)', borderColor: 'var(--status-info-border)' },
    },
    encerrada: {
      label: 'Viagem: Encerrada',
      style: { background: 'var(--status-ok-bg)', color: 'var(--status-ok-text)', borderColor: 'var(--status-ok-border)' },
    },
  };
  const cfg = map[status];
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap" style={cfg.style}>
      {cfg.label}
    </span>
  );
}

export function OriginChip({ kind }: { kind: 'Editável' | 'Calculado' | 'Importado' | 'Sistema' }) {
  const styles: Record<string, React.CSSProperties> = {
    Editável: { background: 'var(--surface-subtle)', color: 'var(--text-secondary)' },
    Calculado: { background: 'var(--brand-mint)', color: 'var(--brand-teal-deep)' },
    Importado: { background: 'var(--status-info-bg)', color: 'var(--status-info-text)' },
    Sistema: { background: 'var(--surface-readonly)', color: 'var(--text-muted)' },
  };
  return (
    <span className="ml-1.5 inline-block px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase tracking-wide" style={styles[kind]}>
      {kind}
    </span>
  );
}

export function SeverityPill({ severity }: { severity: IssueSeverity }) {
  if (severity === 'bloqueio_local') {
    return (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold"
        style={{ background: 'var(--status-error-bg)', color: 'var(--status-error-text)', border: '1px solid var(--status-error-border)' }}
      >
        <XCircle className="w-3 h-3" /> Bloqueio local
      </span>
    );
  }
  if (severity === 'rejeicao_oficial') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-red-700 text-white">
        <XCircle className="w-3 h-3" /> SEFAZ rejeitou
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold"
      style={{ background: 'var(--status-warn-bg)', color: 'var(--status-warn-text)', border: '1px solid var(--status-warn-border)' }}
    >
      <AlertTriangle className="w-3 h-3" /> Alerta
    </span>
  );
}
