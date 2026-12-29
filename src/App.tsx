import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Ambiente,
  AnyFiscalDoc,
  CIOTContract,
  CTeDraft,
  EventoFiscal,
  MDFeDraft,
  ModeloCodigo,
  NFSeDPSDraft,
  NFeDraft,
  NetworkSimMode,
  OportunidadeCRM,
  PerfilAcesso,
  Viagem,
} from './engine/types.ts';
import { createSeedData } from './engine/seed.ts';
import {
  canPerformWrite,
  consultAttempt,
  createInitialRuntimeState,
  submitDocumentPipeline,
  validateAnyDoc,
} from './engine/serverRuntime.ts';
import { calcItemSubtotal } from './engine/money.ts';
import { RULE_PACK_VERSION } from './engine/tables.ts';
import { AlertTriangle, CheckCircle2, X, XCircle } from 'lucide-react';
import { TopBar } from './components/TopBar.tsx';
import { Sidebar, type NavView } from './components/Sidebar.tsx';
import { DashboardView } from './views/DashboardView.tsx';
import { ViagemView } from './views/ViagemView.tsx';
import { FiscalListView } from './views/FiscalListView.tsx';
import { CatalogView } from './views/CatalogView.tsx';
import { AcceptanceView } from './views/AcceptanceView.tsx';
import { CTeEditorView } from './views/editors/CTeEditorView.tsx';
import { MDFeEditorView } from './views/editors/MDFeEditorView.tsx';
import { CIOTEditorView } from './views/editors/CIOTEditorView.tsx';
import { NFSeEditorView } from './views/editors/NFSeEditorView.tsx';
import { NFeEditorView } from './views/editors/NFeEditorView.tsx';

const STORAGE_KEY = 'gerentemax_emissao_fiscal_v1';

