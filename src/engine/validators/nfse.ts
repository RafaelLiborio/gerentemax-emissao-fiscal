import type { NFSeDPSDraft, ValidationIssue, ValidationResult } from '../types.ts';
import { RULE_PACK_VERSION, findMunicipio } from '../tables.ts';
import { isValidCpfOrCnpj, onlyDigits } from './format.ts';

export function calcNFSeTotals(draft: NFSeDPSDraft): {
  bruto: number;
  baseIss: number;
  valorIss: number;
  retencoes: number;
  liquido: number;
} {
  const bruto = Math.max(0, draft.vServ);
  const baseIss = Math.max(0, bruto - draft.vDescIncond + draft.ajusteBase);
  const valorIss = Math.round(((baseIss * Math.max(0, draft.aliqISS)) / 100) * 100) / 100;
  const issRetido = draft.retISS ? valorIss : 0;
  const retencoes =
    Math.round((issRetido + draft.vPIS + draft.vCOFINS + draft.vCP + draft.vIRRF + draft.vCSLL) * 100) / 100;
  const liquido = Math.max(0, Math.round((bruto - draft.vDescIncond - retencoes) * 100) / 100);
  return { bruto, baseIss, valorIss, retencoes, liquido };
}

export function validateNFSeDPS(draft: NFSeDPSDraft): ValidationResult {
  const issues: ValidationIssue[] = [];
  const push = (issue: Omit<ValidationIssue, 'id'>) => {
    issues.push({ ...issue, id: `dps-${issue.ruleCode}-${issues.length + 1}` });
  };

  // 01 · Emissão & Perfil Municipal (regra de segurança funcional p. 10)
  const munInfo = findMunicipio(draft.cLocEmi);
  if (!munInfo || !munInfo.nfseConfigurado) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'NFSE-MUN-NCONF',
      section: '01 · Emissão',
      fieldId: 'nfse-clocemi',
      message: `Perfil municipal de ${draft.xLocEmi || draft.cLocEmi} não está configurado. O rascunho pode ser salvo, mas o envio está bloqueado (não deduzimos alíquota pelo CEP).`,
      actionHint: 'Configure o perfil e a versão municipal antes de transmitir.',
      originLabel: 'Regra de segurança funcional municipal',
    });
  } else {
    if (munInfo.nfseVersao && munInfo.nfseVersao !== draft.versaoLeiaute) {
      push({
        severity: 'alerta',
        layer: 4,
        ruleCode: 'NFSE-VERSAO-DIV',
        section: '01 · Emissão',
        fieldId: 'nfse-versao',
        message: `O município ${munInfo.xMun} está parametrizado na versão ${munInfo.nfseVersao}, mas a DPS está em ${draft.versaoLeiaute}.`,
        originLabel: 'Alerta de versão do leiaute',
      });
    }
    if (
      munInfo.aliquotasIssPermitidas &&
      !munInfo.aliquotasIssPermitidas.includes(draft.aliqISS) &&
      draft.opSimpNac !== '2'
    ) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'NFSE-ALIQ-INV',
        section: '05 · Valores',
        fieldId: 'nfse-aliq-iss',
        message: `Alíquota de ISS ${draft.aliqISS}% não consta nas permitidas para ${munInfo.xMun} (${munInfo.aliquotasIssPermitidas.join('%, ')}%).`,
        originLabel: 'Validação local municipal',
      });
    }
  }

  // nDPS: up to 15 digits, NO leading zero
  if (!/^[1-9][0-9]{0,14}$/.test(draft.nDPS.trim())) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'DPS-NDPS',
      section: '01 · Emissão',
      fieldId: 'nfse-ndps',
      message: 'nDPS deve ter de 1 a 15 dígitos numéricos, sem zero à esquerda.',
      originLabel: 'Validação local DPS 1.02',
    });
  }
  if (!draft.dCompet) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'DPS-DCOMPET',
      section: '01 · Emissão',
      fieldId: 'nfse-dcompet',
      message: 'Informe a data de competência (dCompet).',
      originLabel: 'Validação local estrutural',
    });
  }

  // 02 · Pessoas (E0908 e E0910)
  if (!isValidCpfOrCnpj(draft.prestador.documento)) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'DPS-PREST-DOC',
      section: '02 · Pessoas',
      fieldId: 'nfse-prest-doc',
      message: 'Documento do prestador inválido.',
      originLabel: 'Validação local de formato',
    });
  }
  if (!isValidCpfOrCnpj(draft.tomador.documento)) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'DPS-TOMA-DOC',
      section: '02 · Pessoas',
      fieldId: 'nfse-toma-doc',
      message: 'Documento do tomador inválido.',
      originLabel: 'Validação local de formato',
    });
  }
  if (draft.indDest === '0' && draft.dest && (draft.dest.documento.trim() || draft.dest.razaoSocial.trim())) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'E0908',
      section: '02 · Pessoas',
      fieldId: 'nfse-inddest',
      message: 'Validação local baseada na E0908: quando indDest = 0, o grupo dest deve ser omitido da DPS.',
      actionHint: 'Confirme o descarte dos dados do destinatário ou altere indDest para 1.',
      originLabel: 'Validação local baseada na E0908',
    });
  }
  if (draft.indDest === '1') {
    if (!draft.dest || !isValidCpfOrCnpj(draft.dest.documento) || !draft.dest.razaoSocial.trim()) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'E0910',
        section: '02 · Pessoas',
        fieldId: 'nfse-dest-doc',
        message: 'Validação local baseada na E0910: quando indDest = 1, o grupo dest é obrigatório com documento e razão social válidos.',
        actionHint: 'Preencha os dados do destinatário ou altere indDest para 0.',
        originLabel: 'Validação local baseada na E0910',
      });
    }
  }

  // 04 · Serviço (E0313 e E0315)
  if (!/^\d{6}$/.test(onlyDigits(draft.cTribNac))) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'DPS-CTRIBNAC',
      section: '04 · Serviço',
      fieldId: 'nfse-ctribnac',
      message: 'cTribNac deve conter exatamente 6 dígitos numéricos.',
      originLabel: 'Validação local DPS 1.02',
    });
  }
  const cTribMunTrim = draft.cTribMun.trim();
  if (draft.opSimpNac === '2' && cTribMunTrim) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'E0313',
      section: '04 · Serviço',
      fieldId: 'nfse-ctribmun',
      message: 'Validação local baseada na E0313: emitente MEI na competência não pode enviar cTribMun.',
      actionHint: 'Limpe o campo cTribMun para prosseguir com o perfil MEI.',
      originLabel: 'Validação local baseada na E0313',
    });
  } else if (draft.opSimpNac !== '2' && cTribMunTrim) {
    if (cTribMunTrim === '000') {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'E0315',
        section: '04 · Serviço',
        fieldId: 'nfse-ctribmun',
        message: 'Validação local baseada na E0315: o código municipal "000" é vedado. Informe um código válido da tabela do município.',
        originLabel: 'Validação local baseada na E0315',
      });
    } else if (!/^\d{3}$/.test(cTribMunTrim)) {
      push({
        severity: 'bloqueio_local',
        layer: 2,
        ruleCode: 'DPS-CTRIBMUN-FMT',
        section: '04 · Serviço',
        fieldId: 'nfse-ctribmun',
        message: 'cTribMun deve conter exatamente 3 dígitos.',
        originLabel: 'Validação local de formato',
      });
    } else if (munInfo?.cTribMunValidos && !munInfo.cTribMunValidos.some((c) => c.codigo === cTribMunTrim)) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'E0315',
        section: '04 · Serviço',
        fieldId: 'nfse-ctribmun',
        message: `Validação local baseada na E0315: código "${cTribMunTrim}" não pertence aos códigos ativos de ${munInfo.xMun}.`,
        originLabel: 'Validação local baseada na E0315',
      });
    }
  }

  if (draft.cNbs && !/^\d{9}$/.test(onlyDigits(draft.cNbs))) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'DPS-CNBS',
      section: '04 · Serviço',
      fieldId: 'nfse-cnbs',
      message: 'cNBS deve conter 9 dígitos numéricos quando informado.',
      originLabel: 'Validação local de formato',
    });
  }
  if (!draft.xDescServ.trim() || draft.xDescServ.trim().length < 10) {
    push({
      severity: 'bloqueio_local',
      layer: 3,
      ruleCode: 'DPS-DESC',
      section: '04 · Serviço',
      fieldId: 'nfse-xdescserv',
      message: 'Informe uma descrição concreta do serviço prestado (mínimo 10 caracteres).',
      originLabel: 'Validação local estrutural',
    });
  }

  // 05 · Valores
  if (draft.vServ <= 0) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'DPS-VSERV',
      section: '05 · Valores',
      fieldId: 'nfse-vserv',
      message: 'Valor do serviço (vServ) deve ser maior que zero.',
      originLabel: 'Validação local de valores',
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
