import type { CIOTContract, ValidationIssue, ValidationResult } from '../types.ts';
import { formatBRL, toCents } from '../money.ts';
import { RULE_PACK_VERSION, calcPisoMinimoReferencia } from '../tables.ts';
import { isValidCpfOrCnpj, onlyDigits } from './format.ts';

export function validateCIOT(contract: CIOTContract): ValidationResult {
  const issues: ValidationIssue[] = [];
  const push = (issue: Omit<ValidationIssue, 'id'>) => {
    issues.push({ ...issue, id: `ciot-${issue.ruleCode}-${issues.length + 1}` });
  };

  if (contract.dispensaArt29) {
    if (!contract.dispensaMotivo) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'CIOT-DISP-MOTIVO',
        section: 'Enquadramento',
        fieldId: 'ciot-dispensa-motivo',
        message: 'Documente o motivo específico da dispensa do art. 29.',
        originLabel: 'Validação local Portaria SUROC 6',
      });
    }
    return {
      valid: !issues.some((i) => i.severity === 'bloqueio_local'),
      hasAlerts: true,
      rulePackVersion: RULE_PACK_VERSION,
      evaluatedAt: new Date().toISOString(),
      issues: [
        ...issues,
        {
          id: 'ciot-disp-info',
          severity: 'alerta',
          layer: 4,
          ruleCode: 'CIOT-ART29',
          section: 'Enquadramento',
          message: 'Dispensa do art. 29 sinalizada. Mantenha evidência documental da exceção; nunca presuma dispensa apenas por frota própria.',
          originLabel: 'Alerta regulatório ANTT',
        },
      ],
    };
  }

  // Contrato
  if (!isValidCpfOrCnpj(contract.contratanteDoc)) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'CIOT-CONTRATANTE-DOC',
      section: 'Contrato',
      fieldId: 'ciot-contratante-doc',
      message: 'CPF/CNPJ do contratante inválido.',
      originLabel: 'Validação local de formato',
    });
  }
  if (!isValidCpfOrCnpj(contract.contratadoDoc)) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'CIOT-CONTRATADO-DOC',
      section: 'Contrato',
      fieldId: 'ciot-contratado-doc',
      message: 'CPF/CNPJ do contratado inválido.',
      originLabel: 'Validação local de formato',
    });
  }
  if (!/^\d{8}$/.test(onlyDigits(contract.contratadoRntrc)) || !contract.contratadoRntrcAtivo) {
    push({
      severity: 'bloqueio_local',
      layer: 1,
      ruleCode: 'CIOT-RNTRC',
      section: 'Contrato',
      fieldId: 'ciot-contratado-rntrc',
      message: 'RNTRC do contratado deve ter 8 dígitos e estar ativo.',
      originLabel: 'Validação local ANTT',
    });
  }

  // Case 07: Tipo 2 fracionada com 2+ contratantes exige lista dos demais contratantes
  if (contract.tipoViagem === '2' && contract.demaisContratantes.length === 0) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'CIOT-ART7-FRAC',
      section: 'Contrato',
      fieldId: 'ciot-demais-contratantes',
      message: 'Viagem tipo 2 (fracionada) exige informar a lista dos demais contratantes (ContratantesCargaFrac), independente do número de descargas.',
      actionHint: 'Adicione ao menos um contratante adicional na seção Contrato.',
      originLabel: 'Validação local baseada no art. 7º (SUROC 6)',
    });
  }
  contract.demaisContratantes.forEach((dc, idx) => {
    if (!dc.nome.trim() || !isValidCpfOrCnpj(dc.doc)) {
      push({
        severity: 'bloqueio_local',
        layer: 2,
        ruleCode: 'CIOT-FRAC-DOC',
        section: 'Contrato',
        fieldId: `ciot-dc-${idx}`,
        message: `Demais contratantes, linha ${idx + 1}: nome e CPF/CNPJ válido obrigatórios.`,
        originLabel: 'Validação local de formato',
      });
    }
  });

  // Frota e viagem
  if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/i.test(contract.veiculoPlaca.replace(/[^A-Z0-9]/gi, ''))) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'CIOT-PLACA',
      section: 'Frota e viagem',
      fieldId: 'ciot-placa',
      message: 'Placa do automotor principal inválida.',
      originLabel: 'Validação local de formato',
    });
  }
  if (contract.veiculoEixos < 2) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'CIOT-EIXOS',
      section: 'Frota e viagem',
      fieldId: 'ciot-eixos',
      message: 'Quantidade de eixos do automotor deve ser no mínimo 2.',
      originLabel: 'Validação local de frota',
    });
  }
  const dIni = new Date(contract.dataInicio);
  const dFim = new Date(contract.dataFim);
  if (Number.isNaN(dIni.getTime()) || Number.isNaN(dFim.getTime()) || dFim < dIni) {
    push({
      severity: 'bloqueio_local',
      layer: 4,
      ruleCode: 'CIOT-DATAS',
      section: 'Frota e viagem',
      fieldId: 'ciot-data-fim',
      message: 'Data final da viagem deve ser igual ou posterior à data inicial.',
      originLabel: 'Validação local de datas',
    });
  } else if (contract.tipoViagem === '3') {
    const diffDays = Math.round((dFim.getTime() - dIni.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 10 || diffDays > 30) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'CIOT-AGREG-PRAZO',
        section: 'Frota e viagem',
        fieldId: 'ciot-data-fim',
        message: `TAC-Agregado exige período entre 10 e 30 dias (informado: ${diffDays} dia(s)).`,
        originLabel: 'Validação local Portaria SUROC 6',
      });
    }
  }
  if (contract.tipoViagem !== '3') {
    if (!contract.origemValor.trim() || !contract.destinoValor.trim()) {
      push({
        severity: 'bloqueio_local',
        layer: 3,
        ruleCode: 'CIOT-ROTA',
        section: 'Frota e viagem',
        fieldId: 'ciot-origem',
        message: 'Informe origem e destino no mesmo padrão selecionado (Município, CEP ou Coordenadas).',
        originLabel: 'Validação local de percurso',
      });
    }
    if (contract.distanciaKm <= 0) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'CIOT-KM',
        section: 'Frota e viagem',
        fieldId: 'ciot-km',
        message: 'Distância em km deve ser positiva para tipos 1 e 2.',
        originLabel: 'Validação local de percurso',
      });
    }
  }

  // Carga e preço
  if (contract.tipoViagem === '1' || contract.tipoViagem === '2') {
    if (!contract.naturezaCarga.trim()) {
      push({
        severity: 'bloqueio_local',
        layer: 3,
        ruleCode: 'CIOT-NAT-CARGA',
        section: 'Carga e preço',
        fieldId: 'ciot-natureza',
        message: 'Informe a natureza da carga.',
        originLabel: 'Validação local ANTT',
      });
    }
    if (!/^\d{4}$/.test(onlyDigits(contract.ncm4))) {
      push({
        severity: 'bloqueio_local',
        layer: 2,
        ruleCode: 'CIOT-NCM4',
        section: 'Carga e preço',
        fieldId: 'ciot-ncm4',
        message: 'Informe a posição de 4 dígitos da NCM de maior valor comercial.',
        originLabel: 'Validação local ANTT',
      });
    }
    if (contract.pesoKg <= 0) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'CIOT-PESO',
        section: 'Carga e preço',
        fieldId: 'ciot-peso',
        message: 'Peso da carga (kg) deve ser maior que zero.',
        originLabel: 'Validação local ANTT',
      });
    }
  }

  if (contract.tipoViagem === '1' && contract.pisoAplicavel) {
    const totalEixos = contract.veiculoEixos + contract.implementos.reduce((acc, i) => acc + i.eixos, 0);
    const pisoRef = calcPisoMinimoReferencia({
      tipoCargaAntt: contract.tipoCargaAntt,
      eixos: totalEixos,
      distanciaKm: Math.max(0, contract.distanciaKm),
      altoDesempenho: contract.altoDesempenho,
      retornoVazio: contract.retornoVazio,
    });
    if (contract.valorFrete < pisoRef) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'CIOT-PISO-MIN',
        section: 'Carga e preço',
        fieldId: 'ciot-valor-frete',
        message: `Frete (${formatBRL(contract.valorFrete)}) abaixo do piso mínimo de referência (${formatBRL(pisoRef)}) para ${totalEixos} eixos / ${contract.distanciaKm} km.`,
        actionHint: 'Reavalie a incidência do piso mínimo vigente ou ajuste o valor do contrato.',
        originLabel: 'Validação local de piso mínimo',
      });
    }
  }

  // Case 08: Pagamento (Pix exige identificador; à prazo cobra parcelas; à vista retira parcelas do envio)
  if (!contract.titularCreditoNome.trim() || !isValidCpfOrCnpj(contract.titularCreditoDoc)) {
    push({
      severity: 'bloqueio_local',
      layer: 2,
      ruleCode: 'CIOT-PAG-TITULAR',
      section: 'Pagamento',
      fieldId: 'ciot-titular-doc',
      message: 'Informe nome e CPF/CNPJ válido do titular do crédito.',
      originLabel: 'Validação local de pagamento',
    });
  }
  if (contract.meioPagamento === 'PIX') {
    if (!contract.pixChave.trim() || !contract.pixIdentificador.trim()) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'CIOT-PIX-ID',
        section: 'Pagamento',
        fieldId: !contract.pixChave.trim() ? 'ciot-pix-chave' : 'ciot-pix-id',
        message: 'Pagamento via Pix exige chave Pix e identificador da transação conforme DCS PEF v1.1.',
        actionHint: 'Preencha ambos os campos para liberar a declaração do CIOT.',
        originLabel: 'Validação local DCS PEF v1.1',
      });
    }
  } else if (contract.meioPagamento === 'CONTA_BANCARIA') {
    if (!contract.banco.trim() || !contract.agencia.trim() || !contract.conta.trim()) {
      push({
        severity: 'bloqueio_local',
        layer: 3,
        ruleCode: 'CIOT-BANCO',
        section: 'Pagamento',
        fieldId: 'ciot-banco',
        message: 'Pagamento em conta bancária exige banco, agência e conta.',
        originLabel: 'Validação local de pagamento',
      });
    }
  }

  if (contract.indPag === '1') {
    if (contract.parcelas.length === 0) {
      push({
        severity: 'bloqueio_local',
        layer: 4,
        ruleCode: 'CIOT-PARC-OBRIG',
        section: 'Pagamento',
        fieldId: 'ciot-parcelas',
        message: 'Pagamento a prazo exige informar parcela, vencimento e valor.',
        originLabel: 'Validação local DCS PEF v1.1',
      });
    } else {
      let sumCents = 0;
      contract.parcelas.forEach((p, idx) => {
        if (!p.dVenc || p.vParcela <= 0) {
          push({
            severity: 'bloqueio_local',
            layer: 4,
            ruleCode: 'CIOT-PARC-INV',
            section: 'Pagamento',
            fieldId: `ciot-parc-${idx}`,
            message: `Parcela ${p.nParcela}: informe data de vencimento e valor positivo.`,
            originLabel: 'Validação local de pagamento',
          });
        }
        sumCents += toCents(p.vParcela);
      });
      if (contract.valorFrete > 0 && sumCents !== toCents(contract.valorFrete)) {
        push({
          severity: 'bloqueio_local',
          layer: 4,
          ruleCode: 'CIOT-PARC-SOMA',
          section: 'Pagamento',
          fieldId: 'ciot-parcelas',
          message: `Soma das parcelas (${formatBRL(sumCents / 100)}) difere do valor do frete (${formatBRL(contract.valorFrete)}).`,
          originLabel: 'Validação local de pagamento',
        });
      }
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
