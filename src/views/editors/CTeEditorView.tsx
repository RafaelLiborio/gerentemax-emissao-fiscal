import React, { useState } from 'react';
import type { CTeDraft, ValidationIssue } from '../../engine/types.ts';
import { CFOP_CTE, MUNICIPIOS } from '../../engine/tables.ts';
import { formatBRL } from '../../engine/money.ts';
import { parseNFeXml } from '../../engine/validators/format.ts';
import { getSampleNFeXmls } from '../../engine/seed.ts';
import { OriginChip, StatusBadge } from '../../components/Badges.tsx';
import { AuxiliaryPreviewModal, EditorActionBar, PayloadModal, ReviewIssuesPanel } from '../../components/EditorShared.tsx';
import { AlertTriangle, Trash2, Upload } from 'lucide-react';

const STEPS = ['01 Operação', '02 Percurso', '03 Pessoas', '04 Documentos', '05 Carga', '06 Valores', 'Revisão'];

export function CTeEditorView({
  doc,
  readOnly,
  onChange,
  onSave,
  onValidate,
  onSubmit,
  onConsult,
}: {
  doc: CTeDraft;
  readOnly: boolean;
  onChange: (next: CTeDraft) => void;
  onSave: () => void;
  onValidate: () => void;
  onSubmit: () => void;
  onConsult: () => void;
}) {
  const [step, setStep] = useState(0);
  const [manualKey, setManualKey] = useState('');
  const [xmlFeedback, setXmlFeedback] = useState<string | null>(null);
  const [showPayload, setShowPayload] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const isFinal = doc.status === 'autorizado' || doc.status === 'encerrado' || doc.status === 'cancelado';
  const locked = readOnly || isFinal;

  const sampleXmls = getSampleNFeXmls();

  const handleImportXml = (xmlText: string) => {
    const parsed = parseNFeXml(xmlText, doc.ambiente);
    if (!parsed.ok || !parsed.ref) {
      setXmlFeedback(`Erro: ${parsed.error}`);
      return;
    }
    const nextDocs = [...doc.docs, parsed.ref];
    const sumCarga = nextDocs.reduce((a, d) => a + (d.valorCarga ?? 0), 0);
    onChange({
      ...doc,
      docs: nextDocs,
      vCarga: sumCarga > 0 ? sumCarga : doc.vCarga,
    });
    setXmlFeedback(
      `${parsed.ref.importStatus}: ${parsed.ref.chave.slice(0, 14)}...` +
        (parsed.ref.divergencias?.length ? ` (${parsed.ref.divergencias.join(' ')})` : '')
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => handleImportXml(String(reader.result ?? ''));
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddManualKey = () => {
    const clean = manualKey.trim().toUpperCase();
    if (!clean) return;
    onChange({
      ...doc,
      docs: [...doc.docs, { id: `m-${Date.now()}`, chave: clean, tipo: 'nfe', origem: 'manual', ambiente: doc.ambiente, modelo: '55' }],
    });
    setManualKey('');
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

  const handleChangeMun = (field: 'ini' | 'fim', cMun: string) => {
    const m = MUNICIPIOS.find((x) => x.cMun === cMun);
    if (!m) return;
    if (field === 'ini') {
      const ufChanged = m.uf !== doc.ufIni;
      onChange({
        ...doc,
        cMunIni: m.cMun,
        xMunIni: m.xMun,
        ufIni: m.uf,
        cepIni: m.cepExemplo,
        ufAlteradaCalculoInvalido: ufChanged ? true : doc.ufAlteradaCalculoInvalido,
      });
    } else {
      const ufChanged = m.uf !== doc.ufFim;
      onChange({
        ...doc,
        cMunFim: m.cMun,
        xMunFim: m.xMun,
        ufFim: m.uf,
        cepFim: m.cepExemplo,
        ufAlteradaCalculoInvalido: ufChanged ? true : doc.ufAlteradaCalculoInvalido,
      });
    }
  };

  const recalcIcms = () => {
    const aliq = doc.ufIni === doc.ufFim ? 19 : 12;
    const valor = Math.round(((doc.vTPrest * aliq) / 100) * 100) / 100;
    onChange({
      ...doc,
      icmsAliq: aliq,
      icmsBase: doc.vTPrest,
      icmsValor: valor,
      partilhaAplicavel: doc.ufIni !== doc.ufFim && doc.destinatario.indIE === '9',
      ufAlteradaCalculoInvalido: false,
    });
  };

  const excesso = doc.vRec > doc.vTPrest ? doc.vRec - doc.vTPrest : 0;

  return (
    <div className="space-y-4">
      <div className="gm-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--brand-teal-deep)' }}>
              CT-e 4.00 · Modelo 57 · Modal Rodoviário 01
            </div>
            <h1 className="text-xl font-bold mt-0.5">
              {doc.numero === '0' ? 'Novo CT-e (Rascunho)' : `CT-e nº ${doc.numero}`} · Série {doc.serie}
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Versão do rascunho v{doc.version} · Campos da NT 2027.001 permanecem desativados por padrão.
            </p>
          </div>
          <StatusBadge status={doc.status} />
        </div>

        {/* Step Navigation */}
        <div className="flex flex-wrap gap-1.5 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              style={{
                background: step === idx ? 'var(--brand-navy)' : 'var(--surface-subtle)',
                color: step === idx ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Step Content */}
        {step === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="gm-label" htmlFor="cte-cfop">CFOP <OriginChip kind="Editável" /></label>
              <select id="cte-cfop" disabled={locked} value={doc.cfop} onChange={(e) => onChange({ ...doc, cfop: e.target.value })} className="gm-select">
                {CFOP_CTE.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="gm-label" htmlFor="cte-natop">Natureza da operação <OriginChip kind="Editável" /></label>
              <input id="cte-natop" disabled={locked} value={doc.natOp} onChange={(e) => onChange({ ...doc, natOp: e.target.value })} className="gm-input" />
            </div>
            <div>
              <label className="gm-label" htmlFor="cte-tpcte">Finalidade (tpCTe)</label>
              <select id="cte-tpcte" disabled={locked} value={doc.tpCTe} onChange={(e) => onChange({ ...doc, tpCTe: e.target.value as CTeDraft['tpCTe'] })} className="gm-select">
                <option value="0">0 — Normal</option>
                <option value="1">1 — Complemento de valores</option>
                <option value="3">3 — Substituição</option>
              </select>
            </div>
            <div>
              <label className="gm-label" htmlFor="cte-tpserv">Tipo de serviço (tpServ)</label>
              <select id="cte-tpserv" disabled={locked} value={doc.tpServ} onChange={(e) => onChange({ ...doc, tpServ: e.target.value as CTeDraft['tpServ'] })} className="gm-select">
                <option value="0">0 — Normal</option>
                <option value="1">1 — Subcontratação</option>
                <option value="2">2 — Redespacho</option>
                <option value="3">3 — Redespacho intermediário</option>
                <option value="4">4 — Vinculado a multimodal</option>
              </select>
            </div>
            <div>
              <label className="gm-label">Modal</label>
              <input value="01 — Rodoviário" readOnly className="gm-input" />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="gm-label" htmlFor="cte-cmunini">Município de início (IBGE)</label>
                <select id="cte-cmunini" disabled={locked} value={doc.cMunIni} onChange={(e) => handleChangeMun('ini', e.target.value)} className="gm-select">
                  {MUNICIPIOS.map((m) => <option key={m.cMun} value={m.cMun}>{m.xMun}/{m.uf} ({m.cMun})</option>)}
                </select>
              </div>
              <div>
                <label className="gm-label" htmlFor="cte-cepini">CEP de início (apoio)</label>
                <input id="cte-cepini" disabled={locked} value={doc.cepIni} onChange={(e) => onChange({ ...doc, cepIni: e.target.value })} className="gm-input font-mono" />
              </div>
              <div>
                <label className="gm-label">UF de início</label>
                <input value={doc.ufIni} readOnly className="gm-input" />
              </div>
              <div>
                <label className="gm-label" htmlFor="cte-cmunfim">Município de fim (IBGE)</label>
                <select id="cte-cmunfim" disabled={locked} value={doc.cMunFim} onChange={(e) => handleChangeMun('fim', e.target.value)} className="gm-select">
                  {MUNICIPIOS.map((m) => <option key={m.cMun} value={m.cMun}>{m.xMun}/{m.uf} ({m.cMun})</option>)}
                </select>
              </div>
              <div>
                <label className="gm-label" htmlFor="cte-cepfim">CEP de fim (apoio)</label>
                <input id="cte-cepfim" disabled={locked} value={doc.cepFim} onChange={(e) => onChange({ ...doc, cepFim: e.target.value })} className="gm-input font-mono" />
              </div>
              <div>
                <label className="gm-label">Retira no local?</label>
                <select disabled={locked} value={doc.retira} onChange={(e) => onChange({ ...doc, retira: e.target.value as '0' | '1' })} className="gm-select">
                  <option value="1">1 — Não</option>
                  <option value="0">0 — Sim</option>
                </select>
              </div>
              {doc.retira === '0' && (
                <div className="sm:col-span-3">
                  <label className="gm-label" htmlFor="cte-xdetretira">Detalhes da retirada (xDetRetira)</label>
                  <input id="cte-xdetretira" disabled={locked} value={doc.xDetRetira ?? ''} onChange={(e) => onChange({ ...doc, xDetRetira: e.target.value })} className="gm-input" />
                </div>
              )}
            </div>

            {doc.cMunIni === doc.cMunFim && (
              <div className="p-3.5 rounded-lg border flex items-start gap-2.5 text-xs" style={{ background: 'var(--status-warn-bg)', borderColor: 'var(--status-warn-border)', color: 'var(--status-warn-text)' }}>
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Atenção ao enquadramento municipal:</strong> início e fim em <strong>{doc.xMunIni}/{doc.ufIni}</strong>. Transporte intramunicipal pode estar sujeito ao ISS (NFS-e) em vez de CT-e.
                </div>
              </div>
            )}

            {doc.cMunIni !== doc.remetente.cMun && (
              <div className="gm-mint-box p-3.5 text-xs space-y-2">
                <div className="font-bold">Origem da prestação diverge do cadastro do remetente</div>
                <div>
                  Cadastro remetente: <strong>{doc.remetente.xMun}/{doc.remetente.uf}</strong> · Início informado: <strong>{doc.xMunIni}/{doc.ufIni}</strong>. O cadastro do cliente não foi sobrescrito.
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    id="cte-origem-confirm"
                    type="checkbox"
                    disabled={locked}
                    checked={Boolean(doc.origemDivergenteConfirmada)}
                    onChange={(e) => onChange({ ...doc, origemDivergenteConfirmada: e.target.checked })}
                  />
                  Confirmo que a coleta ocorre em local distinto do endereço do remetente
                </label>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="gm-label" htmlFor="cte-toma-tipo">Tomador do serviço</label>
                <select
                  id="cte-toma-tipo"
                  disabled={locked}
                  value={doc.tomaTipo}
                  onChange={(e) => onChange({ ...doc, tomaTipo: e.target.value as CTeDraft['tomaTipo'] })}
                  className="gm-select"
                >
                  <option value="0">0 — Remetente (toma3)</option>
                  <option value="1">1 — Expedidor (toma3)</option>
                  <option value="2">2 — Recebedor (toma3)</option>
                  <option value="3">3 — Destinatário (toma3)</option>
                  <option value="4">4 — Outros (toma4)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="gm-surface-subtle p-3.5 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wide">Remetente</div>
                <input disabled={locked} value={doc.remetente.razaoSocial} onChange={(e) => onChange({ ...doc, remetente: { ...doc.remetente, razaoSocial: e.target.value } })} className="gm-input" placeholder="Razão social" />
                <div className="grid grid-cols-2 gap-2">
                  <input id="cte-part-0-doc" disabled={locked} value={doc.remetente.documento} onChange={(e) => onChange({ ...doc, remetente: { ...doc.remetente, documento: e.target.value } })} className="gm-input font-mono text-xs" placeholder="CPF/CNPJ" />
                  <input id="cte-part-0-ie" disabled={locked} value={doc.remetente.ie ?? ''} onChange={(e) => onChange({ ...doc, remetente: { ...doc.remetente, ie: e.target.value } })} className="gm-input font-mono text-xs" placeholder="IE" />
                </div>
                <select disabled={locked} value={doc.remetente.indIE} onChange={(e) => onChange({ ...doc, remetente: { ...doc.remetente, indIE: e.target.value as '1' | '2' | '9' } })} className="gm-select text-xs">
                  <option value="1">1 — Contribuinte ICMS</option>
                  <option value="2">2 — Contribuinte Isento</option>
                  <option value="9">9 — Não contribuinte</option>
                </select>
              </div>

              <div className="gm-surface-subtle p-3.5 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wide">Destinatário</div>
                <input disabled={locked} value={doc.destinatario.razaoSocial} onChange={(e) => onChange({ ...doc, destinatario: { ...doc.destinatario, razaoSocial: e.target.value } })} className="gm-input" placeholder="Razão social" />
                <div className="grid grid-cols-2 gap-2">
                  <input id="cte-part-3-doc" disabled={locked} value={doc.destinatario.documento} onChange={(e) => onChange({ ...doc, destinatario: { ...doc.destinatario, documento: e.target.value } })} className="gm-input font-mono text-xs" placeholder="CPF/CNPJ" />
                  <input id="cte-part-3-ie" disabled={locked} value={doc.destinatario.ie ?? ''} onChange={(e) => onChange({ ...doc, destinatario: { ...doc.destinatario, ie: e.target.value } })} className={`gm-input font-mono text-xs ${doc.destinatario.indIE === '1' && !doc.destinatario.ie?.trim() ? 'gm-input-error' : ''}`} placeholder="IE (não preenche ISENTO)" />
                </div>
                <select disabled={locked} value={doc.destinatario.indIE} onChange={(e) => onChange({ ...doc, destinatario: { ...doc.destinatario, indIE: e.target.value as '1' | '2' | '9' } })} className="gm-select text-xs">
                  <option value="1">1 — Contribuinte ICMS</option>
                  <option value="2">2 — Contribuinte Isento</option>
                  <option value="9">9 — Não contribuinte</option>
                </select>
              </div>
            </div>

            {doc.tomaTipo === '4' && (
              <div className="gm-surface-subtle p-3.5 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wide">Outros Tomadores (toma4)</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input id="cte-toma4-doc" disabled={locked} value={doc.toma4?.documento ?? ''} onChange={(e) => onChange({ ...doc, toma4: { ...(doc.toma4 ?? doc.destinatario), documento: e.target.value } })} className="gm-input font-mono text-xs" placeholder="CNPJ/CPF" />
                  <input disabled={locked} value={doc.toma4?.razaoSocial ?? ''} onChange={(e) => onChange({ ...doc, toma4: { ...(doc.toma4 ?? doc.destinatario), razaoSocial: e.target.value } })} className="gm-input text-xs" placeholder="Nome / Razão social" />
                  <input id="cte-toma4-ie" disabled={locked} value={doc.toma4?.ie ?? ''} onChange={(e) => onChange({ ...doc, toma4: { ...(doc.toma4 ?? doc.destinatario), ie: e.target.value } })} className="gm-input font-mono text-xs" placeholder="IE" />
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="gm-surface-subtle p-4 space-y-2.5">
                <div className="text-xs font-bold uppercase">Importar XML da NF-e</div>
                <div className="flex flex-wrap gap-2">
                  <label className={`gm-btn-secondary !text-xs ${locked ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}>
                    <Upload className="w-3.5 h-3.5" /> Selecionar arquivo .xml
                    <input type="file" accept=".xml" className="hidden" onChange={handleFileUpload} disabled={locked} />
                  </label>
                  {sampleXmls.map((s) => (
                    <button key={s.chave} type="button" disabled={locked} onClick={() => handleImportXml(s.xml)} className="gm-btn-secondary !py-1 !px-2 !text-[11px]">
                      + {s.label.slice(0, 22)}...
                    </button>
                  ))}
                </div>
                {xmlFeedback && <p className="text-xs wrap-anywhere" style={{ color: 'var(--brand-teal-deep)' }}>{xmlFeedback}</p>}
              </div>

              <div className="gm-surface-subtle p-4 space-y-2.5">
                <label className="gm-label !mb-0" htmlFor="cte-doc-chave-input">Digitar chave de acesso (44 posições)</label>
                <div className="flex gap-2">
                  <input id="cte-doc-chave-input" disabled={locked} value={manualKey} onChange={(e) => setManualKey(e.target.value)} placeholder="Cole a chave NF-e de 44 dígitos" className="gm-input font-mono text-xs" />
                  <button type="button" disabled={locked} onClick={handleAddManualKey} className="gm-btn-primary shrink-0 !text-xs">
                    Adicionar
                  </button>
                </div>
              </div>
            </div>

            <div className="gm-table-wrap border rounded-lg" style={{ borderColor: 'var(--border-subtle)' }}>
              <table className="gm-table">
                <thead>
                  <tr><th>#</th><th>Chave de acesso</th><th>Origem</th><th className="text-right">Valor</th><th>Ação</th></tr>
                </thead>
                <tbody>
                  {doc.docs.map((d, idx) => {
                    const isDup = doc.docs.filter((o) => o.chave === d.chave).length > 1;
                    return (
                      <tr key={d.id} id={`cte-doc-${idx}`} style={isDup ? { background: 'var(--status-error-bg)' } : undefined}>
                        <td className="tabular-nums font-semibold">{idx + 1}</td>
                        <td className="font-mono text-xs break-all">
                          {d.chave}
                          {isDup && <span className="ml-2 font-sans font-bold text-red-700 dark:text-red-300">(Duplicada · G039/527)</span>}
                        </td>
                        <td className="text-xs uppercase">{d.origem}</td>
                        <td className="text-right tabular-nums text-xs">{d.valorCarga ? formatBRL(d.valorCarga) : '—'}</td>
                        <td>
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => onChange({ ...doc, docs: doc.docs.filter((item) => item.id !== d.id) })}
                            className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer disabled:opacity-40"
                            title="Remover chave"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="gm-label" htmlFor="cte-propred">Produto predominante (proPred)</label>
              <input id="cte-propred" disabled={locked} value={doc.proPred} onChange={(e) => onChange({ ...doc, proPred: e.target.value })} className="gm-input" />
            </div>
            <div>
              <label className="gm-label" htmlFor="cte-vcarga">Valor da carga (vCarga)</label>
              <input id="cte-vcarga" type="number" step="0.01" disabled={locked} value={doc.vCarga} onChange={(e) => onChange({ ...doc, vCarga: Number(e.target.value) })} className="gm-input tabular-nums" />
            </div>
            <div>
              <label className="gm-label" htmlFor="cte-rntrc">RNTRC (8 dígitos)</label>
              <input id="cte-rntrc" disabled={locked} value={doc.rntrc} onChange={(e) => onChange({ ...doc, rntrc: e.target.value })} className="gm-input font-mono" />
            </div>
            <div className="sm:col-span-3" id="cte-medicoes">
              <div className="text-xs font-bold mb-2">Medições físicas (infQ)</div>
              {doc.medicoes.map((m, i) => (
                <div key={m.id} className="grid grid-cols-3 gap-2 mb-2">
                  <select disabled={locked} value={m.cUnid} onChange={(e) => onChange({ ...doc, medicoes: doc.medicoes.map((x, idx) => idx === i ? { ...x, cUnid: e.target.value as '01' } : x) })} className="gm-select text-xs">
                    <option value="01">01 — KG</option>
                    <option value="02">02 — TON</option>
                    <option value="03">03 — UNIDADE</option>
                  </select>
                  <input disabled={locked} value={m.tpMed} onChange={(e) => onChange({ ...doc, medicoes: doc.medicoes.map((x, idx) => idx === i ? { ...x, tpMed: e.target.value } : x) })} className="gm-input text-xs" />
                  <input type="number" step="0.01" disabled={locked} value={m.qCarga} onChange={(e) => onChange({ ...doc, medicoes: doc.medicoes.map((x, idx) => idx === i ? { ...x, qCarga: Number(e.target.value) } : x) })} className="gm-input text-xs tabular-nums" />
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="gm-label" htmlFor="cte-vtprest">Total da prestação (vTPrest) <OriginChip kind="Editável" /></label>
                <input id="cte-vtprest" type="number" step="0.01" disabled={locked} value={doc.vTPrest} onChange={(e) => onChange({ ...doc, vTPrest: Number(e.target.value), valorTotal: Number(e.target.value) })} className="gm-input tabular-nums" />
              </div>
              <div>
                <label className="gm-label" htmlFor="cte-vrec">Valor a receber (vRec) <OriginChip kind="Editável" /></label>
                <input id="cte-vrec" type="number" step="0.01" disabled={locked} value={doc.vRec} onChange={(e) => onChange({ ...doc, vRec: Number(e.target.value) })} className={`gm-input tabular-nums ${excesso > 0 ? 'gm-input-error' : ''}`} />
              </div>
              <div>
                <label className="gm-label">ICMS calculado <OriginChip kind="Calculado" /></label>
                <input readOnly value={`${doc.icmsAliq}% · ${formatBRL(doc.icmsValor)}`} className="gm-input tabular-nums" />
              </div>
              <div className="flex items-end">
                <button id="cte-btn-recalc-icms" type="button" disabled={locked} onClick={recalcIcms} className="gm-btn-secondary w-full">
                  Recalcular ICMS
                </button>
              </div>
            </div>

            {excesso > 0 && (
              <div className="p-3.5 rounded-lg border text-xs" style={{ background: 'var(--status-error-bg)', borderColor: 'var(--status-error-border)', color: 'var(--status-error-text)' }}>
                <strong>G048 · Rejeição 531 (validação local):</strong> excesso de <strong>{formatBRL(excesso)}</strong> no campo <code>vRec</code>. Ajuste manualmente — o sistema nunca reduz o valor automaticamente.
              </div>
            )}

            <div className="gm-surface-subtle p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div><strong>CST ICMS:</strong> {doc.icmsCst}</div>
              <div><strong>IBS/CBS (CST / cClassTrib):</strong> {doc.ibsCbsCst} / {doc.ibsCbsClassTrib}</div>
              <div><strong>NT 2027.001:</strong> Desativada (não antecipada)</div>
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
