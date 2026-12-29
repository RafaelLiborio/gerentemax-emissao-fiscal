import type { MDFeDraft, ValidationIssue, ValidationResult } from '../types.ts';
import { RULE_PACK_VERSION } from '../tables.ts';
import { isValidCPF, isValidCpfOrCnpj, onlyDigits, parseAccessKey } from './format.ts';

export function countDirectMDFeDFes(draft: MDFeDraft): number {
  return draft.descargas.reduce((acc, g) => acc + g.chCTe.length + g.chNFe.length, 0);
}

/**
 * Triggers F113 / F55a / F55b per MDF-e NT 2025.001 / SEFAZ-BA:
 * modal = '1' AND (tpEmit in {'1','3'} OR (tpEmit === '2' && tpTransp present))
 */
export function requiresCIOTProfile(draft: MDFeDraft): boolean {
  if (draft.modal !== '1') return false;
  if (draft.tpEmit === '1' || draft.tpEmit === '3') return true;
  if (draft.tpEmit === '2' && Boolean(draft.tpTransp)) return true;
  return false;
}

export function validateMDFe(draft: MDFeDraft): ValidationResult {
  const issues: ValidationIssue[] = [];
  const push = (issue: Omit<ValidationIssue, 'id'>) => {
    issues.push({ ...issue, id: `mdfe-${issue.ruleCode}-${issues.length + 1}` });
  };

  // 01 · Identificação & 02 · Percurso
  if (draft.munCarrega.length < 1 || draft.munCarrega.length > 50) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'MDFE-MUNCARREGA',
      section: '02 · Percurso',
      fieldId: 'mdfe-mun-carrega',
      message: 'Informe de 1 a 50 municípios de carregamento.',
      originLabel: 'Validação local estrutural',
    });
  } else {
    const seenLoad = new Set<string>();
    for (const mc of draft.munCarrega) {
      if (seenLoad.has(mc.cMun)) {
        push({
          severity: 'bloqueio_local',
          layer: 3,
          ruleCode: 'MDFE-MUNCARREGA-DUP',
          section: '02 · Percurso',
          fieldId: 'mdfe-mun-carrega',
          message: `Município de carregamento repetido: ${mc.xMun} (${mc.cMun}).`,
          originLabel: 'Validação local estrutural',
        });
      }
      seenLoad.add(mc.cMun);
    }
  }

  if (draft.ufPercurso.length > 25) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'MDFE-UFPERC-LIM',
      section: '02 · Percurso',
      fieldId: 'mdfe-uf-percurso',
      message: 'Máximo de 25 UFs intermediárias no percurso.',
      originLabel: 'Validação local estrutural',
    });
  }

  if (draft.descargas.length < 1 || draft.descargas.length > 1000) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'MDFE-DESCARGA-LIM',
      section: '02 · Percurso',
      fieldId: 'mdfe-descargas',
      message: 'Agrupe de 1 a 1.000 municípios de descarga.',
      originLabel: 'Validação local estrutural',
    });
  }

  // Coerência UF final
  if (draft.descargas.length > 0 && draft.descargas.some((d) => d.ufDescarga !== draft.ufFim)) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'MDFE-UFFIM-DIV',
      section: '02 · Percurso',
      fieldId: 'mdfe-uffim',
      message: `Todos os municípios de descarga devem pertencer à UF final do manifesto (${draft.ufFim}).`,
      actionHint: 'Separe descargas em outra UF em um manifesto próprio.',
      originLabel: 'Validação local de percurso',
    });
  }

  // 03 · Veículos
  if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/i.test(draft.veicTracao.placa.replace(/[^A-Z0-9]/gi, ''))) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'MDFE-PLACA',
      section: '03 · Veículos',
      fieldId: 'mdfe-placa',
      message: 'Placa do veículo de tração inválida (use padrão AAA0000 ou Mercosul AAA0A00).',
      originLabel: 'Validação local de formato',
    });
  }
  if (draft.condutores.length < 1 || draft.condutores.length > 10) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'MDFE-COND-QTD',
      section: '03 · Veículos',
      fieldId: 'mdfe-condutores',
      message: 'Informe de 1 a 10 condutores no veículo de tração.',
      originLabel: 'Validação local estrutural',
    });
  }
  draft.condutores.forEach((c, idx) => {
    if (!c.xNome.trim() || !isValidCPF(c.cpf)) {
      push({
        severity: 'bloqueio_local',
        layer: 2,
        ruleCode: 'MDFE-COND-CPF',
        section: '03 · Veículos',
        fieldId: `mdfe-cond-${idx}`,
        message: `Condutor ${idx + 1}: nome obrigatório e CPF com dígitos verificadores válidos.`,
        originLabel: 'Validação local de formato',
      });
    }
  });
  if (draft.reboques.length > 3) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'MDFE-REBOQUE-LIM',
      section: '03 · Veículos',
      fieldId: 'mdfe-reboques',
      message: 'Permitido no máximo 3 reboques por manifesto.',
      originLabel: 'Validação local estrutural',
    });
  }

  // 04 · Documentos (duplicidade: interestadual no manifesto todo; interna por município)
  const isInterstate = draft.ufIni !== draft.ufFim;
  const globalKeys = new Map<string, string>();
  let totalDFe = 0;

  for (const grupo of draft.descargas) {
    const localKeys = new Set<string>();
    const allInGroup = [
      ...grupo.chCTe.map((k) => ({ kind: 'CT-e', expectedMod: '57', key: k.trim().toUpperCase() })),
      ...grupo.chNFe.map((k) => ({ kind: 'NF-e', expectedMod: '55', key: k.trim().toUpperCase() })),
    ];
    totalDFe += allInGroup.length;

    for (const item of allInGroup) {
      const parsed = parseAccessKey(item.key);
      if (!parsed.validFormat || !parsed.validDV) {
        push({
          severity: 'bloqueio_local',
          layer: 2,
          ruleCode: 'MDFE-CHAVE-INV',
          section: '04 · Documentos',
          fieldId: `mdfe-descarga-${grupo.id}`,
          message: `Chave de ${item.kind} inválida em ${grupo.xMunDescarga}: ${item.key || '(vazia)'}.`,
          originLabel: 'Validação local de formato',
        });
      } else if (parsed.modelo !== item.expectedMod) {
        push({
          severity: 'bloqueio_local',
          layer: 2,
          ruleCode: 'MDFE-CHAVE-MOD',
          section: '04 · Documentos',
          fieldId: `mdfe-descarga-${grupo.id}`,
          message: `Chave informada como ${item.kind} possui modelo ${parsed.modelo} em ${grupo.xMunDescarga}.`,
          originLabel: 'Validação local de formato',
        });
      }

      if (isInterstate) {
        const prevMun = globalKeys.get(item.key);
        if (prevMun) {
          push({
            severity: 'bloqueio_local',
            layer: 4,
            ruleCode: 'MDFE-DUP-INTER',
            section: '04 · Documentos',
            fieldId: `mdfe-descarga-${grupo.id}`,
            message: `Operação interestadual: chave ${item.key.slice(0, 12)}... duplicada entre ${prevMun} e ${grupo.xMunDescarga}.`,
            originLabel: 'Validação local de duplicidade',
          });
        } else {
          globalKeys.set(item.key, grupo.xMunDescarga);
        }
      } else {
        if (localKeys.has(item.key)) {
          push({
            severity: 'bloqueio_local',
            layer: 4,
            ruleCode: 'MDFE-DUP-INTRA',
            section: '04 · Documentos',
            fieldId: `mdfe-descarga-${grupo.id}`,
            message: `Operação interna: chave ${item.key.slice(0, 12)}... repetida dentro de ${grupo.xMunDescarga}.`,
            originLabel: 'Validação local de duplicidade',
          });
        }
        localKeys.add(item.key);
      }
    }
  }

  if (totalDFe === 0) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'MDFE-DOC-VAZIO',
      section: '04 · Documentos',
      fieldId: 'mdfe-descargas',
      message: 'Vincule ao menos um DF-e (CT-e ou NF-e) a um município de descarga.',
      originLabel: 'Validação local estrutural',
    });
  }

  // 05 · Gatilhos F113 (684), F55a (301) e F55b (302)
  const needsCiot = requiresCIOTProfile(draft);
  if (needsCiot) {
    const ciotDigits = onlyDigits(draft.ciotCodigo);
    const hasValidCiot = ciotDigits.length === 12 && isValidCpfOrCnpj(draft.ciotResponsavelDoc);
    if (!hasValidCiot) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'F113',
        sefazCode: '684',
        section: '05 · Contratos',
        fieldId: 'mdfe-ciot-codigo',
        message: 'Validação local baseada na F113 (código 684): falta vincular o CIOT (12 dígitos + CPF/CNPJ do responsável).',
        actionHint: 'Abra Contratos → CIOT e selecione ou emita o registro confirmado da viagem.',
        targetRoute: 'ciot',
        originLabel: 'Validação local baseada na F113',
      });
    }

    if (totalDFe === 1) {
      const ncmDigits = onlyDigits(draft.prodPredNcm);
      if (ncmDigits.length !== 8) {
        push({
          severity: 'bloqueio_local',
          layer: 4,
          ruleCode: 'F55a',
          sefazCode: '301',
          section: '06 · Mercadoria',
          fieldId: 'mdfe-prodpred-ncm',
          message: 'Validação local baseada na F55a (código 301): com apenas 1 DF-e vinculado neste perfil, informe o NCM (8 dígitos) do produto predominante.',
          actionHint: 'Preencha o NCM em Mercadoria → Produto predominante (não use dados fictícios).',
          originLabel: 'Validação local baseada na F55a',
        });
      }

      const infPagOk =
        draft.infPagPresente &&
        Boolean(draft.infPag.xNome.trim()) &&
        isValidCpfOrCnpj(draft.infPag.doc) &&
        draft.infPag.vContrato > 0 &&
        (draft.infPag.indPag === '0' || draft.infPag.parcelas.length > 0);
      if (!infPagOk) {
        push({
          severity: 'bloqueio_local',
          layer: 4,
          ruleCode: 'F55b',
          sefazCode: '302',
          section: '05 · Contratos',
          fieldId: 'mdfe-infpag-toggle',
          message: 'Validação local baseada na F55b (código 302): com apenas 1 DF-e vinculado neste perfil, informe o grupo de pagamento do frete (infPag).',
          actionHint: 'Ative e preencha responsável, valor do contrato e forma de pagamento (e parcelas se a prazo).',
          originLabel: 'Validação local baseada na F55b',
        });
      }
    }
  }

  // 06 · Mercadoria
  if (!draft.prodPredNome.trim()) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'MDFE-PRODPRED',
      section: '06 · Mercadoria',
      fieldId: 'mdfe-prodpred-nome',
      message: 'Informe a descrição do produto predominante.',
      originLabel: 'Validação local estrutural',
    });
  }
  if (draft.qCarga <= 0 || draft.vCarga < 0) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'MDFE-CARGA-TOT',
      section: '06 · Mercadoria',
      fieldId: 'mdfe-qcarga',
      message: 'Peso bruto da carga (qCarga) deve ser positivo.',
      originLabel: 'Validação local de totais',
    });
  }

  const hasBlock = issues.some((i) => i.severity === 'bloqueio_local' || i.severity === 'rejeicao_oficial');
  const hasAlerts = issues.some((i) => i.severity === 'alerta');
  return {
    valid: !hasBlock,
    hasAlerts,
    rulePackVersion: RULE_PACK_VERSION,
    evaluatedAt: new Date().toISOString(),
    issues,
  };
}
