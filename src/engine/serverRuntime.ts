import type {
  Ambiente,
  AnyFiscalDoc,
  DiagnosticLog,
  EventoFiscal,
  Filial,
  ModeloCodigo,
  NetworkSimMode,
  PerfilAcesso,
  ValidationResult,
} from './types.ts';
import { FILIAIS, RULE_PACK_VERSION, UF_CODES, findFilial } from './tables.ts';
import { buildAccessKey, onlyDigits } from './validators/format.ts';
import { validateCTe } from './validators/cte.ts';
import { validateMDFe } from './validators/mdfe.ts';
import { validateCIOT } from './validators/ciot.ts';
import { validateNFSeDPS } from './validators/nfse.ts';
import { validateNFe } from './validators/nfe.ts';
import { buildCIOTPayload, maskSensitiveLog } from './payloads.ts';

export function validateAnyDoc(doc: AnyFiscalDoc): ValidationResult {
  switch (doc.docKind) {
    case 'cte':
      return validateCTe(doc);
    case 'mdfe':
      return validateMDFe(doc);
    case 'ciot':
      return validateCIOT(doc);
    case 'nfse':
      return validateNFSeDPS(doc);
    case 'nfe':
      return validateNFe(doc);
  }
}

export interface AttemptRecord {
  attemptKey: string;
  documentoId: string;
  draftVersion: number;
  reservedNumber: string;
  chaveAcesso?: string;
  ciotCodigo12?: string;
  ciotVerificador?: string;
  protocolo?: string;
  status: 'aguardando_consulta' | 'autorizado' | 'rejeitado';
  createdAt: string;
  mensagem: string;
}

export interface SubmitOutcome {
  ok: boolean;
  reusedAttempt: boolean;
  doc: AnyFiscalDoc;
  validation: ValidationResult;
  event?: EventoFiscal;
  log?: DiagnosticLog;
  attempt?: AttemptRecord;
  errorMessage?: string;
}

export interface RuntimeState {
  filiais: Filial[];
  attempts: Record<string, AttemptRecord>;
  inFlightByDocVersion: Record<string, string>;
}

export function createInitialRuntimeState(): RuntimeState {
  return {
    filiais: structuredClone(FILIAIS),
    attempts: {},
    inFlightByDocVersion: {},
  };
}

/**
 * Atomic sequence reservation per (filialId, modelo, serie, ambiente).
 */
export function reserveNextNumber(
  state: RuntimeState,
  filialId: string,
  modelo: ModeloCodigo,
  ambiente: Ambiente
): { serie: string; numero: string } {
  const filial = state.filiais.find((f) => f.id === filialId) ?? findFilial(filialId);
  if (!filial) return { serie: '900', numero: '1' };
  const serieCfg = filial.series.find((s) => s.modelo === modelo && s.ambiente === ambiente);
  if (!serieCfg) return { serie: '900', numero: '1' };
  serieCfg.ultimoNumero += 1;
  return { serie: serieCfg.serie, numero: String(serieCfg.ultimoNumero) };
}

function generateCIOTCode12(seed: string): { codigo12: string; verificador: string } {
  const base = onlyDigits(seed).padStart(8, '0').slice(-8);
  const rand = String(Math.floor(1000 + (Date.now() % 8999)));
  const codigo12 = `${base}${rand}`.slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i += 1) sum += Number(codigo12[i]) * (i + 2);
  const verificador = String(sum % 10);
  return { codigo12, verificador };
}

function makeProtocol(prefix: string): string {
  const ts = String(Date.now()).slice(-10);
  return `${prefix}${ts}`;
}

export function canPerformWrite(perfil: PerfilAcesso): boolean {
  return perfil !== 'auditor';
}