export default function App() {
  const initialSeed = useMemo(() => createSeedData(), []);
  const runtimeRef = useRef(createInitialRuntimeState());

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return (localStorage.getItem('gm_theme') as 'light' | 'dark') || 'light';
    } catch {
      return 'light';
    }
  });
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeFilialId, setActiveFilialId] = useState('filial-ba');
  const [activeAmbiente, setActiveAmbiente] = useState<Ambiente>('homologacao');
  const [perfil, setPerfil] = useState<PerfilAcesso>('fiscal');
  const [networkMode, setNetworkMode] = useState<NetworkSimMode>('normal');

  const [docs, setDocs] = useState<AnyFiscalDoc[]>(initialSeed.docs);
  const [viagens, setViagens] = useState<Viagem[]>(initialSeed.viagens);
  const [oportunidades, setOportunidades] = useState<OportunidadeCRM[]>(initialSeed.oportunidades);
  const [eventos, setEventos] = useState<EventoFiscal[]>(initialSeed.eventos);

  const [activeDocId, setActiveDocId] = useState<string>('mdfe-v024');
  const [toast, setToast] = useState<{ kind: 'ok' | 'err' | 'warn'; msg: string } | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('gm_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ updatedAt: new Date().toISOString(), count: docs.length }));
    } catch {
      // ignore
    }
  }, [docs]);

  const showToast = (kind: 'ok' | 'err' | 'warn', msg: string) => {
    setToast({ kind, msg });
    window.clearTimeout((window as unknown as { __gmToast?: number }).__gmToast);
    (window as unknown as { __gmToast?: number }).__gmToast = window.setTimeout(() => setToast(null), 4200);
  };

  const activeFilial =
    runtimeRef.current.filiais.find((f) => f.id === activeFilialId) ?? runtimeRef.current.filiais[0];

  const activeModelo: ModeloCodigo =
    activeView === 'cte'
      ? '57'
      : activeView === 'mdfe'
        ? '58'
        : activeView === 'ciot'
          ? 'CIOT'
          : activeView === 'nfse'
            ? 'DPS'
            : '55';

  const readOnly = !canPerformWrite(perfil);

  const getCurrentDocForKind = <T extends AnyFiscalDoc>(kind: T['docKind']): T | undefined => {
    const exact = docs.find((d) => d.id === activeDocId && d.docKind === kind);
    if (exact) return exact as T;
    const inCtx = docs.find((d) => d.docKind === kind && d.filialId === activeFilialId && d.ambiente === activeAmbiente);
    if (inCtx) return inCtx as T;
    return docs.find((d) => d.docKind === kind) as T | undefined;
  };

  const upsertDoc = (next: AnyFiscalDoc, bumpVersion = false) => {
    const stamped: AnyFiscalDoc = {
      ...next,
      version: bumpVersion ? next.version + 1 : next.version,
      updatedAt: new Date().toISOString(),
    };
    setDocs((prev) => {
      const exists = prev.some((d) => d.id === stamped.id);
      return exists ? prev.map((d) => (d.id === stamped.id ? stamped : d)) : [stamped, ...prev];
    });
  };

  const handleOpenDoc = (doc: AnyFiscalDoc) => {
    setActiveDocId(doc.id);
    setActiveView(doc.docKind);
  };

  const handleSaveDoc = (doc: AnyFiscalDoc) => {
    upsertDoc(doc, true);
    showToast('ok', `Rascunho salvo automaticamente (versão v${doc.version + 1}).`);
  };

  const handleValidateDoc = (doc: AnyFiscalDoc) => {
    const validation = validateAnyDoc(doc);
    const updated: AnyFiscalDoc = {
      ...doc,
      lastValidation: validation,
      rulePackVersion: RULE_PACK_VERSION,
      status: doc.status === 'autorizado' || doc.status === 'encerrado' ? doc.status : validation.valid ? 'pronto' : 'com_pendencias',
      updatedAt: new Date().toISOString(),
    };
    upsertDoc(updated);
    if (validation.valid) {
      showToast('ok', 'Validação concluída sem bloqueios locais.');
    } else {
      const count = validation.issues.filter((i) => i.severity !== 'alerta').length;
      showToast('err', `Validação local encontrou ${count} pendência(s) bloqueante(s).`);
    }
  };

  const handleSubmitDoc = (doc: AnyFiscalDoc) => {
    const outcome = submitDocumentPipeline({
      state: runtimeRef.current,
      doc,
      activeFilialId,
      activeAmbiente,
      perfil,
      networkMode,
    });
    upsertDoc(outcome.doc);
    if (outcome.event) setEventos((prev) => [outcome.event!, ...prev]);

    if (outcome.ok) {
      showToast('ok', outcome.attempt?.mensagem ?? 'Documento autorizado (simulação).');
    } else if (outcome.doc.status === 'aguardando_consulta') {
      showToast('warn', outcome.errorMessage ?? 'Timeout simulado. Clique em "Consultar tentativa" para recuperar sem nova numeração.');
    } else {
      showToast('err', outcome.errorMessage ?? 'Envio bloqueado. Verifique a aba Revisão.');
    }
  };

  const handleConsultDoc = (doc: AnyFiscalDoc) => {
    if (!doc.pendingAttemptKey) return;
    const outcome = consultAttempt(runtimeRef.current, doc, doc.pendingAttemptKey);
    upsertDoc(outcome.doc);
    if (outcome.event) setEventos((prev) => [outcome.event!, ...prev]);
    if (outcome.ok) {
      showToast('ok', outcome.event?.mensagem ?? 'Resultado recuperado com sucesso.');
    } else {
      showToast('err', outcome.errorMessage ?? 'Não foi possível consultar a tentativa.');
    }
  };

  const handleLinkCIOTToMDFe = (ciot: CIOTContract) => {
    if (!ciot.ciotCodigo12) return;
    const targetMdfe = docs.find((d) => d.id === ciot.mdfeVinculadoId) ?? docs.find((d) => d.docKind === 'mdfe' && d.viagemId === ciot.viagemId);
    if (!targetMdfe || targetMdfe.docKind !== 'mdfe') {
      showToast('warn', 'Nenhum MDF-e compatível localizado para vincular.');
      return;
    }
    const patched: MDFeDraft = {
      ...targetMdfe,
      ciotCodigo: ciot.ciotCodigo12,
      ciotResponsavelDoc: ciot.contratanteDoc,
      ciotIdVinculado: ciot.id,
      version: targetMdfe.version + 1,
    };
    const validation = validateAnyDoc(patched);
    const finalized: MDFeDraft = {
      ...patched,
      lastValidation: validation,
      status: validation.valid ? 'pronto' : 'com_pendencias',
    };
    upsertDoc(finalized);
    if (ciot.viagemId && validation.valid) {
      setViagens((prev) => prev.map((v) => (v.id === ciot.viagemId ? { ...v, status: 'em_transito' } : v)));
    }
    setActiveDocId(finalized.id);
    setActiveView('mdfe');
    showToast('ok', `CIOT ${ciot.ciotCodigo12} vinculado ao MDF-e! Pendência F113 reavaliada.`);
  };

  const handleInvoiceOpportunity = (opp: OportunidadeCRM, qty: number) => {
    if (readOnly) {
      showToast('err', 'Perfil Auditor não pode gerar novos rascunhos.');
      return;
    }
    const baseNfe = docs.find((d) => d.docKind === 'nfe') as NFeDraft;
    const sub = calcItemSubtotal(qty, opp.precoUnitario, 0);
    const newId = `nfe-crm-${Date.now()}`;
    const draft: NFeDraft = {
      ...structuredClone(baseNfe),
      id: newId,
      filialId: opp.filialId,
      ambiente: opp.ambiente,
      serie: activeFilial.series.find((s) => s.modelo === '55' && s.ambiente === opp.ambiente)?.serie ?? '901',
      numero: '0',
      status: 'rascunho',
      version: 1,
      chaveAcesso: undefined,
      protocolo: undefined,
      crmOportunidadeId: opp.id,
      viagemId: undefined,
      clienteNome: opp.clienteNome,
      valorTotal: sub.subtotal,
      vNfDeclared: sub.subtotal,
      destinatario: {
        ...baseNfe.destinatario,
        documento: opp.clienteDocumento,
        razaoSocial: opp.clienteNome,
        uf: opp.clienteUF,
        cMun: opp.clienteCMun,
        xMun: opp.clienteXMun,
      },
      itens: [
        {
          ...baseNfe.itens[0],
          id: `it-${Date.now()}`,
          nItem: 1,
          cProd: opp.codigo,
          xProd: opp.produtoDescricao,
          ncm: opp.ncm,
          cfop: opp.cfop,
          uCom: opp.unidade,
          qCom: `${qty}.0000`,
          vUnCom: `${opp.precoUnitario}.0000000000`,
          vProdDeclared: sub.vProd,
          vDesc: 0,
        },
      ],
      pagamentos: [{ id: `pag-${Date.now()}`, tPag: '15', vPag: sub.subtotal, indPag: '1' }],
      duplicatas: [{ id: `dup-${Date.now()}`, nDup: '001', dVenc: '2027-01-28', vDup: sub.subtotal }],
      infCpl: `Faturamento parcial da oportunidade ${opp.codigo}.`,
    };
    draft.lastValidation = validateAnyDoc(draft);
    draft.status = draft.lastValidation.valid ? 'pronto' : 'com_pendencias';

    setOportunidades((prev) =>
      prev.map((o) =>
        o.id === opp.id
          ? { ...o, quantidadeFaturada: o.quantidadeFaturada + qty, ultimoRascunhoNFeId: newId }
          : o
      )
    );
    upsertDoc(draft);
    setActiveDocId(newId);
    setActiveView('nfe');
    showToast('ok', `Rascunho NF-e criado com ${qty} ${opp.unidade} da oportunidade ${opp.codigo}.`);
  };

  const handleCreateNew = (kind: AnyFiscalDoc['docKind']) => {
    const template = docs.find((d) => d.docKind === kind);
    if (!template) return;
    const newId = `${kind}-${Date.now()}`;
    const clone: AnyFiscalDoc = {
      ...structuredClone(template),
      id: newId,
      filialId: activeFilialId,
      ambiente: activeAmbiente,
      numero: '0',
      status: 'rascunho',
      version: 1,
      chaveAcesso: undefined,
      protocolo: undefined,
      pendingAttemptKey: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (clone.docKind === 'ciot') {
      clone.ciotCodigo12 = undefined;
      clone.ciotVerificador = undefined;
      clone.avisoTransportador = undefined;
    }
    clone.lastValidation = validateAnyDoc(clone);
    clone.status = clone.lastValidation.valid ? 'pronto' : 'com_pendencias';
    upsertDoc(clone);
    setActiveDocId(newId);
    setActiveView(kind);
    showToast('ok', `Novo rascunho de ${clone.modelo} criado em ${activeFilial.codigo}.`);
  };

  const handleTriggerEvent = (doc: AnyFiscalDoc, tipo: EventoFiscal['tipo'], justificativa: string) => {
    const now = new Date().toISOString();
    const prot = `EVT${String(Date.now()).slice(-8)}`;
    const nextStatus =
      tipo === 'encerramento_mdfe' || tipo === 'encerramento_ciot'
        ? 'encerrado'
        : tipo === 'cancelamento'
          ? 'cancelado'
          : doc.status;
    upsertDoc({ ...doc, status: nextStatus, updatedAt: now });
    setEventos((prev) => [
      {
        id: `evt-${Date.now()}`,
        documentoId: doc.id,
        docKind: doc.docKind,
        tipo,
        protocolo: prot,
        codigo: '135',
        mensagem: `${justificativa} (simulação)`,
        dataHora: now,
        usuario: `Usuário (${perfil})`,
      },
      ...prev,
    ]);
    if (tipo === 'encerramento_mdfe' && doc.viagemId) {
      setViagens((prev) => prev.map((v) => (v.id === doc.viagemId ? { ...v, status: 'encerrada' } : v)));
    }
    showToast('ok', `Evento "${tipo.replace(/_/g, ' ')}" registrado (prot. ${prot}).`);
  };

  const handleLoadSampleFromAcceptance = (sampleDoc: AnyFiscalDoc) => {
    upsertDoc(sampleDoc);
    setActiveFilialId(sampleDoc.filialId);
    setActiveAmbiente(sampleDoc.ambiente);
    setActiveDocId(sampleDoc.id);
    setActiveView(sampleDoc.docKind);
    showToast('ok', `Cenário carregado no editor ${sampleDoc.modelo}.`);
  };

  const pendingInContext = docs.filter(
    (d) =>
      d.filialId === activeFilialId &&
      d.ambiente === activeAmbiente &&
      (d.status === 'com_pendencias' || d.status === 'rejeitado' || d.status === 'aguardando_consulta')
  ).length;

  const mainViagem = viagens[0];
  const cteDoc = getCurrentDocForKind<CTeDraft>('cte');
  const mdfeDoc = getCurrentDocForKind<MDFeDraft>('mdfe');
  const viagemHasF113 = Boolean(
    (docs.find((d) => d.id === mainViagem?.mdfeId) as MDFeDraft | undefined)?.lastValidation?.issues.some(
      (i) => i.ruleCode === 'F113'
    )
  );
  const ciotDoc = getCurrentDocForKind<CIOTContract>('ciot');
  const nfseDoc = getCurrentDocForKind<NFSeDPSDraft>('nfse');
  const nfeDoc = getCurrentDocForKind<NFeDraft>('nfe');

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--surface-page)', color: 'var(--text-primary)' }}>
      <TopBar
        filiais={runtimeRef.current.filiais}
        activeFilial={activeFilial}
        activeAmbiente={activeAmbiente}
        activeModelo={activeModelo}
        perfil={perfil}
        networkMode={networkMode}
        theme={theme}
        onChangeFilial={setActiveFilialId}
        onChangeAmbiente={setActiveAmbiente}
        onChangePerfil={setPerfil}
        onChangeNetworkMode={setNetworkMode}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <div className="flex flex-1 min-w-0">
        <Sidebar
          activeView={activeView}
          activeFilial={activeFilial}
          onSelect={(v) => setActiveView(v)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          pendingCount={pendingInContext}
          viagemHasF113={viagemHasF113}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1380px] w-full mx-auto">
          <div key={activeView} className="gm-animate-in">

          {activeView === 'dashboard' && (
            <DashboardView
              docs={docs}
              oportunidades={oportunidades}
              activeFilialId={activeFilialId}
              activeAmbiente={activeAmbiente}
              onNavigate={setActiveView}
              onInvoiceOpportunity={handleInvoiceOpportunity}
            />
          )}

          {activeView === 'viagem' && mainViagem && (
            <ViagemView
              viagem={mainViagem}
              docs={docs}
              onOpenDoc={handleOpenDoc}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'lista' && (
            <FiscalListView
              docs={docs}
              eventos={eventos}
              activeFilialId={activeFilialId}
              activeAmbiente={activeAmbiente}
              readOnly={readOnly}
              onOpenDoc={handleOpenDoc}
              onCreateNew={handleCreateNew}
              onTriggerEvent={handleTriggerEvent}
            />
          )}

          {activeView === 'cte' && cteDoc && (
            <CTeEditorView
              doc={cteDoc}
              readOnly={readOnly}
              onChange={(next) => upsertDoc(next)}
              onSave={() => handleSaveDoc(cteDoc)}
              onValidate={() => handleValidateDoc(cteDoc)}
              onSubmit={() => handleSubmitDoc(cteDoc)}
              onConsult={() => handleConsultDoc(cteDoc)}
            />
          )}

          {activeView === 'mdfe' && mdfeDoc && (
            <MDFeEditorView
              doc={mdfeDoc}
              readOnly={readOnly}
              onChange={(next) => upsertDoc(next)}
              onSave={() => handleSaveDoc(mdfeDoc)}
              onValidate={() => handleValidateDoc(mdfeDoc)}
              onSubmit={() => handleSubmitDoc(mdfeDoc)}
              onConsult={() => handleConsultDoc(mdfeDoc)}
              onOpenCIOT={() => {
                if (ciotDoc) handleOpenDoc(ciotDoc);
                else setActiveView('ciot');
              }}
            />
          )}

          {activeView === 'ciot' && ciotDoc && (
            <CIOTEditorView
              doc={ciotDoc}
              readOnly={readOnly}
              onChange={(next) => upsertDoc(next)}
              onSave={() => handleSaveDoc(ciotDoc)}
              onValidate={() => handleValidateDoc(ciotDoc)}
              onSubmit={() => handleSubmitDoc(ciotDoc)}
              onConsult={() => handleConsultDoc(ciotDoc)}
              onLinkToMDFe={handleLinkCIOTToMDFe}
            />
          )}

          {activeView === 'nfse' && nfseDoc && (
            <NFSeEditorView
              doc={nfseDoc}
              readOnly={readOnly}
              onChange={(next) => upsertDoc(next)}
              onSave={() => handleSaveDoc(nfseDoc)}
              onValidate={() => handleValidateDoc(nfseDoc)}
              onSubmit={() => handleSubmitDoc(nfseDoc)}
              onConsult={() => handleConsultDoc(nfseDoc)}
            />
          )}

          {activeView === 'nfe' && nfeDoc && (
            <NFeEditorView
              doc={nfeDoc}
              readOnly={readOnly}
              onChange={(next) => upsertDoc(next)}
              onSave={() => handleSaveDoc(nfeDoc)}
              onValidate={() => handleValidateDoc(nfeDoc)}
              onSubmit={() => handleSubmitDoc(nfeDoc)}
              onConsult={() => handleConsultDoc(nfeDoc)}
            />
          )}

          {activeView === 'catalogo' && <CatalogView />}

          {activeView === 'aceite' && (
            <AcceptanceView onLoadSampleDoc={handleLoadSampleFromAcceptance} />
          )}
          </div>
        </main>
      </div>

      {/* Floating glass toast notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] gm-glass gm-animate-in rounded-2xl border px-4 py-3 flex items-start gap-3 no-print"
          style={{
            boxShadow: 'var(--shadow-lg)',
            borderColor:
              toast.kind === 'ok'
                ? 'var(--status-ok-border)'
                : toast.kind === 'warn'
                  ? 'var(--status-warn-border)'
                  : 'var(--status-error-border)',
          }}
        >
          {toast.kind === 'ok' && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />}
          {toast.kind === 'warn' && <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />}
          {toast.kind === 'err' && <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />}
          <div className="text-xs font-semibold leading-relaxed flex-1 min-w-0 wrap-anywhere" style={{ color: 'var(--text-primary)' }}>
            {toast.msg}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Fechar aviso"
            className="p-0.5 rounded-md opacity-60 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
