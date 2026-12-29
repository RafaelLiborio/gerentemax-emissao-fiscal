import type { NFeDraft, ValidationIssue, ValidationResult } from '../types.ts';
import { calcItemSubtotal, countDecimalPlaces, formatBRL, fromCents, toCents } from '../money.ts';
import { RULE_PACK_VERSION } from '../tables.ts';
import { isValidCpfOrCnpj, isValidIEByUF, onlyDigits } from './format.ts';

export interface NFeReconciliation {
  itensDivergentes: { nItem: number; xProd: string; declared: number; recalculated: number }[];
  vProdRecalc: number;
  vDescRecalc: number;
  vFreteRecalc: number;
  vSegRecalc: number;
  vOutroRecalc: number;
  vIcmsRecalc: number;
  vIcmsStRecalc: number;
  vIpiRecalc: number;
  vPisRecalc: number;
  vCofinsRecalc: number;
  vIbsRecalc: number;
  vCbsRecalc: number;
  vIsRecalc: number;
  vNfRecalc: number;
  vNfTotRecalc: number;
  vPagTotal: number;
}

export function reconcileNFe(draft: NFeDraft): NFeReconciliation {
  const itensDivergentes: NFeReconciliation['itensDivergentes'] = [];
  let vProdCents = 0;
  let vDescCents = 0;
  let vFreteCents = 0;
  let vSegCents = 0;
  let vOutroCents = 0;
  let vIcmsCents = 0;
  let vIcmsStCents = 0;
  let vIpiCents = 0;
  let vPisCents = 0;
  let vCofinsCents = 0;
  let vIbsCents = 0;
  let vCbsCents = 0;
  let vIsCents = 0;

  for (const item of draft.itens) {
    const sub = calcItemSubtotal(item.qCom, item.vUnCom, item.vDesc);
    const declCents = toCents(item.vProdDeclared);
    if (declCents !== sub.vProdCents) {
      itensDivergentes.push({
        nItem: item.nItem,
        xProd: item.xProd,
        declared: fromCents(declCents),
        recalculated: sub.vProd,
      });
    }
    if (item.indTot === '1') {
      vProdCents += sub.vProdCents;
      vDescCents += sub.vDescCents;
      vFreteCents += toCents(item.vFrete);
      vSegCents += toCents(item.vSeg);
      vOutroCents += toCents(item.vOutro);
    }
    vIcmsCents += toCents(item.vIcmsDeclared);
    vIcmsStCents += toCents(item.vIcmsSt);
    vIpiCents += toCents(item.vIpi);
    vPisCents += toCents(item.vPis);
    vCofinsCents += toCents(item.vCofins);
    vIbsCents += toCents(item.vIbs);
    vCbsCents += toCents(item.vCbs);
    vIsCents += toCents(item.vIs);
  }

  const vNfCents = vProdCents - vDescCents + vFreteCents + vSegCents + vOutroCents + vIcmsStCents + vIpiCents;
  const vNfTotCents = vNfCents + vIbsCents + vCbsCents + vIsCents;
  const vPagCents = draft.pagamentos.reduce((acc, p) => acc + toCents(p.vPag), 0);

  return {
    itensDivergentes,
    vProdRecalc: fromCents(vProdCents),
    vDescRecalc: fromCents(vDescCents),
    vFreteRecalc: fromCents(vFreteCents),
    vSegRecalc: fromCents(vSegCents),
    vOutroRecalc: fromCents(vOutroCents),
    vIcmsRecalc: fromCents(vIcmsCents),
    vIcmsStRecalc: fromCents(vIcmsStCents),
    vIpiRecalc: fromCents(vIpiCents),
    vPisRecalc: fromCents(vPisCents),
    vCofinsRecalc: fromCents(vCofinsCents),
    vIbsRecalc: fromCents(vIbsCents),
    vCbsRecalc: fromCents(vCbsCents),
    vIsRecalc: fromCents(vIsCents),
    vNfRecalc: fromCents(vNfCents),
    vNfTotRecalc: fromCents(vNfTotCents),
    vPagTotal: fromCents(vPagCents),
  };
}

