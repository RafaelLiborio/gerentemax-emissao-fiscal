import React, { useState } from 'react';
import type { NFeDraft, NFeItem, ValidationIssue } from '../../engine/types.ts';
import { CFOP_NFE, MEIOS_PAGAMENTO_NFE } from '../../engine/tables.ts';
import { calcItemSubtotal, formatBRL, fromCents, ratearCentavos, toCents } from '../../engine/money.ts';
import { reconcileNFe } from '../../engine/validators/nfe.ts';
import { OriginChip, StatusBadge } from '../../components/Badges.tsx';
import { AuxiliaryPreviewModal, EditorActionBar, PayloadModal, ReviewIssuesPanel } from '../../components/EditorShared.tsx';
import { Calculator, Plus, Trash2 } from 'lucide-react';

const STEPS = ['01 Operação', '02 Pessoas', '03 Produtos', '04 Tributos', '05 Transporte', '06 Financeiro', 'Revisão'];

export function NFeEditorView({
  doc,
  readOnly,
  onChange,
  onSave,
  onValidate,
  onSubmit,
  onConsult,
}: {
  doc: NFeDraft;
  readOnly: boolean;
  onChange: (next: NFeDraft) => void;
  onSave: () => void;
  onValidate: () => void;
  onSubmit: () => void;
  onConsult: () => void;
}) {
  const [step, setStep] = useState(0);
  const [discountToAllocate, setDiscountToAllocate] = useState(1.0);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);
  const [showPayload, setShowPayload] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const isFinal = doc.status === 'autorizado' || doc.status === 'encerrado' || doc.status === 'cancelado';
  const locked = readOnly || isFinal;

  const rec = reconcileNFe(doc);

  const handleAddItem = () => {
    if (doc.itens.length >= 990) {
      setLimitNotice('Limite de 990 itens atingido (MOC 7.0). O 991º item foi bloqueado para preservar o rascunho sem fracionar silenciosamente.');
      return;
    }
    setLimitNotice(null);
    const nextIdx = doc.itens.length + 1;
    const newItem: NFeItem = {
      id: `it-${Date.now()}`,
      nItem: nextIdx,
      cProd: `PROD-${String(nextIdx).padStart(3, '0')}`,
      cEAN: 'SEM GTIN',
      xProd: 'Mercadoria Agrícola',
      ncm: '12011000',
      cest: '',
      cfop: '5102',
      uCom: 'UN',
      qCom: '2.5000',
      vUnCom: '19.9000000000',
      vProdDeclared: 49.75,
      vDesc: 0,
      vFrete: 0,
      vSeg: 0,
      vOutro: 0,
      cEANTrib: 'SEM GTIN',
      uTrib: 'UN',
      qTrib: '2.5000',
      vUnTrib: '19.9000000000',
      indTot: '1',
      origem: '0',
      cstCsosn: '00',
      icmsAliq: 19,
      vIcmsDeclared: 9.45,
      vIcmsSt: 0,
      vFcp: 0,
      vDifal: 0,
      vIpi: 0,
      vPis: 0.82,
      vCofins: 3.78,
      ibsCbsCst: '000',
      ibsCbsClassTrib: '000001',
      vIbs: 0.05,
      vCbs: 0.45,
      vIs: 0,
    };
    const nextItens = [...doc.itens, newItem];
    onChange({ ...doc, itens: nextItens });
  };

  const handleUpdateItem = (id: string, patch: Partial<NFeItem>) => {
    const nextItens = doc.itens.map((it) => {
      if (it.id !== id) return it;
      const merged = { ...it, ...patch };
      if ('qCom' in patch || 'vUnCom' in patch) {
        merged.vProdDeclared = calcItemSubtotal(merged.qCom, merged.vUnCom, 0).vProd;
      }
      return merged;
    });
    onChange({ ...doc, itens: nextItens });
  };

  const handleAllocateDiscount = () => {
    if (doc.itens.length === 0) return;
    const weights = doc.itens.map((it) => Math.max(0.01, calcItemSubtotal(it.qCom, it.vUnCom, 0).vProd));
    const shares = ratearCentavos(toCents(discountToAllocate), weights);
    const nextItens = doc.itens.map((it, idx) => ({
      ...it,
      vDesc: fromCents(shares[idx]),
    }));
    onChange({ ...doc, itens: nextItens });
  };

  const handleSyncTotals = () => {
    onChange({
      ...doc,
      vNfDeclared: rec.vNfRecalc,
      valorTotal: rec.vNfRecalc,
      pagamentos:
        doc.pagamentos.length === 1
          ? [{ ...doc.pagamentos[0], vPag: rec.vNfRecalc }]
          : doc.pagamentos,
    });
  };

  const handleFocusIssue = (issue: ValidationIssue) => {
    const idx = STEPS.findIndex((s) => s.startsWith(issue.section.slice(0, 2)));
    if (idx >= 0) setStep(idx);
  };

  return (
    <div className="space-y-4">
      <div className="gm-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
              NF-e 4.00 · Modelo 55 · PL 010i / NT 2025.002 v1.62
            </div>
            <h1 className="text-xl font-bold mt-0.5">
              {doc.numero === '0' ? 'Nova NF-e (Rascunho)' : `NF-e nº ${doc.numero}`} · Série {doc.serie}
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Itens: <strong className="tabular-nums">{doc.itens.length} / 990</strong>
              {doc.crmOportunidadeId && <> · Vínculo CRM: <code>{doc.crmOportunidadeId}</code></>}
            </p>
          </div>
          <StatusBadge status={doc.status} />
        </div>

        <div className="flex flex-wrap gap-1.5 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              style={{
                background: step === idx ? 'var(--brand-navy)' : 'var(--surface-subtle)',
                color: step === idx ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {step === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="gm-label" htmlFor="nfe-natop">Natureza da operação (natOp)</label>
              <input id="nfe-natop" disabled={locked} value={doc.natOp} onChange={(e) => onChange({ ...doc, natOp: e.target.value })} className="gm-input" />
            </div>
            <div>
              <label className="gm-label">Finalidade (finNFe)</label>
              <select disabled={locked} value={doc.finNFe} onChange={(e) => onChange({ ...doc, finNFe: e.target.value as NFeDraft['finNFe'] })} className="gm-select">
                <option value="1">1 — Normal</option>
                <option value="2">2 — Complementar</option>
                <option value="3">3 — Ajuste</option>
                <option value="4">4 — Devolução</option>
              </select>
            </div>
            <div>
              <label className="gm-label">Indicador de presença (indPres)</label>
              <select disabled={locked} value={doc.indPres} onChange={(e) => onChange({ ...doc, indPres: e.target.value as NFeDraft['indPres'] })} className="gm-select">
                <option value="1">1 — Presencial</option>
                <option value="2">2 — Não presencial (internet)</option>
                <option value="3">3 — Teleatendimento</option>
                <option value="9">9 — Outros</option>
              </select>
            </div>
            <div>
              <label className="gm-label">Consumidor final</label>
              <select disabled={locked} value={doc.indFinal} onChange={(e) => onChange({ ...doc, indFinal: e.target.value as '0' | '1' })} className="gm-select">
                <option value="0">0 — Normal</option>
                <option value="1">1 — Consumidor final</option>
              </select>
            </div>
            <div>
              <label className="gm-label">Destino (idDest)</label>
              <select disabled={locked} value={doc.idDest} onChange={(e) => onChange({ ...doc, idDest: e.target.value as '1' | '2' | '3' })} className="gm-select">
                <option value="1">1 — Operação interna</option>
                <option value="2">2 — Interestadual</option>
                <option value="3">3 — Exterior</option>
              </select>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="gm-surface-subtle p-3.5 space-y-2">
              <div className="text-xs font-bold uppercase">Emitente</div>
              <input readOnly value={doc.emitente.razaoSocial} className="gm-input text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input readOnly value={doc.emitente.documento} className="gm-input font-mono text-xs" />
                <input readOnly value={`IE ${doc.emitente.ie}`} className="gm-input font-mono text-xs" />
              </div>
            </div>
            <div className="gm-surface-subtle p-3.5 space-y-2">
              <div className="text-xs font-bold uppercase">Destinatário</div>
              <input disabled={locked} value={doc.destinatario.razaoSocial} onChange={(e) => onChange({ ...doc, destinatario: { ...doc.destinatario, razaoSocial: e.target.value } })} className="gm-input text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input id="nfe-dest-doc" disabled={locked} value={doc.destinatario.documento} onChange={(e) => onChange({ ...doc, destinatario: { ...doc.destinatario, documento: e.target.value } })} className="gm-input font-mono text-xs" />
                <input id="nfe-dest-ie" disabled={locked} value={doc.destinatario.ie ?? ''} onChange={(e) => onChange({ ...doc, destinatario: { ...doc.destinatario, ie: e.target.value } })} className="gm-input font-mono text-xs" />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3" id="nfe-itens-grid">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button id="nfe-btn-add-item" type="button" disabled={locked} onClick={handleAddItem} className="gm-btn-primary !py-1.5 !text-xs">
                  <Plus className="w-3.5 h-3.5" /> Adicionar item
                </button>
                <div className="flex items-center gap-1.5 text-xs">
                  <input type="number" step="0.01" disabled={locked} value={discountToAllocate} onChange={(e) => setDiscountToAllocate(Number(e.target.value))} className="gm-input !py-1 !w-24 tabular-nums" />
                  <button type="button" disabled={locked} onClick={handleAllocateDiscount} className="gm-btn-secondary !py-1 !px-2.5 !text-xs">
                    <Calculator className="w-3.5 h-3.5" /> Ratear desconto
                  </button>
                </div>
              </div>
              <span className="text-xs font-semibold tabular-nums" style={{ color: doc.itens.length > 990 ? 'var(--status-error-text)' : 'var(--text-secondary)' }}>
                {doc.itens.length} / 990 itens
              </span>
            </div>

            {limitNotice && (
              <div className="p-3 rounded-lg border text-xs" style={{ background: 'var(--status-error-bg)', borderColor: 'var(--status-error-border)', color: 'var(--status-error-text)' }}>
                {limitNotice}
              </div>
            )}

            <div className="gm-table-wrap border rounded-lg" style={{ borderColor: 'var(--border-subtle)' }}>
              <table className="gm-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Descrição / NCM</th>
                    <th>CFOP</th>
                    <th>qCom (4 dec)</th>
                    <th>vUnCom (10 dec)</th>
                    <th className="text-right">vDesc</th>
                    <th className="text-right">Subtotal <OriginChip kind="Calculado" /></th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {doc.itens.slice(0, 40).map((item) => {
                    const sub = calcItemSubtotal(item.qCom, item.vUnCom, item.vDesc);
                    return (
                      <tr key={item.id} id={`nfe-item-${item.nItem}`}>
                        <td className="tabular-nums font-bold">{item.nItem}</td>
                        <td className="min-w-[180px]">
                          <input disabled={locked} value={item.xProd} onChange={(e) => handleUpdateItem(item.id, { xProd: e.target.value })} className="gm-input !py-1 text-xs mb-1" />
                          <div className="flex gap-1">
                            <input disabled={locked} value={item.ncm} onChange={(e) => handleUpdateItem(item.id, { ncm: e.target.value })} placeholder="NCM 8 díg." className="gm-input !py-0.5 text-[11px] font-mono w-24" />
                            <input disabled={locked} value={item.cEAN} onChange={(e) => handleUpdateItem(item.id, { cEAN: e.target.value })} placeholder="SEM GTIN" className="gm-input !py-0.5 text-[11px] w-24" />
                          </div>
                        </td>
                        <td>
                          <select disabled={locked} value={item.cfop} onChange={(e) => handleUpdateItem(item.id, { cfop: e.target.value })} className="gm-select !py-1 text-xs w-24">
                            {CFOP_NFE.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
                          </select>
                        </td>
                        <td>
                          <input disabled={locked} value={item.qCom} onChange={(e) => handleUpdateItem(item.id, { qCom: e.target.value })} className="gm-input !py-1 text-xs font-mono w-24 tabular-nums" />
                        </td>
                        <td>
                          <input disabled={locked} value={item.vUnCom} onChange={(e) => handleUpdateItem(item.id, { vUnCom: e.target.value })} className="gm-input !py-1 text-xs font-mono w-32 tabular-nums" />
                        </td>
                        <td className="text-right tabular-nums">
                          <input type="number" step="0.01" disabled={locked} value={item.vDesc} onChange={(e) => handleUpdateItem(item.id, { vDesc: Number(e.target.value) })} className="gm-input !py-1 text-xs text-right w-20 tabular-nums" />
                        </td>
                        <td className="text-right font-bold tabular-nums whitespace-nowrap">{formatBRL(sub.subtotal)}</td>
                        <td>
                          <button type="button" disabled={locked} onClick={() => onChange({ ...doc, itens: doc.itens.filter((x) => x.id !== item.id).map((x, i) => ({ ...x, nItem: i + 1 })) })} className="p-1 text-red-600 cursor-pointer disabled:opacity-40">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {doc.itens.length > 40 && (
                    <tr><td colSpan={8} className="text-center text-xs py-3 opacity-75">Exibindo os primeiros 40 de {doc.itens.length} itens na grade.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="gm-surface-subtle p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
            <div><div className="opacity-70">ICMS Total</div><div className="text-base font-bold">{formatBRL(rec.vIcmsRecalc)}</div></div>
            <div><div className="opacity-70">PIS / COFINS</div><div className="text-base font-bold">{formatBRL(rec.vPisRecalc + rec.vCofinsRecalc)}</div></div>
            <div><div className="opacity-70">IBS (Reforma)</div><div className="text-base font-bold">{formatBRL(rec.vIbsRecalc)}</div></div>
            <div><div className="opacity-70">CBS (Reforma)</div><div className="text-base font-bold">{formatBRL(rec.vCbsRecalc)}</div></div>
          </div>
        )}

        {step === 4 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="gm-label">Modalidade do frete (modFrete)</label>
              <select disabled={locked} value={doc.modFrete} onChange={(e) => onChange({ ...doc, modFrete: e.target.value as NFeDraft['modFrete'] })} className="gm-select">
                <option value="0">0 — Por conta do emitente</option>
                <option value="1">1 — Por conta do destinatário</option>
                <option value="2">2 — Por conta de terceiros</option>
                <option value="3">3 — Próprio emitente</option>
                <option value="9">9 — Sem frete</option>
              </select>
            </div>
            <div>
              <label className="gm-label">Volumes</label>
              <input type="number" disabled={locked} value={doc.volumesQtd} onChange={(e) => onChange({ ...doc, volumesQtd: Number(e.target.value) })} className="gm-input tabular-nums" />
            </div>
            <div>
              <label className="gm-label">Peso bruto (kg)</label>
              <input type="number" step="0.01" disabled={locked} value={doc.pesoBruto} onChange={(e) => onChange({ ...doc, pesoBruto: Number(e.target.value) })} className="gm-input tabular-nums" />
            </div>
            <div>
              <label className="gm-label">Peso líquido (kg)</label>
              <input type="number" step="0.01" disabled={locked} value={doc.pesoLiquido} onChange={(e) => onChange({ ...doc, pesoLiquido: Number(e.target.value) })} className="gm-input tabular-nums" />
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4" id="nfe-reconciliacao">
            <div className="gm-surface-subtle p-4 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
              <div className="space-y-1">
                <div><strong>vProd recalculado:</strong> {formatBRL(rec.vProdRecalc)} · <strong>vDesc:</strong> {formatBRL(rec.vDescRecalc)}</div>
                <div><strong>vNF declarado:</strong> {formatBRL(doc.vNfDeclared)} · <strong>vNF recalculado:</strong> {formatBRL(rec.vNfRecalc)}</div>
                <div><strong>vNFTot (com IBS/CBS/IS):</strong> {formatBRL(rec.vNfTotRecalc)}</div>
              </div>
              <button type="button" disabled={locked} onClick={handleSyncTotals} className="gm-btn-primary !text-xs">
                Sincronizar totais recalculados
              </button>
            </div>

            <div className="space-y-2" id="nfe-pagamentos">
              <div className="text-xs font-bold uppercase">Pagamentos (detPag · {doc.pagamentos.length}/100)</div>
              {doc.pagamentos.map((p) => (
                <div key={p.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select disabled={locked} value={p.tPag} onChange={(e) => onChange({ ...doc, pagamentos: doc.pagamentos.map((x) => x.id === p.id ? { ...x, tPag: e.target.value } : x) })} className="gm-select text-xs">
                    {MEIOS_PAGAMENTO_NFE.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
                  </select>
                  <select disabled={locked} value={p.indPag} onChange={(e) => onChange({ ...doc, pagamentos: doc.pagamentos.map((x) => x.id === p.id ? { ...x, indPag: e.target.value as '0' | '1' } : x) })} className="gm-select text-xs">
                    <option value="0">0 — À vista</option>
                    <option value="1">1 — A prazo</option>
                  </select>
                  <input type="number" step="0.01" disabled={locked} value={p.vPag} onChange={(e) => onChange({ ...doc, pagamentos: doc.pagamentos.map((x) => x.id === p.id ? { ...x, vPag: Number(e.target.value) } : x) })} className="gm-input text-xs tabular-nums" />
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 6 && (
          <ReviewIssuesPanel validation={doc.lastValidation} onFocusIssue={handleFocusIssue} />
        )}

        <EditorActionBar
          doc={doc}
          readOnly={readOnly}
          onSave={onSave}
          onValidate={() => {
            onValidate();
            setStep(6);
          }}
          onSubmit={() => {
            onSubmit();
            setStep(6);
          }}
          onConsult={onConsult}
          onOpenPayload={() => setShowPayload(true)}
          onOpenPreview={() => setShowPreview(true)}
        />
      </div>

      {showPayload && <PayloadModal doc={doc} onClose={() => setShowPayload(false)} />}
      {showPreview && <AuxiliaryPreviewModal doc={doc} onClose={() => setShowPreview(false)} />}
    </div>
  );
}
