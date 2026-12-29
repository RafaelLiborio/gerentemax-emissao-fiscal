import React, { useState } from 'react';
import type { MDFeDraft, ValidationIssue } from '../../engine/types.ts';
import { MUNICIPIOS, TIPOS_CARGA_MDFE, TIPOS_CARROCERIA, TIPOS_RODADO } from '../../engine/tables.ts';
import { countDirectMDFeDFes, requiresCIOTProfile } from '../../engine/validators/mdfe.ts';
import { formatBRL } from '../../engine/money.ts';
import { StatusBadge } from '../../components/Badges.tsx';
import { AuxiliaryPreviewModal, EditorActionBar, PayloadModal, ReviewIssuesPanel } from '../../components/EditorShared.tsx';
import { ArrowRightLeft, Plus, Trash2 } from 'lucide-react';

const STEPS = ['01 Identificação', '02 Percurso', '03 Veículos', '04 Documentos', '05 Contratos', '06 Mercadoria', 'Revisão'];

export function MDFeEditorView({
  doc,
  readOnly,
  onChange,
  onSave,
  onValidate,
  onSubmit,
  onConsult,
  onOpenCIOT,
}: {
  doc: MDFeDraft;
  readOnly: boolean;
  onChange: (next: MDFeDraft) => void;
  onSave: () => void;
  onValidate: () => void;
  onSubmit: () => void;
  onConsult: () => void;
  onOpenCIOT: () => void;
}) {
  const [step, setStep] = useState(0);
  const [selectedMunId, setSelectedMunId] = useState<string>(doc.descargas[0]?.id ?? '');
  const [newKeyType, setNewKeyType] = useState<'cte' | 'nfe'>('cte');
  const [newKeyValue, setNewKeyValue] = useState('');
  const [addMunCode, setAddMunCode] = useState('2903201');
  const [showPayload, setShowPayload] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const isFinal = doc.status === 'autorizado' || doc.status === 'encerrado' || doc.status === 'cancelado';
  const locked = readOnly || isFinal;
  const totalDFes = countDirectMDFeDFes(doc);
  const needsCiot = requiresCIOTProfile(doc);

  const handleAddDescarga = () => {
    const mun = MUNICIPIOS.find((m) => m.cMun === addMunCode);
    if (!mun) return;
    const newId = `desc-${Date.now()}`;
    onChange({
      ...doc,
      descargas: [...doc.descargas, { id: newId, cMunDescarga: mun.cMun, xMunDescarga: mun.xMun, ufDescarga: mun.uf, chCTe: [], chNFe: [] }],
    });
    setSelectedMunId(newId);
  };

  const handleAddKeyToSelected = () => {
    const key = newKeyValue.trim().toUpperCase();
    if (!key || !selectedMunId) return;
    onChange({
      ...doc,
      descargas: doc.descargas.map((g) => {
        if (g.id !== selectedMunId) return g;
        return newKeyType === 'cte' ? { ...g, chCTe: [...g.chCTe, key] } : { ...g, chNFe: [...g.chNFe, key] };
      }),
    });
    setNewKeyValue('');
  };

  const handleMoveKey = (fromId: string, toId: string, kind: 'cte' | 'nfe', key: string) => {
    if (fromId === toId) return;
    onChange({
      ...doc,
      descargas: doc.descargas.map((g) => {
        if (g.id === fromId) {
          return kind === 'cte'
            ? { ...g, chCTe: g.chCTe.filter((k) => k !== key) }
            : { ...g, chNFe: g.chNFe.filter((k) => k !== key) };
        }
        if (g.id === toId) {
          return kind === 'cte'
            ? { ...g, chCTe: [...g.chCTe, key] }
            : { ...g, chNFe: [...g.chNFe, key] };
        }
        return g;
      }),
    });
  };

  const handleFocusIssue = (issue: ValidationIssue) => {
    const sectionIdx = STEPS.findIndex((s) => s.startsWith(issue.section.slice(0, 2)));
    if (sectionIdx >= 0) setStep(sectionIdx);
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
              MDF-e 3.00b · Modelo 58 · Modal Rodoviário 1
            </div>
            <h1 className="text-xl font-bold mt-0.5">
              {doc.numero === '0' ? 'Novo MDF-e (Rascunho)' : `MDF-e nº ${doc.numero}`} · Série {doc.serie}
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              DF-e diretos: <strong className="tabular-nums">{totalDFes}</strong> · Perfil exige CIOT (F113): <strong>{needsCiot ? 'Sim' : 'Não (carga própria sem tpTransp)'}</strong>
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
              <label className="gm-label" htmlFor="mdfe-tpemit">Tipo de emitente (tpEmit)</label>
              <select id="mdfe-tpemit" disabled={locked} value={doc.tpEmit} onChange={(e) => onChange({ ...doc, tpEmit: e.target.value as MDFeDraft['tpEmit'] })} className="gm-select">
                <option value="1">1 — Prestador de serviço de transporte</option>
                <option value="2">2 — Carga própria</option>
                <option value="3">3 — Prestador com CT-e globalizado</option>
              </select>
            </div>
            <div>
              <label className="gm-label" htmlFor="mdfe-tptransp">Tipo de transportador (tpTransp)</label>
              <select id="mdfe-tptransp" disabled={locked} value={doc.tpTransp} onChange={(e) => onChange({ ...doc, tpTransp: e.target.value as MDFeDraft['tpTransp'] })} className="gm-select">
                <option value="">(Não informar)</option>
                <option value="1">1 — ETC</option>
                <option value="2">2 — TAC</option>
                <option value="3">3 — CTC</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="gm-label" htmlFor="mdfe-ufini">UF Início</label>
                <input id="mdfe-ufini" maxLength={2} disabled={locked} value={doc.ufIni} onChange={(e) => onChange({ ...doc, ufIni: e.target.value.toUpperCase() })} className="gm-input" />
              </div>
              <div>
                <label className="gm-label" htmlFor="mdfe-uffim">UF Fim</label>
                <input id="mdfe-uffim" maxLength={2} disabled={locked} value={doc.ufFim} onChange={(e) => onChange({ ...doc, ufFim: e.target.value.toUpperCase() })} className="gm-input" />
              </div>
            </div>
            <div className="sm:col-span-3 gm-mint-box p-3 text-xs">
              <strong>Gatilhos F113 / F55a / F55b:</strong> modal rodoviário com <code>tpEmit ∈ &#123;1,3&#125;</code> ou <code>tpEmit=2</code> com <code>tpTransp</code> preenchido exige <code>infCIOT</code>. Com exatamente 1 DF-e direto, exige também <code>prodPred/NCM</code> e <code>infPag</code>.
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="gm-surface-subtle p-3.5 text-xs space-y-1">
              <div className="font-bold">Município(s) de carregamento ({doc.munCarrega.length}/50)</div>
              <div>{doc.munCarrega.map((m) => `${m.xMun} (${m.cMun})`).join(', ')}</div>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[220px] flex-1">
                <label className="gm-label" htmlFor="mdfe-add-mun">Adicionar município de descarga</label>
                <select id="mdfe-add-mun" disabled={locked} value={addMunCode} onChange={(e) => setAddMunCode(e.target.value)} className="gm-select">
                  {MUNICIPIOS.map((m) => <option key={m.cMun} value={m.cMun}>{m.xMun}/{m.uf} ({m.cMun})</option>)}
                </select>
              </div>
              <button type="button" disabled={locked} onClick={handleAddDescarga} className="gm-btn-primary">
                <Plus className="w-4 h-4" /> Adicionar descarga
              </button>
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Total de grupos de descarga: <strong>{doc.descargas.length}</strong> / 1.000
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="gm-label" htmlFor="mdfe-placa">Placa tração</label>
                <input id="mdfe-placa" disabled={locked} value={doc.veicTracao.placa} onChange={(e) => onChange({ ...doc, veicTracao: { ...doc.veicTracao, placa: e.target.value.toUpperCase() } })} className="gm-input font-mono" />
              </div>
              <div>
                <label className="gm-label">Tara (kg)</label>
                <input type="number" disabled={locked} value={doc.veicTracao.tara} onChange={(e) => onChange({ ...doc, veicTracao: { ...doc.veicTracao, tara: Number(e.target.value) } })} className="gm-input tabular-nums" />
              </div>
              <div>
                <label className="gm-label">Rodado</label>
                <select disabled={locked} value={doc.veicTracao.tpRod} onChange={(e) => onChange({ ...doc, veicTracao: { ...doc.veicTracao, tpRod: e.target.value } })} className="gm-select">
                  {TIPOS_RODADO.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="gm-label">Carroceria</label>
                <select disabled={locked} value={doc.veicTracao.tpCar} onChange={(e) => onChange({ ...doc, veicTracao: { ...doc.veicTracao, tpCar: e.target.value } })} className="gm-select">
                  {TIPOS_CARROCERIA.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
                </select>
              </div>
            </div>
            <div className="gm-surface-subtle p-3.5 space-y-2" id="mdfe-condutores">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase">Condutores ({doc.condutores.length}/10)</span>
                <button
                  type="button"
                  disabled={locked || doc.condutores.length >= 10}
                  onClick={() => onChange({ ...doc, condutores: [...doc.condutores, { id: `c-${Date.now()}`, xNome: '', cpf: '' }] })}
                  className="gm-btn-secondary !py-1 !px-2 !text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Condutor
                </button>
              </div>
              {doc.condutores.map((c, idx) => (
                <div key={c.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input id={`mdfe-cond-${idx}`} disabled={locked} value={c.xNome} onChange={(e) => onChange({ ...doc, condutores: doc.condutores.map((x) => x.id === c.id ? { ...x, xNome: e.target.value } : x) })} placeholder="Nome completo" className="gm-input sm:col-span-7 text-xs" />
                  <input disabled={locked} value={c.cpf} onChange={(e) => onChange({ ...doc, condutores: doc.condutores.map((x) => x.id === c.id ? { ...x, cpf: e.target.value } : x) })} placeholder="CPF (11 dígitos)" className="gm-input sm:col-span-4 font-mono text-xs" />
                  <button type="button" disabled={locked || doc.condutores.length <= 1} onClick={() => onChange({ ...doc, condutores: doc.condutores.filter((x) => x.id !== c.id) })} className="p-1.5 text-red-600 cursor-pointer disabled:opacity-40 sm:col-span-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4" id="mdfe-descargas">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase">1. Escolha o município de descarga</div>
                {doc.descargas.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedMunId(g.id)}
                    className="w-full p-3 rounded-lg border text-left cursor-pointer text-xs"
                    style={{
                      background: selectedMunId === g.id ? 'var(--brand-mint)' : 'var(--surface-subtle)',
                      borderColor: selectedMunId === g.id ? 'var(--brand-teal)' : 'var(--border-subtle)',
                    }}
                  >
                    <div className="font-bold">{g.xMunDescarga}/{g.ufDescarga}</div>
                    <div className="mt-0.5 tabular-nums opacity-80">
                      {g.chCTe.length} CT-e · {g.chNFe.length} NF-e
                    </div>
                  </button>
                ))}
              </div>
              <div className="lg:col-span-2 gm-surface-subtle p-4 space-y-3">
                <div className="text-xs font-bold uppercase">2. Chaves vinculadas ao destino selecionado</div>
                <div className="flex flex-wrap gap-2">
                  <select disabled={locked} value={newKeyType} onChange={(e) => setNewKeyType(e.target.value as 'cte' | 'nfe')} className="gm-select w-auto text-xs">
                    <option value="cte">CT-e (57)</option>
                    <option value="nfe">NF-e (55)</option>
                  </select>
                  <input disabled={locked} value={newKeyValue} onChange={(e) => setNewKeyValue(e.target.value)} placeholder="Chave de 44 posições" className="gm-input flex-1 min-w-[200px] font-mono text-xs" />
                  <button type="button" disabled={locked} onClick={handleAddKeyToSelected} className="gm-btn-primary !text-xs">
                    Adicionar
                  </button>
                </div>
                {doc.descargas.filter((g) => g.id === selectedMunId).map((g) => (
                  <ul key={g.id} className="space-y-2">
                    {[...g.chCTe.map((k) => ({ kind: 'cte' as const, key: k })), ...g.chNFe.map((k) => ({ kind: 'nfe' as const, key: k }))].map((item) => (
                      <li key={`${item.kind}-${item.key}`} className="gm-card p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono break-all">
                          <strong className="font-sans mr-1.5 uppercase">{item.kind}:</strong>
                          {item.key}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {doc.descargas.length > 1 && (
                            <select
                              aria-label="Mover chave para outro município"
                              disabled={locked}
                              value={g.id}
                              onChange={(e) => handleMoveKey(g.id, e.target.value, item.kind, item.key)}
                              className="gm-select !py-1 !px-2 !text-[11px] w-auto"
                            >
                              {doc.descargas.map((opt) => (
                                <option key={opt.id} value={opt.id}>Mover → {opt.xMunDescarga}</option>
                              ))}
                            </select>
                          )}
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() =>
                              onChange({
                                ...doc,
                                descargas: doc.descargas.map((d) =>
                                  d.id !== g.id
                                    ? d
                                    : item.kind === 'cte'
                                      ? { ...d, chCTe: d.chCTe.filter((k) => k !== item.key) }
                                      : { ...d, chNFe: d.chNFe.filter((k) => k !== item.key) }
                                ),
                              })
                            }
                            className="p-1 text-red-600 cursor-pointer disabled:opacity-40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ))}
                {doc.descargas.length > 1 && (
                  <p className="text-[11px] flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                    <ArrowRightLeft className="w-3 h-3" /> Mover uma chave recalcula a contagem sem duplicar a carga.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="gm-label" htmlFor="mdfe-ciot-codigo">Código CIOT (12 dígitos)</label>
                <input id="mdfe-ciot-codigo" disabled={locked} value={doc.ciotCodigo} onChange={(e) => onChange({ ...doc, ciotCodigo: e.target.value })} placeholder="Ex.: 123456789012" className={`gm-input font-mono ${needsCiot && doc.ciotCodigo.replace(/\D/g, '').length !== 12 ? 'gm-input-error' : ''}`} />
              </div>
              <div>
                <label className="gm-label" htmlFor="mdfe-ciot-resp">CPF/CNPJ responsável CIOT</label>
                <input id="mdfe-ciot-resp" disabled={locked} value={doc.ciotResponsavelDoc} onChange={(e) => onChange({ ...doc, ciotResponsavelDoc: e.target.value })} className="gm-input font-mono" />
              </div>
              <div className="flex items-end">
                <button type="button" onClick={onOpenCIOT} className="gm-btn-primary w-full">
                  Abrir contrato CIOT
                </button>
              </div>
            </div>

            <div className="gm-surface-subtle p-4 space-y-3">
              <label className="inline-flex items-center gap-2 text-sm font-bold cursor-pointer">
                <input
                  id="mdfe-infpag-toggle"
                  type="checkbox"
                  disabled={locked}
                  checked={doc.infPagPresente}
                  onChange={(e) => onChange({ ...doc, infPagPresente: e.target.checked })}
                />
                Informar grupo de pagamento do frete (infPag · regra F55b/302)
              </label>
              {doc.infPagPresente && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="gm-label">Responsável</label>
                    <input disabled={locked} value={doc.infPag.xNome} onChange={(e) => onChange({ ...doc, infPag: { ...doc.infPag, xNome: e.target.value } })} className="gm-input text-xs" />
                  </div>
                  <div>
                    <label className="gm-label">Valor do contrato</label>
                    <input type="number" step="0.01" disabled={locked} value={doc.infPag.vContrato} onChange={(e) => onChange({ ...doc, infPag: { ...doc.infPag, vContrato: Number(e.target.value) } })} className="gm-input tabular-nums text-xs" />
                  </div>
                  <div>
                    <label className="gm-label">Forma</label>
                    <select disabled={locked} value={doc.infPag.indPag} onChange={(e) => onChange({ ...doc, infPag: { ...doc.infPag, indPag: e.target.value as '0' | '1' } })} className="gm-select text-xs">
                      <option value="0">0 — À vista</option>
                      <option value="1">1 — A prazo</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="gm-label" htmlFor="mdfe-prodpred-nome">Produto predominante</label>
              <input id="mdfe-prodpred-nome" disabled={locked} value={doc.prodPredNome} onChange={(e) => onChange({ ...doc, prodPredNome: e.target.value })} className="gm-input" />
            </div>
            <div>
              <label className="gm-label" htmlFor="mdfe-prodpred-ncm">NCM (8 dígitos · F55a/301)</label>
              <input id="mdfe-prodpred-ncm" disabled={locked} value={doc.prodPredNcm} onChange={(e) => onChange({ ...doc, prodPredNcm: e.target.value })} placeholder="Ex.: 12011000" className="gm-input font-mono" />
            </div>
            <div>
              <label className="gm-label">Tipo de carga</label>
              <select disabled={locked} value={doc.prodPredTipoCarga} onChange={(e) => onChange({ ...doc, prodPredTipoCarga: e.target.value })} className="gm-select">
                {TIPOS_CARGA_MDFE.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="gm-label" htmlFor="mdfe-qcarga">Peso bruto (qCarga · {doc.cUnidCarga === '01' ? 'kg' : 't'})</label>
              <input id="mdfe-qcarga" type="number" step="0.01" disabled={locked} value={doc.qCarga} onChange={(e) => onChange({ ...doc, qCarga: Number(e.target.value) })} className="gm-input tabular-nums" />
            </div>
            <div>
              <label className="gm-label">Valor da carga (vCarga)</label>
              <input readOnly value={formatBRL(doc.vCarga)} className="gm-input tabular-nums" />
            </div>
            <div>
              <label className="gm-label">Seguradora / Apólice</label>
              <input disabled={locked} value={`${doc.seguradoraNome} · ${doc.seguroApolice}`} onChange={(e) => onChange({ ...doc, seguradoraNome: e.target.value })} className="gm-input text-xs" />
            </div>
          </div>
        )}

        {step === 6 && (
          <ReviewIssuesPanel
            validation={doc.lastValidation}
            onFocusIssue={handleFocusIssue}
            onOpenRoute={(route) => {
              if (route === 'ciot') onOpenCIOT();
            }}
          />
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
