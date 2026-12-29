import type { CTeDraft, ValidationIssue, ValidationResult } from '../types.ts';
import { formatBRL, toCents } from '../money.ts';
import { RULE_PACK_VERSION } from '../tables.ts';
import { isValidCpfOrCnpj, isValidIEByUF, onlyDigits, parseAccessKey } from './format.ts';

export function validateCTe(draft: CTeDraft): ValidationResult {
  const issues: ValidationIssue[] = [];
  const push = (issue: Omit<ValidationIssue, 'id'>) => {
    issues.push({ ...issue, id: `cte-${issue.ruleCode}-${issues.length + 1}` });
  };

  // Layer 1 · Cadastro / Emitente
  if (!isValidCpfOrCnpj(draft.emitente.documento)) {
    push({
      severity: 'bloqueio_local',
      layer: 1,
      ruleCode: 'CAD-EMIT',
      section: '03 · Pessoas',
      fieldId: 'cte-emit-doc',
      message: 'CNPJ/CPF do emitente inválido.',
      actionHint: 'Revise o cadastro da filial emitente antes de transmitir.',
      originLabel: 'Validação local de cadastro',
    });
  }

  // Layer 2 & 4 · 01 Operação
  if (!/^\d{4}$/.test(onlyDigits(draft.cfop))) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'FMT-CFOP',
      section: '01 · Operação',
      fieldId: 'cte-cfop',
      message: 'CFOP deve conter exatamente 4 dígitos.',
      originLabel: 'Validação local de formato',
    });
  }
  if (!draft.natOp.trim()) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'OP-NATOP',
      section: '01 · Operação',
      fieldId: 'cte-natop',
      message: 'Informe a natureza da operação (natOp).',
      originLabel: 'Validação local de negócio',
    });
  }
  if ((draft.tpCTe === '1' || draft.tpCTe === '3') && !parseAccessKey(draft.chCTeRef ?? '').validFormat) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'REF-CTE',
      section: '04 · Documentos',
      fieldId: 'cte-chref',
      message: 'CT-e de complemento ou substituição exige a chave do CT-e referenciado (44 posições).',
      originLabel: 'Validação local estrutural',
    });
  }

  // 02 · Percurso
  if (draft.cMunIni && draft.cMunFim && draft.cMunIni === draft.cMunFim) {
    push({
      severity: 'alerta',
      layer: 4,
      ruleCode: 'PERC-MUN-IGUAL',
      section: '02 · Percurso',
      fieldId: 'cte-cmunfim',
      message: `Município de início e fim iguais (${draft.xMunIni}/${draft.ufIni}). Avalie se a prestação pertence ao campo do ISS (NFS-e) em vez do ICMS (CT-e).`,
      actionHint: 'Confirme o enquadramento fiscal antes de emitir.',
      originLabel: 'Alerta de enquadramento municipal',
    });
  }
  if (draft.retira === '0' && !draft.xDetRetira?.trim()) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'PERC-RETIRA',
      section: '02 · Percurso',
      fieldId: 'cte-xdetretira',
      message: 'Quando retira = 0 (sim), descreva o local/detalhe de retirada em xDetRetira.',
      originLabel: 'Validação local estrutural',
    });
  }
  if (
    draft.cMunIni &&
    draft.remetente.cMun &&
    draft.cMunIni !== draft.remetente.cMun &&
    !draft.origemDivergenteConfirmada
  ) {
    push({
      severity: 'alerta',
      layer: 4,
      ruleCode: 'PERC-DIV-REM',
      section: '02 · Percurso',
      fieldId: 'cte-origem-confirm',
      message: `A origem da prestação (${draft.xMunIni}/${draft.ufIni}) diverge do endereço cadastrado do remetente (${draft.remetente.xMun}/${draft.remetente.uf}). O cadastro do cliente não foi sobrescrito.`,
      actionHint: 'Confirme explicitamente que a coleta ocorre em local distinto.',
      originLabel: 'Conferência de divergência',
    });
  }
  if (draft.ufAlteradaCalculoInvalido) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'ICMS-RECALC-UF',
      section: '06 · Valores',
      fieldId: 'cte-btn-recalc-icms',
      message: 'A UF de início ou fim foi alterada após o cálculo do imposto. Os tributos dependentes foram invalidados.',
      actionHint: 'Recalcule o ICMS/partilha para a nova rota antes de prosseguir.',
      originLabel: 'Invalidação automática por alteração de UF',
    });
  }

  // 03 · Pessoas e Tomador (G022 / 481)
  const tomador =
    draft.tomaTipo === '0'
      ? draft.remetente
      : draft.tomaTipo === '1'
        ? draft.expedidor
        : draft.tomaTipo === '2'
          ? draft.recebedor
          : draft.tomaTipo === '3'
            ? draft.destinatario
            : draft.toma4;

  const tomadorLabel =
    draft.tomaTipo === '0'
      ? 'Remetente (toma3 = 0)'
      : draft.tomaTipo === '1'
        ? 'Expedidor (toma3 = 1)'
        : draft.tomaTipo === '2'
          ? 'Recebedor (toma3 = 2)'
          : draft.tomaTipo === '3'
            ? 'Destinatário (toma3 = 3)'
            : 'Outros (toma4 = 4)';

  if (!tomador) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'TOMA-AUSENTE',
      section: '03 · Pessoas',
      fieldId: draft.tomaTipo === '4' ? 'cte-toma4-doc' : 'cte-toma-tipo',
      message: `O participante selecionado como tomador (${tomadorLabel}) não está preenchido.`,
      originLabel: 'Validação local estrutural',
    });
  } else {
    if (!isValidCpfOrCnpj(tomador.documento)) {
      push({
        severity: 'bloqueio_local',
        layer: 2,
        ruleCode: 'FMT-TOMA-DOC',
        section: '03 · Pessoas',
        fieldId: draft.tomaTipo === '4' ? 'cte-toma4-doc' : `cte-part-${draft.tomaTipo}-doc`,
        message: `Documento CPF/CNPJ inválido para o tomador ${tomadorLabel}.`,
        originLabel: 'Validação local de formato',
      });
    }
    // G022 / 481: Never auto-fill ISENTO
    if (tomador.indIE === '1') {
      const ieTrimmed = (tomador.ie ?? '').trim().toUpperCase();
      if (!ieTrimmed) {
        push({
          severity: 'bloqueio_local',
          layer: 4,
          ruleCode: 'G022',
          sefazCode: '481',
          section: '03 · Pessoas',
          fieldId: draft.tomaTipo === '4' ? 'cte-toma4-ie' : `cte-part-${draft.tomaTipo}-ie`,
          message: `Validação local baseada na G022 (código 481): tomador ${tomadorLabel} é contribuinte de ICMS e está sem Inscrição Estadual. O sistema não preenche ISENTO automaticamente.`,
          actionHint: 'Informe a IE válida do tomador ou revise o indicador de IE (indIEToma).',
          originLabel: 'Validação local baseada na G022',
        });
      } else if (!isValidIEByUF(ieTrimmed, tomador.uf)) {
        push({
          severity: 'bloqueio_local',
          layer: 2,
          ruleCode: 'G022',
          sefazCode: '481',
          section: '03 · Pessoas',
          fieldId: draft.tomaTipo === '4' ? 'cte-toma4-ie' : `cte-part-${draft.tomaTipo}-ie`,
          message: `Validação local baseada na G022 (código 481): IE "${tomador.ie}" não confere com o perfil da UF ${tomador.uf} para ${tomadorLabel}.`,
          originLabel: 'Validação local baseada na G022',
        });
      }
    }
  }

  // 04 · Documentos (G039 / 527)
  if (draft.tpCTe === '0' && draft.docs.length === 0) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'DOC-VAZIO',
      section: '04 · Documentos',
      fieldId: 'cte-doc-chave-input',
      message: 'CT-e normal exige ao menos um documento de carga vinculado (NF-e / infDoc).',
      originLabel: 'Validação local estrutural',
    });
  }

  const keyOccurrences = new Map<string, number[]>();
  draft.docs.forEach((doc, idx) => {
    const cleanKey = doc.chave.trim().toUpperCase();
    const parsed = parseAccessKey(cleanKey);
    if (!parsed.validFormat) {
      push({
        severity: 'bloqueio_local',
        layer: 2,
        ruleCode: 'FMT-CHAVE-NFE',
        section: '04 · Documentos',
        fieldId: `cte-doc-${idx}`,
        message: `Linha ${idx + 1}: chave de acesso inválida (deve conter 44 posições).`,
        originLabel: 'Validação local de formato',
      });
    } else if (!parsed.validDV) {
      push({
        severity: 'bloqueio_local',
        layer: 2,
        ruleCode: 'DV-CHAVE-NFE',
        section: '04 · Documentos',
        fieldId: `cte-doc-${idx}`,
        message: `Linha ${idx + 1}: dígito verificador da chave inválido (recebido ${parsed.cDV}, esperado ${parsed.expectedDV}).`,
        originLabel: 'Validação local de formato',
      });
    } else if (doc.tipo === 'nfe' && parsed.modelo !== '55') {
      push({
        severity: 'bloqueio_local',
        layer: 2,
        ruleCode: 'MOD-DOC-REF',
        section: '04 · Documentos',
        fieldId: `cte-doc-${idx}`,
        message: `Linha ${idx + 1}: modelo ${parsed.modelo} não corresponde a NF-e (55).`,
        originLabel: 'Validação local de formato',
      });
    }
    if (doc.ambiente && doc.ambiente !== draft.ambiente) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'AMB-MISTO',
        section: '04 · Documentos',
        fieldId: `cte-doc-${idx}`,
        message: `Linha ${idx + 1}: não é permitido misturar documento de ${doc.ambiente === 'producao' ? 'Produção' : 'Simulação'} em CT-e de ${draft.ambiente === 'producao' ? 'Produção' : 'Simulação'}.`,
        originLabel: 'Isolamento de ambiente',
      });
    }

    if (cleanKey) {
      const list = keyOccurrences.get(cleanKey) ?? [];
      list.push(idx);
      keyOccurrences.set(cleanKey, list);
    }
  });

  if (draft.tpCTe === '0') {
    for (const [chave, indices] of keyOccurrences.entries()) {
      if (indices.length > 1) {
        const linhas = indices.map((i) => i + 1).join(' e ');
        push({
          severity: 'bloqueio_local',
          layer: 4,
          ruleCode: 'G039',
          sefazCode: '527',
          section: '04 · Documentos',
          fieldId: `cte-doc-${indices[1]}`,
          message: `Validação local baseada na G039 (código 527): chave repetida nas linhas ${linhas} (${chave.slice(0, 12)}...${chave.slice(-6)}).`,
          actionHint: 'Remova a linha duplicada antes de validar novamente.',
          originLabel: 'Validação local baseada na G039',
        });
      }
    }
  }

  // 05 · Carga
  if (!draft.proPred.trim()) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'CARGA-PROPRED',
      section: '05 · Carga',
      fieldId: 'cte-propred',
      message: 'Informe o produto predominante (proPred).',
      originLabel: 'Validação local estrutural',
    });
  }
  if (draft.medicoes.length === 0 || draft.medicoes.some((m) => m.qCarga <= 0)) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'CARGA-INFQ',
      section: '05 · Carga',
      fieldId: 'cte-medicoes',
      message: 'Informe ao menos uma medição válida (infQ) com quantidade positiva.',
      originLabel: 'Validação local estrutural',
    });
  }
  if (!/^\d{8}$/.test(onlyDigits(draft.rntrc))) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'RODO-RNTRC',
      section: '05 · Carga',
      fieldId: 'cte-rntrc',
      message: 'RNTRC do modal rodoviário deve conter 8 dígitos numéricos.',
      originLabel: 'Validação local do modal rodoviário',
    });
  }

  // 06 · Valores (G048 / 531)
  if (draft.vTPrest <= 0) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'VAL-VTPREST',
      section: '06 · Valores',
      fieldId: 'cte-vtprest',
      message: 'Valor total da prestação (vTPrest) deve ser maior que zero.',
      originLabel: 'Validação local de valores',
    });
  }
  const vTPrestCents = toCents(draft.vTPrest);
  const vRecCents = toCents(draft.vRec);
  if (vRecCents > vTPrestCents) {
    const excesso = (vRecCents - vTPrestCents) / 100;
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'G048',
      sefazCode: '531',
      section: '06 · Valores',
      fieldId: 'cte-vrec',
      message: `Validação local baseada na G048 (código 531): valor a receber (${formatBRL(draft.vRec)}) supera o total da prestação (${formatBRL(draft.vTPrest)}). Excesso de ${formatBRL(excesso)}. O valor não foi reduzido automaticamente.`,
      actionHint: 'Ajuste vRec manualmente para ficar menor ou igual a vTPrest.',
      originLabel: 'Validação local baseada na G048',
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
