import React, { useState } from 'react';
import type { CIOTContract, ValidationIssue } from '../../engine/types.ts';
import { calcPisoMinimoReferencia } from '../../engine/tables.ts';
import { formatBRL } from '../../engine/money.ts';
import { StatusBadge } from '../../components/Badges.tsx';
import { AuxiliaryPreviewModal, EditorActionBar, PayloadModal, ReviewIssuesPanel } from '../../components/EditorShared.tsx';
import { CheckCircle2, Link2, Plus, Trash2 } from 'lucide-react';

const STEPS = ['Enquadramento', 'Contrato', 'Frota e viagem', 'Carga e preço', 'Pagamento', 'Revisão'];

export function CIOTEditorView({
  doc,
  readOnly,
  onChange,
  onSave,
  onValidate,
  onSubmit,
  onConsult,
  onLinkToMDFe,
}: {
  doc: CIOTContract;
  readOnly: boolean;
  onChange: (next: CIOTContract) => void;
  onSave: () => void;
  onValidate: () => void;
  onSubmit: () => void;
  onConsult: () => void;
  onLinkToMDFe?: (ciot: CIOTContract) => void;
}) {
  const [step, setStep] = useState(0);
  const [showPayload, setShowPayload] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const isFinal = doc.status === 'autorizado' || doc.status === 'encerrado' || doc.status === 'cancelado';
  const locked = readOnly || isFinal;

  const totalEixos = doc.veiculoEixos + doc.implementos.reduce((a, i) => a + i.eixos, 0);
  const pisoRef = calcPisoMinimoReferencia({
    tipoCargaAntt: doc.tipoCargaAntt,
    eixos: totalEixos,
    distanciaKm: Math.max(0, doc.distanciaKm),
    altoDesempenho: doc.altoDesempenho,
    retornoVazio: doc.retornoVazio,
  });

  const handleFocusIssue = (issue: ValidationIssue) => {
    const idx = STEPS.findIndex((s) => s.toLowerCase().startsWith(issue.section.toLowerCase().slice(0, 5)));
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
              CIOT · ANTT · Portaria SUROC 6 / DCS PEF v1.1
            </div>
            <h1 className="text-xl font-bold mt-0.5">
              {doc.ciotCodigo12 ? `CIOT ${doc.ciotCodigo12}-${doc.ciotVerificador}` : 'Contrato de Transporte (Sem CIOT)'}
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Prazo de encerramento: {doc.tipoViagem === '3' ? '30 dias após término (TAC-Agregado)' : 'até 5 dias após término'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={doc.status} />
            {doc.ciotCodigo12 && onLinkToMDFe && (
              <button type="button" onClick={() => onLinkToMDFe(doc)} className="gm-btn-primary !py-1.5 !text-xs">
                <Link2 className="w-3.5 h-3.5" /> Vincular ao MDF-e compatível
              </button>
            )}
          </div>
        </div>

        {doc.ciotCodigo12 && (
          <div className="p-3.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-xs" style={{ background: 'var(--status-ok-bg)', borderColor: 'var(--status-ok-border)', color: 'var(--status-ok-text)' }}>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                <strong>Registro confirmado:</strong> código <code>{doc.ciotCodigo12}</code> DV <code>{doc.ciotVerificador}</code> · Protocolo <code>{doc.protocolo}</code>
              </span>
            </div>
            <button type="button" onClick={() => setShowPreview(true)} className="font-bold underline cursor-pointer">
              Consultar registro / AvisoTransportador
            </button>
          </div>
        )}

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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="gm-label">Quem executa o transporte?</label>
              <select disabled={locked} value={doc.executorTipo} onChange={(e) => onChange({ ...doc, executorTipo: e.target.value as CIOTContract['executorTipo'] })} className="gm-select">
                <option value="TAC">TAC ou equiparado</option>
                <option value="ETC_NAO_EQUIPARADA">ETC não equiparada</option>
                <option value="SUBCONTRATACAO">Subcontratação (identificar executor efetivo)</option>
              </select>
            </div>
            <div>
              <label className="gm-label">Responsável pela declaração</label>
              <select disabled={locked} value={doc.responsavelDeclaracao} onChange={(e) => onChange({ ...doc, responsavelDeclaracao: e.target.value as CIOTContract['responsavelDeclaracao'] })} className="gm-select">
                <option value="TRANSPORTADORA_HABILITADA">Transportadora (integração própria/IPEF)</option>
                <option value="CONTRATANTE_VIA_IPEF">Contratante via instituição autorizada</option>
              </select>
            </div>
            <div className="sm:col-span-2 gm-surface-subtle p-3.5 space-y-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input type="checkbox" disabled={locked} checked={doc.dispensaArt29} onChange={(e) => onChange({ ...doc, dispensaArt29: e.target.checked })} />
                Documentar dispensa do art. 29 (não presumir por frota própria)
              </label>
              {doc.dispensaArt29 && (
                <select id="ciot-dispensa-motivo" disabled={locked} value={doc.dispensaMotivo} onChange={(e) => onChange({ ...doc, dispensaMotivo: e.target.value as CIOTContract['dispensaMotivo'] })} className="gm-select text-xs">
                  <option value="">Selecione o motivo legal...</option>
                  <option value="VEICULO_NOVO">Autotransporte de veículo novo não emplacado</option>
                  <option value="COMPOSICAO_ESPECIAL">Composição especial não homologada</option>
                  <option value="INTERNACIONAL">Transporte internacional nos termos previstos</option>
                </select>
              )}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="gm-label">Tipo de viagem</label>
                <select disabled={locked} value={doc.tipoViagem} onChange={(e) => onChange({ ...doc, tipoViagem: e.target.value as CIOTContract['tipoViagem'] })} className="gm-select">
                  <option value="1">1 — Lotação (1 contratante)</option>
                  <option value="2">2 — Fracionada (2+ contratantes)</option>
                  <option value="3">3 — TAC-Agregado (10–30 dias)</option>
                </select>
              </div>
              <div>
                <label className="gm-label" htmlFor="ciot-contratado-rntrc">RNTRC do contratado</label>
                <input id="ciot-contratado-rntrc" disabled={locked} value={doc.contratadoRntrc} onChange={(e) => onChange({ ...doc, contratadoRntrc: e.target.value })} className="gm-input font-mono" />
              </div>
              <div className="flex items-end">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer pb-2">
                  <input type="checkbox" disabled={locked} checked={doc.contratadoRntrcAtivo} onChange={(e) => onChange({ ...doc, contratadoRntrcAtivo: e.target.checked })} />
                  RNTRC ativo na ANTT
                </label>
              </div>
              <div>
                <label className="gm-label" htmlFor="ciot-contratante-doc">CPF/CNPJ Contratante</label>
                <input id="ciot-contratante-doc" disabled={locked} value={doc.contratanteDoc} onChange={(e) => onChange({ ...doc, contratanteDoc: e.target.value })} className="gm-input font-mono" />
              </div>
              <div className="sm:col-span-2">
                <label className="gm-label">Nome Contratante</label>
                <input disabled={locked} value={doc.contratanteNome} onChange={(e) => onChange({ ...doc, contratanteNome: e.target.value })} className="gm-input" />
              </div>
            </div>

            {doc.tipoViagem === '2' && (
              <div className="gm-surface-subtle p-3.5 space-y-2.5" id="ciot-demais-contratantes">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase">Demais contratantes (art. 7º · ContratantesCargaFrac)</span>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => onChange({ ...doc, demaisContratantes: [...doc.demaisContratantes, { id: `dc-${Date.now()}`, doc: '', nome: '' }] })}
                    className="gm-btn-secondary !py-1 !px-2 !text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar contratante
                  </button>
                </div>
                {doc.demaisContratantes.length === 0 && (
                  <p className="text-xs" style={{ color: 'var(--status-error-text)' }}>
                    Obrigatório adicionar ao menos um contratante adicional na viagem fracionada.
                  </p>
                )}
                {doc.demaisContratantes.map((dc, idx) => (
                  <div key={dc.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input id={`ciot-dc-${idx}`} disabled={locked} value={dc.doc} onChange={(e) => onChange({ ...doc, demaisContratantes: doc.demaisContratantes.map((x) => x.id === dc.id ? { ...x, doc: e.target.value } : x) })} placeholder="CPF/CNPJ" className="gm-input sm:col-span-4 font-mono text-xs" />
                    <input disabled={locked} value={dc.nome} onChange={(e) => onChange({ ...doc, demaisContratantes: doc.demaisContratantes.map((x) => x.id === dc.id ? { ...x, nome: e.target.value } : x) })} placeholder="Razão social / Nome" className="gm-input sm:col-span-7 text-xs" />
                    <button type="button" disabled={locked} onClick={() => onChange({ ...doc, demaisContratantes: doc.demaisContratantes.filter((x) => x.id !== dc.id) })} className="p-1.5 text-red-600 cursor-pointer sm:col-span-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="gm-label" htmlFor="ciot-placa">Placa automotor</label>
              <input id="ciot-placa" disabled={locked} value={doc.veiculoPlaca} onChange={(e) => onChange({ ...doc, veiculoPlaca: e.target.value.toUpperCase() })} className="gm-input font-mono" />
            </div>
            <div>
              <label className="gm-label" htmlFor="ciot-eixos">Eixos do automotor</label>
              <input id="ciot-eixos" type="number" min={2} disabled={locked} value={doc.veiculoEixos} onChange={(e) => onChange({ ...doc, veiculoEixos: Number(e.target.value) })} className="gm-input tabular-nums" />
            </div>
            <div>
              <label className="gm-label" htmlFor="ciot-km">Distância (km)</label>
              <input id="ciot-km" type="number" min={1} disabled={locked} value={doc.distanciaKm} onChange={(e) => onChange({ ...doc, distanciaKm: Number(e.target.value) })} className="gm-input tabular-nums" />
            </div>
            <div>
              <label className="gm-label">Data início</label>
              <input type="date" disabled={locked} value={doc.dataInicio} onChange={(e) => onChange({ ...doc, dataInicio: e.target.value })} className="gm-input" />
            </div>
            <div>
              <label className="gm-label" htmlFor="ciot-data-fim">Data fim</label>
              <input id="ciot-data-fim" type="date" disabled={locked} value={doc.dataFim} onChange={(e) => onChange({ ...doc, dataFim: e.target.value })} className="gm-input" />
            </div>
            <div>
              <label className="gm-label">Padrão origem/destino</label>
              <select disabled={locked} value={doc.padraoLocal} onChange={(e) => onChange({ ...doc, padraoLocal: e.target.value as CIOTContract['padraoLocal'] })} className="gm-select">
                <option value="MUNICIPIO">Município IBGE</option>
                <option value="CEP">CEP</option>
                <option value="COORDENADAS">Coordenadas</option>
              </select>
            </div>
            <div>
              <label className="gm-label" htmlFor="ciot-origem">Origem</label>
              <input id="ciot-origem" disabled={locked} value={doc.origemValor} onChange={(e) => onChange({ ...doc, origemValor: e.target.value })} className="gm-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="gm-label">Destino</label>
              <input disabled={locked} value={doc.destinoValor} onChange={(e) => onChange({ ...doc, destinoValor: e.target.value })} className="gm-input" />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="gm-label" htmlFor="ciot-natureza">Natureza da carga</label>
                <input id="ciot-natureza" disabled={locked} value={doc.naturezaCarga} onChange={(e) => onChange({ ...doc, naturezaCarga: e.target.value })} className="gm-input" />
              </div>
              <div>
                <label className="gm-label" htmlFor="ciot-ncm4">NCM (4 dígitos)</label>
                <input id="ciot-ncm4" maxLength={4} disabled={locked} value={doc.ncm4} onChange={(e) => onChange({ ...doc, ncm4: e.target.value })} className="gm-input font-mono" />
              </div>
              <div>
                <label className="gm-label" htmlFor="ciot-peso">Peso (kg)</label>
                <input id="ciot-peso" type="number" disabled={locked} value={doc.pesoKg} onChange={(e) => onChange({ ...doc, pesoKg: Number(e.target.value) })} className="gm-input tabular-nums" />
              </div>
              <div>
                <label className="gm-label">Tipo carga ANTT</label>
                <select disabled={locked} value={doc.tipoCargaAntt} onChange={(e) => onChange({ ...doc, tipoCargaAntt: e.target.value as CIOTContract['tipoCargaAntt'] })} className="gm-select">
                  <option value="CARGA_GERAL">Carga geral</option>
                  <option value="GRANEL_SOLIDO">Granel sólido</option>
                  <option value="GRANEL_LIQUIDO">Granel líquido</option>
                  <option value="FRIGORIFICADA">Frigorificada</option>
                  <option value="PERIGOSA">Perigosa</option>
                </select>
              </div>
              <div>
                <label className="gm-label" htmlFor="ciot-valor-frete">Valor do frete (R$)</label>
                <input id="ciot-valor-frete" type="number" step="0.01" disabled={locked} value={doc.valorFrete} onChange={(e) => onChange({ ...doc, valorFrete: Number(e.target.value), valorTotal: Number(e.target.value) })} className="gm-input tabular-nums" />
              </div>
              <div className="sm:col-span-2 gm-mint-box p-3 text-xs flex flex-col justify-center">
                <div><strong>Piso mínimo de referência ({totalEixos} eixos):</strong> {formatBRL(pisoRef)}</div>
                <div className="opacity-80 mt-0.5">Tabela de referência para simulação; não substitui a consulta oficial ANTT.</div>
              </div>
            </div>
            {doc.tipoViagem === '1' && (
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" disabled={locked} checked={doc.altoDesempenho} onChange={(e) => onChange({ ...doc, altoDesempenho: e.target.checked })} /> Alto desempenho
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" disabled={locked} checked={doc.retornoVazio} onChange={(e) => onChange({ ...doc, retornoVazio: e.target.checked })} /> Retorno vazio devido
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" disabled={locked} checked={doc.composicaoVeicular} onChange={(e) => onChange({ ...doc, composicaoVeicular: e.target.checked })} /> Composição veicular
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" disabled={locked} checked={doc.pisoAplicavel} onChange={(e) => onChange({ ...doc, pisoAplicavel: e.target.checked })} /> Piso mínimo aplicável
                </label>
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="gm-label">Meio de pagamento</label>
                <select disabled={locked} value={doc.meioPagamento} onChange={(e) => onChange({ ...doc, meioPagamento: e.target.value as CIOTContract['meioPagamento'] })} className="gm-select">
                  <option value="CONTA_BANCARIA">Conta bancária</option>
                  <option value="PIX">PIX (exige chave + identificador)</option>
                  <option value="CARTAO_FROTA">Cartão frota / IPEF</option>
                </select>
              </div>
              <div>
                <label className="gm-label">Forma</label>
                <select disabled={locked} value={doc.indPag} onChange={(e) => onChange({ ...doc, indPag: e.target.value as '0' | '1' })} className="gm-select">
                  <option value="0">0 — À vista (omite parcelas do JSON)</option>
                  <option value="1">1 — A prazo (exige parcelas)</option>
                </select>
              </div>
              <div>
                <label className="gm-label" htmlFor="ciot-titular-doc">CPF/CNPJ titular crédito</label>
                <input id="ciot-titular-doc" disabled={locked} value={doc.titularCreditoDoc} onChange={(e) => onChange({ ...doc, titularCreditoDoc: e.target.value })} className="gm-input font-mono" />
              </div>
            </div>

            {doc.meioPagamento === 'PIX' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="gm-label" htmlFor="ciot-pix-chave">Chave Pix (mascarada nos logs)</label>
                  <input id="ciot-pix-chave" disabled={locked} value={doc.pixChave} onChange={(e) => onChange({ ...doc, pixChave: e.target.value })} className="gm-input" />
                </div>
                <div>
                  <label className="gm-label" htmlFor="ciot-pix-id">Identificador Pix (DCS PEF v1.1)</label>
                  <input id="ciot-pix-id" disabled={locked} value={doc.pixIdentificador} onChange={(e) => onChange({ ...doc, pixIdentificador: e.target.value })} className="gm-input font-mono" />
                </div>
              </div>
            )}

            {doc.meioPagamento === 'CONTA_BANCARIA' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="gm-label" htmlFor="ciot-banco">Banco</label>
                  <input id="ciot-banco" disabled={locked} value={doc.banco} onChange={(e) => onChange({ ...doc, banco: e.target.value })} className="gm-input font-mono" />
                </div>
                <div>
                  <label className="gm-label">Agência</label>
                  <input disabled={locked} value={doc.agencia} onChange={(e) => onChange({ ...doc, agencia: e.target.value })} className="gm-input font-mono" />
                </div>
                <div>
                  <label className="gm-label">Conta</label>
                  <input disabled={locked} value={doc.conta} onChange={(e) => onChange({ ...doc, conta: e.target.value })} className="gm-input font-mono" />
                </div>
              </div>
            )}

            {doc.indPag === '1' && (
              <div className="gm-surface-subtle p-3.5 space-y-2.5" id="ciot-parcelas">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase">Parcelas</span>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      onChange({
                        ...doc,
                        parcelas: [...doc.parcelas, { id: `p-${Date.now()}`, nParcela: doc.parcelas.length + 1, dVenc: '2027-01-20', vParcela: doc.valorFrete }],
                      })
                    }
                    className="gm-btn-secondary !py-1 !px-2 !text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Parcela
                  </button>
                </div>
                {doc.parcelas.map((p, idx) => (
                  <div key={p.id} className="grid grid-cols-12 gap-2 items-center">
                    <span className="col-span-2 text-xs font-bold">#{p.nParcela}</span>
                    <input id={`ciot-parc-${idx}`} type="date" disabled={locked} value={p.dVenc} onChange={(e) => onChange({ ...doc, parcelas: doc.parcelas.map((x) => x.id === p.id ? { ...x, dVenc: e.target.value } : x) })} className="gm-input col-span-5 text-xs" />
                    <input type="number" step="0.01" disabled={locked} value={p.vParcela} onChange={(e) => onChange({ ...doc, parcelas: doc.parcelas.map((x) => x.id === p.id ? { ...x, vParcela: Number(e.target.value) } : x) })} className="gm-input col-span-4 text-xs tabular-nums" />
                    <button type="button" disabled={locked} onClick={() => onChange({ ...doc, parcelas: doc.parcelas.filter((x) => x.id !== p.id) })} className="p-1 text-red-600 col-span-1 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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

      {showPayload && <PayloadModal doc={doc} onClose={() => setShowPayload(false)} />}
      {showPreview && <AuxiliaryPreviewModal doc={doc} onClose={() => setShowPreview(false)} />}
    </div>
  );
}
