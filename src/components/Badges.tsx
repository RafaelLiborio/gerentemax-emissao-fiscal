import React from 'react';
import type { DocumentoStatus, IssueSeverity, ViagemStatus } from '../engine/types.ts';
import { AlertTriangle, XCircle } from 'lucide-react';

export function StatusBadge({ status }: { status: DocumentoStatus }) {
  const map: Record<DocumentoStatus, { label: string; style: React.CSSProperties; dot: string }> = {
    rascunho: {
      label: 'Rascunho',
      style: { background: 'var(--surface-subtle)', color: 'var(--text-secondary)', borderColor: 'var(--border-strong)' },
      dot: '#64748B',
    },
    com_pendencias: {
      label: 'Com pendências',
      style: { background: 'var(--status-error-bg)', color: 'var(--status-error-text)', borderColor: 'var(--status-error-border)' },
      dot: '#EF4444',
    },
    pronto: {
      label: 'Pronto',
      style: { background: 'var(--status-info-bg)', color: 'var(--status-info-text)', borderColor: 'var(--status-info-border)' },
      dot: '#3B82F6',
    },
    em_processamento: {
      label: 'Em processamento',
      style: { background: 'var(--status-warn-bg)', color: 'var(--status-warn-text)', borderColor: 'var(--status-warn-border)' },
      dot: '#F59E0B',
    },
    aguardando_consulta: {
      label: 'Aguardando consulta',
      style: { background: 'var(--status-warn-bg)', color: 'var(--status-warn-text)', borderColor: 'var(--status-warn-border)' },
      dot: '#F59E0B',
    },
    rejeitado: {
      label: 'Rejeitado',
      style: { background: 'var(--status-error-bg)', color: 'var(--status-error-text)', borderColor: 'var(--status-error-border)' },
      dot: '#DC2626',
    },
    autorizado: {
      label: 'Autorizado',
      style: { background: 'var(--status-ok-bg)', color: 'var(--status-ok-text)', borderColor: 'var(--status-ok-border)' },
      dot: '#10B981',
    },
    encerrado: {
      label: 'Encerrado',
      style: { background: 'var(--surface-subtle)', color: 'var(--text-primary)', borderColor: 'var(--border-strong)' },
      dot: '#334155',
    },
    cancelado: {
      label: 'Cancelado',
      style: { background: 'var(--status-error-bg)', color: 'var(--status-error-text)', borderColor: 'var(--status-error-border)' },
      dot: '#B91C1C',
    },
  };
  const cfg = map[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap tracking-tight"
      style={cfg.style}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

export function ViagemStatusBadge({ status }: { status: ViagemStatus }) {
  const map: Record<ViagemStatus, { label: string; style: React.CSSProperties; dot: string }> = {
    planejada: {
      label: 'Planejada',
      style: { background: 'var(--surface-subtle)', color: 'var(--text-secondary)', borderColor: 'var(--border-strong)' },
      dot: '#64748B',
    },
    com_pendencia_fiscal: {
      label: 'Pendência fiscal',
      style: { background: 'var(--status-warn-bg)', color: 'var(--status-warn-text)', borderColor: 'var(--status-warn-border)' },
      dot: '#F59E0B',
    },
    em_transito: {
      label: 'Em trânsito',
      style: { background: 'var(--status-info-bg)', color: 'var(--status-info-text)', borderColor: 'var(--status-info-border)' },
      dot: '#3B82F6',
    },
    encerrada: {
      label: 'Encerrada',
      style: { background: 'var(--status-ok-bg)', color: 'var(--status-ok-text)', borderColor: 'var(--status-ok-border)' },
      dot: '#10B981',
    },
  };
  const cfg = map[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap"
      style={cfg.style}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cfg.dot }} />
      Viagem: {cfg.label}
    </span>
  );
}

export function OriginChip({ kind }: { kind: 'Editável' | 'Calculado' | 'Importado' | 'Sistema' }) {
  const styles: Record<string, React.CSSProperties> = {
    Editável: { background: 'var(--surface-subtle)', color: 'var(--text-secondary)', borderColor: 'var(--border-subtle)' },
    Calculado: { background: 'var(--brand-mint)', color: 'var(--brand-teal-deep)', borderColor: 'var(--brand-mint-border)' },
    Importado: { background: 'var(--status-info-bg)', color: 'var(--status-info-text)', borderColor: 'var(--status-info-border)' },
    Sistema: { background: 'var(--surface-readonly)', color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' },
  };
  return (
    <span
      className="ml-1.5 inline-block px-1.5 py-[1px] rounded-md text-[9.5px] font-bold uppercase tracking-wider border"
      style={styles[kind]}
    >
      {kind}
    </span>
  );
}

export function SeverityPill({ severity }: { severity: IssueSeverity }) {
  if (severity === 'bloqueio_local') {
    return (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border"
        style={{ background: 'var(--status-error-bg)', color: 'var(--status-error-text)', borderColor: 'var(--status-error-border)' }}
      >
        <XCircle className="w-3 h-3" /> Bloqueio local
      </span>
    );
  }
  if (severity === 'rejeicao_oficial') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-600 text-white shadow-sm">
        <XCircle className="w-3 h-3" /> SEFAZ rejeitou
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border"
      style={{ background: 'var(--status-warn-bg)', color: 'var(--status-warn-text)', borderColor: 'var(--status-warn-border)' }}
    >
      <AlertTriangle className="w-3 h-3" /> Alerta
    </span>
  );
}

export function ModeloPill({ modelo }: { modelo: string }) {
  const palette: Record<string, { bg: string; fg: string; border: string }> = {
    '57': { bg: 'rgba(79,70,229,0.12)', fg: '#4F46E5', border: 'rgba(79,70,229,0.28)' },
    '58': { bg: 'rgba(13,148,136,0.12)', fg: '#0F766E', border: 'rgba(13,148,136,0.28)' },
    CIOT: { bg: 'rgba(217,119,6,0.12)', fg: '#B45309', border: 'rgba(217,119,6,0.28)' },
    DPS: { bg: 'rgba(124,58,237,0.12)', fg: '#6D28D9', border: 'rgba(124,58,237,0.28)' },
    '55': { bg: 'rgba(2,132,199,0.12)', fg: '#0369A1', border: 'rgba(2,132,199,0.28)' },
  };
  const c = palette[modelo] ?? palette['55'];
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider uppercase border"
      style={{ background: c.bg, color: c.fg, borderColor: c.border }}
    >
      {modelo === 'CIOT' || modelo === 'DPS' ? modelo : `MOD ${modelo}`}
    </span>
  );
}