export function validateNFe(draft: NFeDraft): ValidationResult {
  const issues: ValidationIssue[] = [];
  const push = (issue: Omit<ValidationIssue, 'id'>) => {
    issues.push({ ...issue, id: `nfe-${issue.ruleCode}-${issues.length + 1}` });
  };

  // 01 · Operação
  if (!draft.natOp.trim()) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'NFE-NATOP',
      section: '01 · Operação',
      fieldId: 'nfe-natop',
      message: 'Informe a natureza da operação (natOp).',
      originLabel: 'Validação local estrutural',
    });
  }

  // 02 · Pessoas
  if (!isValidCpfOrCnpj(draft.destinatario.documento)) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'NFE-DEST-DOC',
      section: '02 · Pessoas',
      fieldId: 'nfe-dest-doc',
      message: 'CPF/CNPJ do destinatário inválido.',
      originLabel: 'Validação local de formato',
    });
  }
  if (draft.destinatario.indIE === '1' && !isValidIEByUF(draft.destinatario.ie, draft.destinatario.uf)) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'NFE-DEST-IE',
      section: '02 · Pessoas',
      fieldId: 'nfe-dest-ie',
      message: `Destinatário contribuinte sem IE válida para ${draft.destinatario.uf}.`,
      originLabel: 'Validação local de cadastro',
    });
  }

  // 03 · Produtos (Case 11: Hard limit 990 items)
  if (draft.itens.length === 0) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'NFE-ITENS-VAZIO',
      section: '03 · Produtos',
      fieldId: 'nfe-btn-add-item',
      message: 'NF-e exige ao menos 1 item de produto.',
      originLabel: 'Validação local estrutural',
    });
  }
  if (draft.itens.length > 990) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'NFE-LIM-990',
      section: '03 · Produtos',
      fieldId: 'nfe-itens-grid',
      message: `Limite excedido: esta NF-e possui ${draft.itens.length} itens (máximo permitido: 990). O rascunho foi preservado sem fracionamento silencioso.`,
      actionHint: 'Revise o faturamento e remova os itens excedentes ou gere uma segunda nota manualmente.',
      originLabel: 'Validação local MOC 7.0 (1..990 itens)',
    });
  }

  // Inspect individual items (cap detailed messages for huge lists like 991 items)
  let decimalWarnCount = 0;
  let ncmErrCount = 0;
  for (const item of draft.itens) {
    if (!/^\d{8}$/.test(onlyDigits(item.ncm))) {
      ncmErrCount += 1;
      if (ncmErrCount <= 3) {
        push({
          severity: 'bloqueio_local',
          layer: 2,
          ruleCode: 'NFE-NCM',
          section: '03 · Produtos',
          fieldId: `nfe-item-${item.nItem}`,
          message: `Item ${item.nItem} (${item.xProd}): NCM deve ter exatamente 8 dígitos.`,
          originLabel: 'Validação local de formato',
        });
      }
    }
    if (countDecimalPlaces(item.qCom) > 4 || countDecimalPlaces(item.vUnCom) > 10) {
      decimalWarnCount += 1;
      if (decimalWarnCount <= 3) {
        push({
          severity: 'bloqueio_local',
          layer: 2,
          ruleCode: 'NFE-DEC-PREC',
          section: '03 · Produtos',
          fieldId: `nfe-item-${item.nItem}`,
          message: `Item ${item.nItem}: qCom admite até 4 casas decimais e vUnCom até 10.`,
          originLabel: 'Validação local de precisão',
        });
      }
    }
  }

  // Reconcile declared vs recalculated totals
  const rec = reconcileNFe(draft);
  for (const div of rec.itensDivergentes.slice(0, 5)) {
    push({
      severity: 'alerta',
      layer: 4,
      ruleCode: 'NFE-ITEM-DIV',
      section: '03 · Produtos',
      fieldId: `nfe-item-${div.nItem}`,
      message: `Item ${div.nItem} (${div.xProd}): vProd declarado (${formatBRL(div.declared)}) diverge do recalculado (${formatBRL(div.recalculated)}).`,
      originLabel: 'Conferência de precisão',
    });
  }

  if (toCents(draft.vNfDeclared) !== toCents(rec.vNfRecalc)) {
    push({
      severity: 'alerta',
      layer: 4,
      ruleCode: 'NFE-TOT-DIV',
      section: '06 · Financeiro',
      fieldId: 'nfe-reconciliacao',
      message: `Total vNF declarado (${formatBRL(draft.vNfDeclared)}) difere do recalculado (${formatBRL(rec.vNfRecalc)}).`,
      actionHint: 'Clique em "Sincronizar totais recalculados" na revisão.',
      originLabel: 'Conferência de totais fiscais',
    });
  }

  // 06 · Pagamentos (1..100 detPag)
  if (draft.pagamentos.length < 1 || draft.pagamentos.length > 100) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'NFE-PAG-LIM',
      section: '06 · Financeiro',
      fieldId: 'nfe-pagamentos',
      message: 'Grupo pag deve conter de 1 a 100 registros detPag.',
      originLabel: 'Validação local estrutural',
    });
  } else {
    const isSemPag = draft.pagamentos.length === 1 && draft.pagamentos[0].tPag === '90';
    if (!isSemPag && toCents(rec.vPagTotal) - toCents(draft.vTroco) !== toCents(rec.vNfRecalc)) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'NFE-PAG-SOMA',
        section: '06 · Financeiro',
        fieldId: 'nfe-pagamentos',
        message: `Pagamentos (${formatBRL(rec.vPagTotal)}) menos troco (${formatBRL(draft.vTroco)}) diferem do total da NF-e (${formatBRL(rec.vNfRecalc)}).`,
        originLabel: 'Validação local financeira',
      });
    }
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
