import React, { useState } from 'react';
import type { NFSeDPSDraft, ValidationIssue } from '../../engine/types.ts';
import { MUNICIPIOS, findMunicipio } from '../../engine/tables.ts';
import { calcNFSeTotals } from '../../engine/validators/nfse.ts';
import { formatBRL } from '../../engine/money.ts';
import { StatusBadge } from '../../components/Badges.tsx';
import { AuxiliaryPreviewModal, EditorActionBar, PayloadModal, ReviewIssuesPanel } from '../../components/EditorShared.tsx';

const STEPS = ['01 Emissão', '02 Pessoas', '03 Regime', '04 Serviço', '05 Valores', '06 Revisão'];

export function NFSeEditorView({
  doc,
  readOnly,
  onChange,
  onSave,
  onValidate,
  onSubmit,
  onConsult,
}: {
  doc: NFSeDPSDraft;
  readOnly: boolean;
  onChange: (next: NFSeDPSDraft) => void;
  onSave: () => void;
  onValidate: () => void;
  onSubmit: () => void;
  onConsult: () => void;
}) {
  const [step, setStep] = useState(0);
  const [confirmDiscardDest, setConfirmDiscardDest] = useState(false);
  const [showPayload, setShowPayload] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const isFinal = doc.status === 'autorizado' || doc.status === 'encerrado' || doc.status === 'cancelado';
  const locked = readOnly || isFinal;

  const totals = calcNFSeTotals(doc);
  const munInfo = findMunicipio(doc.cLocEmi);

  const handleToggleIndDest = (nextVal: '0' | '1') => {
    if (nextVal === '0' && doc.indDest === '1' && doc.dest && (doc.dest.documento || doc.dest.razaoSocial)) {
      setConfirmDiscardDest(true);
      return;
    }
    onChange({
      ...doc,
      indDest: nextVal,
      dest: nextVal === '1' ? doc.dest ?? { documento: '', razaoSocial: '', indIE: '9', uf: doc.ufEmi, cMun: doc.cLocEmi, xMun: doc.xLocEmi, cep: '47850000', endereco: '' } : undefined,
    });
  };

  const handleFocusIssue = (issue: ValidationIssue) => {
    const idx = STEPS.findIndex((s) => s.startsWith(issue.section.slice(0, 2)));
    if (idx >= 0) setStep(idx);
    setTimeout(() => {
      if (issue.fieldId) {
        const el = document.getElementById(issue.fieldId);
        el?.focus();
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  return (
    <div className="space-y-4">
      <div className="gm-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
              NFS-e Nacional · DPS {doc.versaoLeiaute}
            </div>
            <h1 className="text-xl font-bold mt-0.5">
              DPS nº {doc.nDPS} · Série {doc.serie} ({doc.xLocEmi}/{doc.ufEmi})
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Competência: <strong>{doc.dCompet}</strong> · Perfil municipal:{' '}
              <strong>{munInfo?.nfseConfigurado ? `Ativo (${munInfo.nfseVersao})` : 'Não configurado (envio bloqueado)'}</strong>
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
            <div>
              <label className="gm-label" htmlFor="nfse-clocemi">Município emissor</label>
              <select
                id="nfse-clocemi"
                disabled={locked}
                value={doc.cLocEmi}
                onChange={(e) => {
                  const m = MUNICIPIOS.find((x) => x.cMun === e.target.value);
                  if (m) onChange({ ...doc, cLocEmi: m.cMun, xLocEmi: m.xMun, ufEmi: m.uf, cLocPrest: m.cMun, xLocPrest: m.xMun });
                }}
                className="gm-select"
              >
                {MUNICIPIOS.map((m) => (
                  <option key={m.cMun} value={m.cMun}>
                    {m.xMun}/{m.uf} {!m.nfseConfigurado ? '(Sem perfil — testa bloqueio)' : `(v${m.nfseVersao})`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="gm-label" htmlFor="nfse-versao">Versão do leiaute</label>
              <select id="nfse-versao" disabled={locked} value={doc.versaoLeiaute} onChange={(e) => onChange({ ...doc, versaoLeiaute: e.target.value as '1.01' | '1.02' })} className="gm-select">
                <option value="1.02">1.02 (catálogo detalhado)</option>
                <option value="1.01">1.01 (operação paralela)</option>
              </select>
            </div>
            <div>
              <label className="gm-label" htmlFor="nfse-dcompet">Data de competência</label>
              <input id="nfse-dcompet" type="date" disabled={locked} value={doc.dCompet} onChange={(e) => onChange({ ...doc, dCompet: e.target.value })} className="gm-input" />
            </div>
            <div>
              <label className="gm-label" htmlFor="nfse-ndps">Número da DPS (sem zero à esquerda)</label>
              <input id="nfse-ndps" disabled={locked} value={doc.nDPS} onChange={(e) => onChange({ ...doc, nDPS: e.target.value })} className="gm-input font-mono" />
            </div>
            <div>
              <label className="gm-label">Emitir como (tpEmit)</label>
              <select disabled={locked} value={doc.tpEmit} onChange={(e) => onChange({ ...doc, tpEmit: e.target.value as '1' | '2' | '3' })} className="gm-select">
                <option value="1">1 — Prestador</option>
                <option value="2">2 — Tomador</option>
                <option value="3">3 — Intermediário</option>
              </select>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="gm-surface-subtle p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase">Prestador</div>
                <input disabled={locked} value={doc.prestador.razaoSocial} onChange={(e) => onChange({ ...doc, prestador: { ...doc.prestador, razaoSocial: e.target.value } })} className="gm-input text-xs" />
                <input id="nfse-prest-doc" disabled={locked} value={doc.prestador.documento} onChange={(e) => onChange({ ...doc, prestador: { ...doc.prestador, documento: e.target.value } })} className="gm-input font-mono text-xs" />
              </div>
              <div className="gm-surface-subtle p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase">Tomador</div>
                <input disabled={locked} value={doc.tomador.razaoSocial} onChange={(e) => onChange({ ...doc, tomador: { ...doc.tomador, razaoSocial: e.target.value } })} className="gm-input text-xs" />
                <input id="nfse-toma-doc" disabled={locked} value={doc.tomador.documento} onChange={(e) => onChange({ ...doc, tomador: { ...doc.tomador, documento: e.target.value } })} className="gm-input font-mono text-xs" />
              </div>
            </div>

            <div className="gm-surface-subtle p-3.5 space-y-3">
              <div>
                <label className="gm-label" htmlFor="nfse-inddest">Informar destinatário diferente do tomador? (indDest · E0908/E0910)</label>
                <select id="nfse-inddest" disabled={locked} value={doc.indDest} onChange={(e) => handleToggleIndDest(e.target.value as '0' | '1')} className="gm-select max-w-xs">
                  <option value="0">0 — Não (omitir grupo dest)</option>
                  <option value="1">1 — Sim (exigir grupo dest)</option>
                </select>
              </div>
              {doc.indDest === '1' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input id="nfse-dest-doc" disabled={locked} value={doc.dest?.documento ?? ''} onChange={(e) => onChange({ ...doc, dest: { ...(doc.dest ?? doc.tomador), documento: e.target.value } })} placeholder="CNPJ/CPF do destinatário" className="gm-input font-mono text-xs" />
                  <input disabled={locked} value={doc.dest?.razaoSocial ?? ''} onChange={(e) => onChange({ ...doc, dest: { ...(doc.dest ?? doc.tomador), razaoSocial: e.target.value } })} placeholder="Nome / Razão social do destinatário" className="gm-input text-xs" />
                </div>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="gm-label">Optante Simples Nacional (opSimpNac)</label>
              <select disabled={locked} value={doc.opSimpNac} onChange={(e) => onChange({ ...doc, opSimpNac: e.target.value as '1' | '2' | '3' })} className="gm-select">
                <option value="1">1 — Não optante</option>
                <option value="2">2 — MEI (veda cTribMun · E0313)</option>
                <option value="3">3 — ME / EPP</option>
              </select>
            </div>
            <div>
              <label className="gm-label">Regime especial (regEspTrib)</label>
              <input disabled={locked} value={doc.regEspTrib} onChange={(e) => onChange({ ...doc, regEspTrib: e.target.value })} className="gm-input font-mono" />
            </div>
            <div>
              <label className="gm-label">Apuração SN (regApTribSN)</label>
              <input disabled={locked} value={doc.regApTribSN} onChange={(e) => onChange({ ...doc, regApTribSN: e.target.value })} className="gm-input font-mono" placeholder="Opcional" />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="gm-label" htmlFor="nfse-ctribnac">cTribNac (6 dígitos)</label>
              <input id="nfse-ctribnac" maxLength={6} disabled={locked} value={doc.cTribNac} onChange={(e) => onChange({ ...doc, cTribNac: e.target.value })} className="gm-input font-mono" />
            </div>
            <div>
              <label className="gm-label" htmlFor="nfse-ctribmun">cTribMun (3 dígitos · E0313/E0315)</label>
              <input
                id="nfse-ctribmun"
                maxLength={3}
                disabled={locked}
                value={doc.cTribMun}
                onChange={(e) => onChange({ ...doc, cTribMun: e.target.value })}
                placeholder={doc.opSimpNac === '2' ? 'Deixar vazio (MEI)' : 'Ex.: 162 (000 proibido)'}
                className={`gm-input font-mono ${(doc.opSimpNac === '2' && doc.cTribMun) || doc.cTribMun === '000' ? 'gm-input-error' : ''}`}
              />
              {munInfo?.cTribMunValidos && (
                <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                  Válidos em {munInfo.xMun}: {munInfo.cTribMunValidos.map((c) => c.codigo).join(', ')}
                </div>
              )}
            </div>
            <div>
              <label className="gm-label" htmlFor="nfse-cnbs">cNBS (9 dígitos)</label>
              <input id="nfse-cnbs" maxLength={9} disabled={locked} value={doc.cNbs} onChange={(e) => onChange({ ...doc, cNbs: e.target.value })} className="gm-input font-mono" />
            </div>
            <div className="sm:col-span-3">
              <label className="gm-label" htmlFor="nfse-xdescserv">Descrição do serviço (xDescServ)</label>
              <textarea id="nfse-xdescserv" rows={3} disabled={locked} value={doc.xDescServ} onChange={(e) => onChange({ ...doc, xDescServ: e.target.value })} className="gm-textarea" />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="gm-label" htmlFor="nfse-vserv">Valor do serviço (vServ)</label>
                <input id="nfse-vserv" type="number" step="0.01" disabled={locked} value={doc.vServ} onChange={(e) => onChange({ ...doc, vServ: Number(e.target.value), valorTotal: Number(e.target.value) })} className="gm-input tabular-nums" />
              </div>
              <div>
                <label className="gm-label" htmlFor="nfse-aliq-iss">Alíquota ISS (%)</label>
                <input id="nfse-aliq-iss" type="number" step="0.5" disabled={locked} value={doc.aliqISS} onChange={(e) => onChange({ ...doc, aliqISS: Number(e.target.value) })} className="gm-input tabular-nums" />
              </div>
              <div>
                <label className="gm-label">Desconto incondicional</label>
                <input type="number" step="0.01" disabled={locked} value={doc.vDescIncond} onChange={(e) => onChange({ ...doc, vDescIncond: Number(e.target.value) })} className="gm-input tabular-nums" />
              </div>
              <div className="flex items-end">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer pb-2">
                  <input type="checkbox" disabled={locked} checked={doc.retISS} onChange={(e) => onChange({ ...doc, retISS: e.target.checked })} /> ISS retido na fonte
                </label>
              </div>
            </div>

            <div className="gm-surface-subtle p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
              <div><div className="opacity-70">Valor bruto</div><div className="text-base font-bold">{formatBRL(totals.bruto)}</div></div>
              <div><div className="opacity-70">ISS ({doc.aliqISS}%)</div><div className="text-base font-bold">{formatBRL(totals.valorIss)}</div></div>
              <div><div className="opacity-70">Retenções</div><div className="text-base font-bold">{formatBRL(totals.retencoes)}</div></div>
              <div><div className="opacity-70" style={{ color: 'var(--brand-teal-deep)' }}>Valor líquido</div><div className="text-base font-extrabold" style={{ color: 'var(--brand-teal-deep)' }}>{formatBRL(totals.liquido)}</div></div>
            </div>
          </div>
        )}

        {step === 5 && (
          <ReviewIssuesPanel validation={doc.lastValidation} onFocusIssue={handleFocusIssue} />
        )}

        <EditorActionBar
          doc={doc}
          readOnly={readOnly}
          onSave={onSave}
          onValidate={() => {
            onValidate();
            setStep(5);
          }}
          onSubmit={() => {
            onSubmit();
            setStep(5);
          }}
          onConsult={onConsult}
          onOpenPayload={() => setShowPayload(true)}
          onOpenPreview={() => setShowPreview(true)}
        />
      </div>

      {confirmDiscardDest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="gm-card max-w-md w-full p-5 space-y-4">
            <h3 className="text-base font-bold">Descartar dados do destinatário?</h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Pela regra <strong>E0908</strong>, ao alterar <code>indDest</code> para <code>0</code> o grupo <code>&lt;dest&gt;</code> deve ser omitido da DPS. Confirma o descarte?
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className="gm-btn-secondary" onClick={() => setConfirmDiscardDest(false)}>Cancelar</button>
              <button
                type="button"
                className="gm-btn-danger"
                onClick={() => {
                  onChange({ ...doc, indDest: '0', dest: undefined });
                  setConfirmDiscardDest(false);
                }}
              >
                Confirmar descarte
              </button>
            </div>
          </div>
        </div>
      )}

      {showPayload && <PayloadModal doc={doc} onClose={() => setShowPayload(false)} />}
      {showPreview && <AuxiliaryPreviewModal doc={doc} onClose={() => setShowPreview(false)} />}
    </div>
  );
}
