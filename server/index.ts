import express from 'express';
import cors from 'cors';
import {
  consultAttempt,
  createInitialRuntimeState,
  submitDocumentPipeline,
  validateAnyDoc,
} from '../src/engine/serverRuntime.ts';
import { RULE_PACK_VERSION } from '../src/engine/tables.ts';
import type { AnyFiscalDoc, Ambiente, NetworkSimMode, PerfilAcesso } from '../src/engine/types.ts';

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const runtimeState = createInitialRuntimeState();

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'gerentemax-emissao-fiscal',
    rulePackVersion: RULE_PACK_VERSION,
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/validate', (req, res) => {
  const doc = req.body?.doc as AnyFiscalDoc | undefined;
  if (!doc || !doc.docKind) {
    res.status(400).json({ ok: false, error: 'Documento inválido ou ausente.' });
    return;
  }
  const result = validateAnyDoc(doc);
  res.json({ ok: true, validation: result });
});

app.post('/api/submit', (req, res) => {
  const { doc, activeFilialId, activeAmbiente, perfil, networkMode } = req.body as {
    doc: AnyFiscalDoc;
    activeFilialId: string;
    activeAmbiente: Ambiente;
    perfil: PerfilAcesso;
    networkMode: NetworkSimMode;
  };
  if (!doc || !doc.docKind) {
    res.status(400).json({ ok: false, error: 'Documento inválido ou ausente.' });
    return;
  }
  const outcome = submitDocumentPipeline({
    state: runtimeState,
    doc,
    activeFilialId: activeFilialId ?? doc.filialId,
    activeAmbiente: activeAmbiente ?? doc.ambiente,
    perfil: perfil ?? 'fiscal',
    networkMode: networkMode ?? 'normal',
  });
  res.status(outcome.ok ? 200 : 422).json(outcome);
});

app.post('/api/consult/:attemptKey', (req, res) => {
  const { attemptKey } = req.params;
  const doc = req.body?.doc as AnyFiscalDoc | undefined;
  if (!doc) {
    res.status(400).json({ ok: false, error: 'Documento ausente para consulta.' });
    return;
  }
  const outcome = consultAttempt(runtimeState, doc, attemptKey);
  res.status(outcome.ok ? 200 : 404).json(outcome);
});

const PORT = Number(process.env.PORT ?? 3333);
app.listen(PORT, () => {
  console.log(`GerenteMax Fiscal API running on http://localhost:${PORT}`);
});
