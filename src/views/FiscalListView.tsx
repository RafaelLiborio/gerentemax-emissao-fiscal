import React, { useMemo, useState } from 'react';
import type { AnyFiscalDoc, Ambiente, DocumentoStatus, EventoFiscal, ModeloCodigo } from '../engine/types.ts';
import { formatBRL } from '../engine/money.ts';
import { StatusBadge } from '../components/Badges.tsx';
import { Clock, Eye, Lock, Plus, Search, X } from 'lucide-react';

export function FiscalListView({
  docs,
  eventos,
  activeFilialId,
  activeAmbiente,
  readOnly,
  onOpenDoc,
  onCreateNew,
  onTriggerEvent,
}: {
  docs: AnyFiscalDoc[];
  eventos: EventoFiscal[];
  activeFilialId: string;
  activeAmbiente: Ambiente;
  readOnly: boolean;
  onOpenDoc: (doc: AnyFiscalDoc) => void;
  onCreateNew: (kind: AnyFiscalDoc['docKind']) => void;
  onTriggerEvent: (doc: AnyFiscalDoc, tipo: EventoFiscal['tipo'], justificativa: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [modeloFilter, setModeloFilter] = useState<'ALL' | ModeloCodigo>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | DocumentoStatus>('ALL');
  const [placaFilter, setPlacaFilter] = useState('');
  const [ciotFilter, setCiotFilter] = useState('');
  const [showAllBranches, setShowAllBranches] = useState(false);
  const [timelineDoc, setTimelineDoc] = useState<AnyFiscalDoc | null>(null);
  const [eventType, setEventType] = useState<EventoFiscal['tipo']>('encerramento_mdfe');
  const [eventNote, setEventNote] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pl = placaFilter.trim().toLowerCase();
    const ci = ciotFilter.trim().toLowerCase();
    return docs.filter((d) => {
      if (!showAllBranches && (d.filialId !== activeFilialId || d.ambiente !== activeAmbiente)) {
        return false;
      }
      if (modeloFilter !== 'ALL' && d.modelo !== modeloFilter) return false;
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (pl && !(d.placaPrincipal ?? '').toLowerCase().includes(pl)) return false;
      if (ci) {
        const ciotCode = d.docKind === 'ciot' ? d.ciotCodigo12 ?? '' : d.docKind === 'mdfe' ? d.ciotCodigo : '';
        if (!ciotCode.toLowerCase().includes(ci)) return false;
      }
      if (q) {
        const hay = `${d.clienteNome} ${d.numero} ${d.chaveAcesso ?? ''} ${d.serie} ${d.modelo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [docs, activeFilialId, activeAmbiente, showAllBranches, modeloFilter, statusFilter, placaFilter, ciotFilter, search]);

  const docEvents = timelineDoc
    ? eventos.filter((e) => e.documentoId === timelineDoc.id).sort((a, b) => b.dataHora.localeCompare(a.dataHora))
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Lista Fiscal Unificada</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Filtros por filial, ambiente, modelo, cliente, placa, chave, CIOT e situação. Documentos fora do contexto ficam isolados.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={readOnly} onClick={() => onCreateNew('nfe')} className="gm-btn-secondary !py-1.5 !text-xs">
            <Plus className="w-3.5 h-3.5" /> NF-e
          </button>
          <button type="button" disabled={readOnly} onClick={() => onCreateNew('cte')} className="gm-btn-secondary !py-1.5 !text-xs">
            <Plus className="w-3.5 h-3.5" /> CT-e
          </button>
          <button type="button" disabled={readOnly} onClick={() => onCreateNew('mdfe')} className="gm-btn-secondary !py-1.5 !text-xs">
            <Plus className="w-3.5 h-3.5" /> MDF-e
          </button>
          <button type="button" disabled={readOnly} onClick={() => onCreateNew('ciot')} className="gm-btn-secondary !py-1.5 !text-xs">
            <Plus className="w-3.5 h-3.5" /> CIOT
          </button>
          <button type="button" disabled={readOnly} onClick={() => onCreateNew('nfse')} className="gm-btn-secondary !py-1.5 !text-xs">
            <Plus className="w-3.5 h-3.5" /> NFS-e
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="gm-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="sm:col-span-2 lg:col-span-2">
          <label className="gm-label" htmlFor="list-search">Cliente, número ou chave</label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-2.5 top-2.5" style={{ color: 'var(--text-muted)' }} />
            <input
              id="list-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, nº ou 44 dígitos..."
              className="gm-input !pl-8"
            />
          </div>
        </div>
        <div>
          <label className="gm-label" htmlFor="list-modelo">Modelo</label>
          <select id="list-modelo" value={modeloFilter} onChange={(e) => setModeloFilter(e.target.value as 'ALL' | ModeloCodigo)} className="gm-select">
            <option value="ALL">Todos</option>
            <option value="55">NF-e · 55</option>
            <option value="57">CT-e · 57</option>
            <option value="58">MDF-e · 58</option>
            <option value="CIOT">CIOT · ANTT</option>
            <option value="DPS">NFS-e · DPS</option>
          </select>
        </div>
        <div>
          <label className="gm-label" htmlFor="list-status">Situação</label>
          <select id="list-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'ALL' | DocumentoStatus)} className="gm-select">
            <option value="ALL">Todas</option>
            <option value="rascunho">Rascunho</option>
            <option value="com_pendencias">Com pendências</option>
            <option value="pronto">Pronto</option>
            <option value="aguardando_consulta">Aguardando consulta</option>
            <option value="rejeitado">Rejeitado</option>
            <option value="autorizado">Autorizado / Registrado</option>
            <option value="encerrado">Encerrado</option>
            <option value="cancelado">Cancelado</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="gm-label" htmlFor="list-placa">Placa / CIOT</label>
          <div className="flex gap-1.5">
            <input id="list-placa" value={placaFilter} onChange={(e) => setPlacaFilter(e.target.value)} placeholder="Placa" className="gm-input" />
            <input value={ciotFilter} onChange={(e) => setCiotFilter(e.target.value)} placeholder="CIOT" className="gm-input" />
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-5 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
            <input type="checkbox" checked={showAllBranches} onChange={(e) => setShowAllBranches(e.target.checked)} />
            Exibir também registros de outras filiais/ambientes (somente visualização para teste de isolamento)
          </label>
          <span style={{ color: 'var(--text-muted)' }}>
            Exibindo <strong className="tabular-nums">{filtered.length}</strong> registro(s)
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="gm-card overflow-hidden">
        <div className="gm-table-wrap">
          <table className="gm-table">
            <thead>
              <tr>
                <th>Doc / Série</th>
                <th>Ambiente</th>
                <th>Cliente / Tomador</th>
                <th>Situação</th>
                <th>Pendência</th>
                <th className="text-right">Valor</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Nenhum documento encontrado para os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filtered.map((d) => {
                  const blocks = d.lastValidation?.issues.filter((i) => i.severity !== 'alerta') ?? [];
                  const isOtherCtx = d.filialId !== activeFilialId || d.ambiente !== activeAmbiente;
                  return (
                    <tr key={d.id}>
                      <td className="whitespace-nowrap">
                        <div className="font-bold">{d.modelo} · #{d.numero === '0' ? 'rascunho' : d.numero}</div>
                        <div className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                          Série {d.serie} · v{d.version}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-xs">
                        <span className={`px-2 py-0.5 rounded font-semibold ${d.ambiente === 'producao' ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200' : 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200'}`}>
                          {d.ambiente === 'producao' ? 'Produção' : 'Simulação'}
                        </span>
                        <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{d.filialId.replace('filial-', '').toUpperCase()}</div>
                      </td>
                      <td>
                        <div className="font-medium max-w-[260px] wrap-anywhere">{d.clienteNome}</div>
                        {d.placaPrincipal && <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Placa {d.placaPrincipal}</div>}
                      </td>
                      <td><StatusBadge status={d.status} /></td>
                      <td>
                        {blocks.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {blocks.slice(0, 2).map((b) => (
                              <span
                                key={b.id}
                                className="px-1.5 py-0.5 rounded text-[11px] font-bold"
                                style={{ background: 'var(--status-error-bg)', color: 'var(--status-error-text)' }}
                              >
                                {b.ruleCode}{b.sefazCode ? `/${b.sefazCode}` : ''}
                              </span>
                            ))}
                            {blocks.length > 2 && <span className="text-[11px]">+{blocks.length - 2}</span>}
                          </div>
                        ) : (
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td className="text-right font-semibold tabular-nums whitespace-nowrap">{formatBRL(d.valorTotal)}</td>
                      <td>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button type="button" onClick={() => onOpenDoc(d)} className="gm-btn-secondary !py-1 !px-2 !text-xs">
                            {isOtherCtx ? <Lock className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            Abrir
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTimelineDoc(d);
                              setEventType(d.docKind === 'mdfe' ? 'encerramento_mdfe' : d.docKind === 'ciot' ? 'encerramento_ciot' : 'carta_correcao');
                            }}
                            className="gm-btn-secondary !py-1 !px-2 !text-xs"
                          >
                            <Clock className="w-3.5 h-3.5" /> Eventos
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Timeline & Post-Emission Events Drawer */}
      {timelineDoc && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <div className="w-full max-w-md h-full p-5 overflow-y-auto shadow-2xl space-y-5" style={{ background: 'var(--surface-card)' }}>
            <div className="flex items-start justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <h3 className="font-bold text-base">Eventos · {timelineDoc.modelo} #{timelineDoc.numero}</h3>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{timelineDoc.clienteNome}</p>
              </div>
              <button type="button" onClick={() => setTimelineDoc(null)} aria-label="Fechar" className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {timelineDoc.status === 'autorizado' && !readOnly && (
              <div className="gm-surface-subtle p-3.5 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--brand-teal-deep)' }}>
                  Registrar evento pós-emissão
                </div>
                <div>
                  <label className="gm-label" htmlFor="evt-tipo">Tipo de evento</label>
                  <select id="evt-tipo" value={eventType} onChange={(e) => setEventType(e.target.value as EventoFiscal['tipo'])} className="gm-select">
                    {timelineDoc.docKind === 'mdfe' && <option value="encerramento_mdfe">Encerramento do MDF-e</option>}
                    {timelineDoc.docKind === 'mdfe' && <option value="inclusao_condutor">Inclusão de condutor</option>}
                    {timelineDoc.docKind === 'ciot' && <option value="encerramento_ciot">Encerramento do CIOT</option>}
                    {(timelineDoc.docKind === 'nfe' || timelineDoc.docKind === 'cte') && <option value="carta_correcao">Carta de Correção (CC-e)</option>}
                    <option value="cancelamento">Cancelamento</option>
                  </select>
                </div>
                <div>
                  <label className="gm-label" htmlFor="evt-note">Justificativa / detalhe</label>
                  <textarea
                    id="evt-note"
                    rows={2}
                    value={eventNote}
                    onChange={(e) => setEventNote(e.target.value)}
                    placeholder="Descreva o motivo ou dados do condutor..."
                    className="gm-textarea"
                  />
                </div>
                <button
                  type="button"
                  className="gm-btn-teal w-full"
                  onClick={() => {
                    onTriggerEvent(timelineDoc, eventType, eventNote || 'Evento registrado em simulação.');
                    setEventNote('');
                  }}
                >
                  Registrar evento
                </button>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                Linha do tempo ({docEvents.length})
              </div>
              {docEvents.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Nenhum evento registrado ainda.</p>
              ) : (
                docEvents.map((ev) => (
                  <div key={ev.id} className="gm-card p-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold uppercase" style={{ color: 'var(--brand-teal-deep)' }}>
                        {ev.tipo.replace(/_/g, ' ')}
                      </span>
                      <span className="tabular-nums opacity-70">{ev.dataHora.slice(0, 16).replace('T', ' ')}</span>
                    </div>
                    <p className="wrap-anywhere" style={{ color: 'var(--text-primary)' }}>{ev.mensagem}</p>
                    {ev.protocolo && <div className="font-mono opacity-80">Protocolo: {ev.protocolo}</div>}
                    <div className="opacity-70">Por: {ev.usuario}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