export function submitDocumentPipeline(params: {
  state: RuntimeState;
  doc: AnyFiscalDoc;
  activeFilialId: string;
  activeAmbiente: Ambiente;
  perfil: PerfilAcesso;
  networkMode: NetworkSimMode;
  usuario?: string;
}): SubmitOutcome {
  const { state, doc, activeFilialId, activeAmbiente, perfil, networkMode } = params;
  const usuario = params.usuario ?? `Usuário (${perfil})`;
  const now = new Date().toISOString();

  // Access control
  if (!canPerformWrite(perfil)) {
    return {
      ok: false,
      reusedAttempt: false,
      doc,
      validation: validateAnyDoc(doc),
      errorMessage: 'Perfil Auditor possui acesso somente leitura. Transmissão bloqueada.',
    };
  }

  // Case 14: Prevent cross-branch / cross-environment submission
  if (doc.filialId !== activeFilialId || doc.ambiente !== activeAmbiente) {
    const crossValidation: ValidationResult = {
      valid: false,
      hasAlerts: false,
      rulePackVersion: RULE_PACK_VERSION,
      evaluatedAt: now,
      issues: [
        {
          id: 'cross-ctx',
          severity: 'bloqueio_local',
          layer: 1,
          ruleCode: 'CTX-CRUZADO',
          section: 'Contexto',
          message: 'Acesso cruzado bloqueado: a filial ou ambiente do documento não corresponde ao contexto ativo.',
          originLabel: 'Isolamento de filial e ambiente',
        },
      ],
    };
    return {
      ok: false,
      reusedAttempt: false,
      doc: { ...doc, lastValidation: crossValidation },
      validation: crossValidation,
      errorMessage: crossValidation.issues[0].message,
    };
  }

  // Idempotency key per (documentId, version) so double click generates 1 logical attempt (Case 13)
  const docVersionKey = `${doc.id}::v${doc.version}`;
  const existingAttemptKey = state.inFlightByDocVersion[docVersionKey];
  if (existingAttemptKey && state.attempts[existingAttemptKey]) {
    const existing = state.attempts[existingAttemptKey];
    return {
      ok: existing.status === 'autorizado',
      reusedAttempt: true,
      doc: {
        ...doc,
        numero: existing.reservedNumber,
        pendingAttemptKey: existing.attemptKey,
        status: existing.status === 'aguardando_consulta' ? 'aguardando_consulta' : existing.status,
      },
      validation: doc.lastValidation ?? validateAnyDoc(doc),
      attempt: existing,
      errorMessage:
        existing.status === 'aguardando_consulta'
          ? 'Tentativa já em processamento (Aguardando consulta). Nenhuma nova numeração foi alocada.'
          : undefined,
    };
  }

  // Freeze/read-only guard
  if (doc.status === 'autorizado' || doc.status === 'encerrado' || doc.status === 'cancelado') {
    return {
      ok: false,
      reusedAttempt: false,
      doc,
      validation: doc.lastValidation ?? validateAnyDoc(doc),
      errorMessage: 'Documento já finalizado e congelado. Utilize eventos pós-emissão.',
    };
  }

  // Server re-validation on the same draft version
  const validation = validateAnyDoc(doc);
  if (!validation.valid) {
    const updatedDoc: AnyFiscalDoc = {
      ...doc,
      status: 'com_pendencias',
      lastValidation: validation,
      rulePackVersion: RULE_PACK_VERSION,
      updatedAt: now,
    };
    return {
      ok: false,
      reusedAttempt: false,
      doc: updatedDoc,
      validation,
      event: {
        id: `evt-${Date.now()}`,
        documentoId: doc.id,
        docKind: doc.docKind,
        tipo: 'validacao',
        mensagem: `Transmissão bloqueada localmente com ${validation.issues.filter((i) => i.severity === 'bloqueio_local').length} pendência(s).`,
        dataHora: now,
        usuario,
      },
    };
  }

  // Layer 5: Atomic number reservation (keep existing if already reserved for this doc)
  const reserved = doc.numero && doc.numero !== '0'
    ? { serie: doc.serie, numero: doc.numero }
    : reserveNextNumber(state, doc.filialId, doc.modelo, doc.ambiente);

  const filial = state.filiais.find((f) => f.id === doc.filialId);
  const attemptKey = `ATT-${doc.docKind.toUpperCase()}-${doc.id}-V${doc.version}-${reserved.numero}`;
  const cUF = filial ? UF_CODES[filial.uf] ?? '29' : '29';

  const generatedKey =
    doc.modelo === '55' || doc.modelo === '57' || doc.modelo === '58'
      ? buildAccessKey({
          cUF,
          aamm: '2612',
          cnpjEmit: filial?.cnpj ?? '12345678000199',
          modelo: doc.modelo,
          serie: reserved.serie,
          numero: reserved.numero,
        })
      : undefined;

  const ciotRet = doc.docKind === 'ciot' ? generateCIOTCode12(reserved.numero) : undefined;

  const maskedPayload =
    doc.docKind === 'ciot'
      ? JSON.stringify(maskSensitiveLog(buildCIOTPayload(doc)))
      : JSON.stringify({
          modelo: doc.modelo,
          serie: reserved.serie,
          numero: reserved.numero,
          ambiente: doc.ambiente,
          filialId: doc.filialId,
          valorTotal: doc.valorTotal,
        });

  if (networkMode === 'timeout') {
    const attempt: AttemptRecord = {
      attemptKey,
      documentoId: doc.id,
      draftVersion: doc.version,
      reservedNumber: reserved.numero,
      chaveAcesso: generatedKey,
      ciotCodigo12: ciotRet?.codigo12,
      ciotVerificador: ciotRet?.verificador,
      status: 'aguardando_consulta',
      createdAt: now,
      mensagem: 'Timeout de comunicação. Consulte a tentativa antes de reenviar para evitar nova numeração.',
    };
    state.attempts[attemptKey] = attempt;
    state.inFlightByDocVersion[docVersionKey] = attemptKey;

    const updatedDoc: AnyFiscalDoc = {
      ...doc,
      serie: reserved.serie,
      numero: reserved.numero,
      chaveAcesso: generatedKey,
      status: 'aguardando_consulta',
      pendingAttemptKey: attemptKey,
      lastValidation: validation,
      rulePackVersion: RULE_PACK_VERSION,
      updatedAt: now,
    };

    return {
      ok: false,
      reusedAttempt: false,
      doc: updatedDoc,
      validation,
      attempt,
      event: {
        id: `evt-${Date.now()}`,
        documentoId: doc.id,
        docKind: doc.docKind,
        tipo: 'envio',
        codigo: 'TIMEOUT',
        mensagem: `Aguardando consulta (tentativa ${attemptKey}). Número ${reserved.numero} reservado atomicamente.`,
        dataHora: now,
        usuario,
      },
      log: {
        id: `log-${Date.now()}`,
        timestamp: now,
        operation: 'SUBMIT_TIMEOUT',
        documentoId: doc.id,
        docKind: doc.docKind,
        attemptKey,
        payloadSummary: maskedPayload,
        responseCode: 'TIMEOUT',
        responseMessage: attempt.mensagem,
      },
    };
  }

  if (networkMode === 'sefaz_rejection') {
    // ONLY case allowed to show "SEFAZ rejeitou" (PDF p. 12)
    const officialValidation: ValidationResult = {
      ...validation,
      valid: false,
      issues: [
        ...validation.issues,
        {
          id: `rej-${Date.now()}`,
          severity: 'rejeicao_oficial',
          layer: 5,
          ruleCode: 'AUT-SIM',
          sefazCode: '999',
          section: 'Revisão',
          message: 'SEFAZ rejeitou (simulação): erro não catalogado no ambiente autorizador. Corrija e reenvie.',
          originLabel: 'SEFAZ rejeitou',
        },
      ],
    };
    const updatedDoc: AnyFiscalDoc = {
      ...doc,
      serie: reserved.serie,
      numero: reserved.numero,
      status: 'rejeitado',
      lastValidation: officialValidation,
      rulePackVersion: RULE_PACK_VERSION,
      updatedAt: now,
    };
    return {
      ok: false,
      reusedAttempt: false,
      doc: updatedDoc,
      validation: officialValidation,
      event: {
        id: `evt-${Date.now()}`,
        documentoId: doc.id,
        docKind: doc.docKind,
        tipo: 'rejeicao',
        codigo: '999',
        mensagem: 'SEFAZ rejeitou (simulação de retorno oficial).',
        dataHora: now,
        usuario,
      },
      log: {
        id: `log-${Date.now()}`,
        timestamp: now,
        operation: 'SUBMIT_REJECTED',
        documentoId: doc.id,
        docKind: doc.docKind,
        attemptKey,
        payloadSummary: maskedPayload,
        responseCode: '999',
        responseMessage: 'SEFAZ rejeitou (simulação).',
      },
    };
  }

  // Normal Authorization
  const protocolo = makeProtocol(doc.docKind === 'ciot' ? 'ANTT' : '12926');
  const attempt: AttemptRecord = {
    attemptKey,
    documentoId: doc.id,
    draftVersion: doc.version,
    reservedNumber: reserved.numero,
    chaveAcesso: generatedKey,
    ciotCodigo12: ciotRet?.codigo12,
    ciotVerificador: ciotRet?.verificador,
    protocolo,
    status: 'autorizado',
    createdAt: now,
    mensagem:
      doc.docKind === 'ciot'
        ? `CIOT registrado com sucesso: ${ciotRet?.codigo12}-${ciotRet?.verificador}.`
        : `Autorizado o uso do documento (simulação). Protocolo ${protocolo}.`,
  };
  state.attempts[attemptKey] = attempt;
  state.inFlightByDocVersion[docVersionKey] = attemptKey;

  const frozenSnapshot = JSON.stringify({
    capturedAt: now,
    rulePackVersion: RULE_PACK_VERSION,
    clienteNome: doc.clienteNome,
    valorTotal: doc.valorTotal,
    serie: reserved.serie,
    numero: reserved.numero,
  });

  const authorizedBase = {
    ...doc,
    serie: reserved.serie,
    numero: reserved.numero,
    chaveAcesso: generatedKey,
    protocolo,
    status: 'autorizado' as const,
    frozenSnapshot,
    pendingAttemptKey: undefined,
    lastValidation: validation,
    rulePackVersion: RULE_PACK_VERSION,
    updatedAt: now,
  };

  const updatedDoc: AnyFiscalDoc =
    doc.docKind === 'ciot' && ciotRet
      ? {
          ...doc,
          serie: reserved.serie,
          numero: reserved.numero,
          chaveAcesso: generatedKey,
          protocolo,
          status: 'autorizado',
          frozenSnapshot,
          pendingAttemptKey: undefined,
          lastValidation: validation,
          rulePackVersion: RULE_PACK_VERSION,
          updatedAt: now,
          ciotCodigo12: ciotRet.codigo12,
          ciotVerificador: ciotRet.verificador,
          avisoTransportador: `AVISO AO TRANSPORTADOR — CIOT ${ciotRet.codigo12}/${ciotRet.verificador} · Protocolo ${protocolo} · Registro simulado em ${now.slice(0, 10)}. Prazo de encerramento: ${doc.tipoViagem === '3' ? '30 dias após término' : 'até 5 dias após término'}.`,
        }
      : (authorizedBase as AnyFiscalDoc);

  return {
    ok: true,
    reusedAttempt: false,
    doc: updatedDoc,
    validation,
    attempt,
    event: {
      id: `evt-${Date.now()}`,
      documentoId: doc.id,
      docKind: doc.docKind,
      tipo: 'autorizacao',
      protocolo,
      codigo: doc.docKind === 'ciot' ? '200' : '100',
      mensagem: attempt.mensagem,
      dataHora: now,
      usuario,
    },
    log: {
      id: `log-${Date.now()}`,
      timestamp: now,
      operation: 'SUBMIT_AUTHORIZED',
      documentoId: doc.id,
      docKind: doc.docKind,
      attemptKey,
      payloadSummary: maskedPayload,
      responseCode: doc.docKind === 'ciot' ? '200' : '100',
      responseMessage: attempt.mensagem,
    },
  };
}

/**
 * Recovers an in-flight timed-out attempt without reserving a new document number (Case 13).
 */
export function consultAttempt(
  state: RuntimeState,
  doc: AnyFiscalDoc,
  attemptKey: string,
  usuario = 'Operador Fiscal'
): SubmitOutcome {
  const attempt = state.attempts[attemptKey];
  const now = new Date().toISOString();
  if (!attempt) {
    return {
      ok: false,
      reusedAttempt: false,
      doc,
      validation: doc.lastValidation ?? validateAnyDoc(doc),
      errorMessage: `Tentativa ${attemptKey} não localizada no servidor.`,
    };
  }

  const protocolo = attempt.protocolo ?? makeProtocol(doc.docKind === 'ciot' ? 'ANTT' : '12926');
  attempt.status = 'autorizado';
  attempt.protocolo = protocolo;
  attempt.mensagem = `Resultado recuperado sem nova numeração (nº ${attempt.reservedNumber}). Protocolo ${protocolo}.`;

  const updatedBase = {
    ...doc,
    numero: attempt.reservedNumber,
    chaveAcesso: attempt.chaveAcesso ?? doc.chaveAcesso,
    protocolo,
    status: 'autorizado' as const,
    pendingAttemptKey: undefined,
    updatedAt: now,
    frozenSnapshot: JSON.stringify({
      capturedAt: now,
      rulePackVersion: RULE_PACK_VERSION,
      serie: doc.serie,
      numero: attempt.reservedNumber,
      recoveredFrom: attemptKey,
    }),
  };

  const updatedDoc: AnyFiscalDoc =
    doc.docKind === 'ciot' && attempt.ciotCodigo12
      ? {
          ...doc,
          numero: attempt.reservedNumber,
          chaveAcesso: attempt.chaveAcesso ?? doc.chaveAcesso,
          protocolo,
          status: 'autorizado',
          pendingAttemptKey: undefined,
          updatedAt: now,
          frozenSnapshot: JSON.stringify({
            capturedAt: now,
            rulePackVersion: RULE_PACK_VERSION,
            serie: doc.serie,
            numero: attempt.reservedNumber,
            recoveredFrom: attemptKey,
          }),
          ciotCodigo12: attempt.ciotCodigo12,
          ciotVerificador: attempt.ciotVerificador,
          avisoTransportador: `AVISO AO TRANSPORTADOR — CIOT ${attempt.ciotCodigo12}/${attempt.ciotVerificador} · Recuperado · Protocolo ${protocolo}.`,
        }
      : (updatedBase as AnyFiscalDoc);

  return {
    ok: true,
    reusedAttempt: true,
    doc: updatedDoc,
    validation: doc.lastValidation ?? validateAnyDoc(doc),
    attempt,
    event: {
      id: `evt-${Date.now()}`,
      documentoId: doc.id,
      docKind: doc.docKind,
      tipo: 'consulta_recuperacao',
      protocolo,
      codigo: '100',
      mensagem: attempt.mensagem,
      dataHora: now,
      usuario,
    },
    log: {
      id: `log-${Date.now()}`,
      timestamp: now,
      operation: 'CONSULT_RECOVERED',
      documentoId: doc.id,
      docKind: doc.docKind,
      attemptKey,
      payloadSummary: JSON.stringify({ attemptKey, numeroPreservado: attempt.reservedNumber }),
      responseCode: '100',
      responseMessage: attempt.mensagem,
    },
  };
}
