import type { CatalogEntry } from './types.ts';
import { SCHEMA_COUNTS } from './tables.ts';

export const CATALOG_ENTRIES: CatalogEntry[] = [
  // CT-e 4.00 (recorte: cte_v4.00 e cteModalRodoviario_v4.00 — NT 2026.005 v1.01)
  { id: 'cte-1', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/ide/tpCTe', tag: 'tpCTe', grupo: '01 · Operação', tipo: 'xs:string [0,1,3]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Finalidade do CT-e: 0 normal, 1 complemento de valores, 3 substituição.' },
  { id: 'cte-2', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/ide/tpServ', tag: 'tpServ', grupo: '01 · Operação', tipo: 'xs:string [0..4]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Tipo de serviço: 0 normal, 1 subcontratação, 2 redespacho, 3 intermediário, 4 multimodal.' },
  { id: 'cte-3', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/ide/modal', tag: 'modal', grupo: '01 · Operação', tipo: 'xs:string [01]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Modal de transporte. Este recorte cobre rodoviário (01).' },
  { id: 'cte-4', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/ide/cMunIni', tag: 'cMunIni', grupo: '02 · Percurso', tipo: 'TCodMunIBGE (7 díg.)', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Código IBGE do município de início da prestação. Igual a cMunFim exige análise de ISS.' },
  { id: 'cte-5', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/ide/cMunFim', tag: 'cMunFim', grupo: '02 · Percurso', tipo: 'TCodMunIBGE (7 díg.)', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Código IBGE do município de término da prestação.' },
  { id: 'cte-6', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/ide/retira', tag: 'retira', grupo: '02 · Percurso', tipo: 'xs:string [0,1]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Indicador se o recebedor retira no aeroporto/filial (0 sim, 1 não).' },
  { id: 'cte-7', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/ide/toma3/toma', tag: 'toma3', grupo: '03 · Pessoas', tipo: 'xs:string [0..3]', ocorrencia: 'choice', obrigatoriedade: 'Condicional', regra: 'G022 / 481', descricao: 'Tomador do serviço: 0 remetente, 1 expedidor, 2 recebedor, 3 destinatário.' },
  { id: 'cte-8', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/ide/toma4', tag: 'toma4', grupo: '03 · Pessoas', tipo: 'grupo (toma=4)', ocorrencia: 'choice', obrigatoriedade: 'Condicional', regra: 'G022 / 481', descricao: 'Outros tomadores fora da operação: exige documento, nome, endereço e IE aplicável.' },
  { id: 'cte-9', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/ide/indIEToma', tag: 'indIEToma', grupo: '03 · Pessoas', tipo: 'xs:string [1,2,9]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', regra: 'G022 / 481', descricao: 'Indicador de IE do tomador. Se 1 (contribuinte), IE é obrigatória e nunca preenchida como ISENTO automaticamente.' },
  { id: 'cte-10', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/infCTeNorm/infDoc/infNFe/chave', tag: 'infNFe/chave', grupo: '04 · Documentos', tipo: 'TChDFe (44 pos.)', ocorrencia: '1-N', obrigatoriedade: 'Condicional', regra: 'G039 / 527', descricao: 'Chave de acesso da NF-e vinculada. Duplicidade no mesmo CT-e normal é bloqueada.' },
  { id: 'cte-11', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/infCTeNorm/infCarga/proPred', tag: 'proPred', grupo: '05 · Carga', tipo: 'TString (1..60)', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Produto predominante da carga transportada.' },
  { id: 'cte-12', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/infCTeNorm/infCarga/infQ', tag: 'infQ', grupo: '05 · Carga', tipo: 'grupo (cUnid, tpMed, qCarga)', ocorrencia: '1-N', obrigatoriedade: 'Obrigatório', descricao: 'Informações de quantidades e medições físicas da carga.' },
  { id: 'cte-13', doc: 'CT-e', schemaRef: 'cteModalRodoviario_v4.00', path: 'rodo/RNTRC', tag: 'RNTRC', grupo: '05 · Carga', tipo: 'TRNTRC (8 díg.)', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Registro Nacional de Transportadores Rodoviários de Cargas do emitente.' },
  { id: 'cte-14', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/vPrest/vTPrest', tag: 'vTPrest', grupo: '06 · Valores', tipo: 'TDec_1302', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', regra: 'G048 / 531', descricao: 'Valor total da prestação do serviço de transporte.' },
  { id: 'cte-15', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/vPrest/vRec', tag: 'vRec', grupo: '06 · Valores', tipo: 'TDec_1302', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', regra: 'G048 / 531', descricao: 'Valor a receber. Não pode exceder vTPrest; revisão mostra o excesso exato.' },
  { id: 'cte-16', doc: 'CT-e', schemaRef: 'cte_v4.00', path: 'CTe/infCte/Id', tag: 'Id / cDV', grupo: 'Sistema', tipo: 'TIdCTe', ocorrencia: '1-1', obrigatoriedade: 'Gerado pelo sistema', descricao: 'Chave de 44 posições com dígito verificador Mod-11 gerada no servidor.' },

  // MDF-e 3.00b (NT 2025.001 / NT 2026.001)
  { id: 'mdfe-1', doc: 'MDF-e', schemaRef: 'mdfe_v3.00', path: 'MDFe/infMDFe/ide/tpEmit', tag: 'tpEmit', grupo: '01 · Identificação', tipo: 'xs:string [1,2,3]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', regra: 'F113 / 684', descricao: 'Tipo de emitente: 1 prestador de serviço, 2 carga própria, 3 prestador CT-e globalizado.' },
  { id: 'mdfe-2', doc: 'MDF-e', schemaRef: 'mdfe_v3.00', path: 'MDFe/infMDFe/ide/tpTransp', tag: 'tpTransp', grupo: '01 · Identificação', tipo: 'xs:string [1,2,3]', ocorrencia: '0-1', obrigatoriedade: 'Condicional', regra: 'F113 / 684', descricao: 'Tipo do transportador contratado (1 ETC, 2 TAC, 3 CTC). Se preenchido com tpEmit=2, exige CIOT.' },
  { id: 'mdfe-3', doc: 'MDF-e', schemaRef: 'mdfe_v3.00', path: 'MDFe/infMDFe/ide/infMunCarrega', tag: 'infMunCarrega', grupo: '02 · Percurso', tipo: 'grupo', ocorrencia: '1-50', obrigatoriedade: 'Obrigatório', descricao: 'Municípios de carregamento sem repetição.' },
  { id: 'mdfe-4', doc: 'MDF-e', schemaRef: 'mdfe_v3.00', path: 'MDFe/infMDFe/ide/infPercurso/UFPer', tag: 'UFPer', grupo: '02 · Percurso', tipo: 'TUf', ocorrencia: '0-25', obrigatoriedade: 'Condicional', descricao: 'UFs intermediárias percorridas em ordem entre UFIni e UFFim.' },
  { id: 'mdfe-5', doc: 'MDF-e', schemaRef: 'mdfeModalRodoviario_v3.00', path: 'rodo/veicTracao', tag: 'veicTracao', grupo: '03 · Veículos', tipo: 'grupo', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Placa, tara, rodado, carroceria, RENAVAM, UF e condutores (1 a 10).' },
  { id: 'mdfe-6', doc: 'MDF-e', schemaRef: 'mdfeModalRodoviario_v3.00', path: 'rodo/veicReboque', tag: 'veicReboque', grupo: '03 · Veículos', tipo: 'grupo', ocorrencia: '0-3', obrigatoriedade: 'Opcional', descricao: 'Até 3 reboques/implementos vinculados à composição.' },
  { id: 'mdfe-7', doc: 'MDF-e', schemaRef: 'mdfe_v3.00', path: 'MDFe/infMDFe/infDoc/infMunDescarga', tag: 'infMunDescarga', grupo: '04 · Documentos', tipo: 'grupo', ocorrencia: '1-1000', obrigatoriedade: 'Obrigatório', descricao: 'Agrupamento de chaves chCTe/chNFe por município de descarregamento.' },
  { id: 'mdfe-8', doc: 'MDF-e', schemaRef: 'mdfeModalRodoviario_v3.00', path: 'rodo/infANTT/infCIOT', tag: 'infCIOT', grupo: '05 · Contratos', tipo: 'grupo (CIOT, CPF/CNPJ)', ocorrencia: '0-N', obrigatoriedade: 'Condicional', regra: 'F113 / 684', descricao: 'Obrigatório no modal 1 com tpEmit 1/3 ou tpEmit 2 com tpTransp informado.' },
  { id: 'mdfe-9', doc: 'MDF-e', schemaRef: 'mdfeModalRodoviario_v3.00', path: 'rodo/infANTT/infPag', tag: 'infPag', grupo: '05 · Contratos', tipo: 'grupo', ocorrencia: '0-N', obrigatoriedade: 'Condicional', regra: 'F55b / 302', descricao: 'Obrigatório com exatamente 1 DF-e vinculado no perfil da F113.' },
  { id: 'mdfe-10', doc: 'MDF-e', schemaRef: 'mdfe_v3.00', path: 'MDFe/infMDFe/prodPred/NCM', tag: 'prodPred/NCM', grupo: '06 · Mercadoria', tipo: 'TNCM (8 díg.)', ocorrencia: '0-1', obrigatoriedade: 'Condicional', regra: 'F55a / 301', descricao: 'Obrigatório com exatamente 1 DF-e vinculado no perfil da F113.' },
  { id: 'mdfe-11', doc: 'MDF-e', schemaRef: 'mdfe_v3.00', path: 'MDFe/infMDFe/tot/qCTe', tag: 'qCTe / qNFe / vCarga', grupo: '06 · Mercadoria', tipo: 'totais', ocorrencia: '1-1', obrigatoriedade: 'Gerado pelo sistema', descricao: 'Totalizadores calculados a partir dos documentos vinculados sem duplicar carga.' },

  // CIOT ANTT (Portaria SUROC 6 / DCS PEF v1.1)
  { id: 'ciot-1', doc: 'CIOT', schemaRef: 'DCS_PEF_v1.1', path: 'DeclaracaoCIOT/TipoViagem', tag: 'TipoViagem', grupo: 'Contrato', tipo: 'int [1,2,3]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: '1 Lotação, 2 Fracionada (2+ contratantes), 3 TAC-Agregado (10–30 dias).' },
  { id: 'ciot-2', doc: 'CIOT', schemaRef: 'DCS_PEF_v1.1', path: 'DeclaracaoCIOT/ContratantesCargaFrac', tag: 'ContratantesCargaFrac', grupo: 'Contrato', tipo: 'array', ocorrencia: '0-N', obrigatoriedade: 'Condicional', regra: 'Art. 7º', descricao: 'Lista dos demais contratantes na carga fracionada, independente do número de descargas.' },
  { id: 'ciot-3', doc: 'CIOT', schemaRef: 'DCS_PEF_v1.1', path: 'DeclaracaoCIOT/RNTRCVeiculo', tag: 'RNTRCVeiculo', grupo: 'Frota e viagem', tipo: 'string (8 díg.)', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Validar grafia e estrutura efetiva na integração IPEF escolhida.' },
  { id: 'ciot-4', doc: 'CIOT', schemaRef: 'DCS_PEF_v1.1', path: 'DeclaracaoCIOT/NCM', tag: 'NCM (4 díg.)', grupo: 'Carga e preço', tipo: 'string (4 díg.)', ocorrencia: '1-1', obrigatoriedade: 'Condicional', descricao: 'Posição de 4 dígitos da NCM de maior valor comercial para tipos 1 e 2.' },
  { id: 'ciot-5', doc: 'CIOT', schemaRef: 'DCS_PEF_v1.1', path: 'DeclaracaoCIOT/InfPagamento', tag: 'InfPagamento', grupo: 'Pagamento', tipo: 'object', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Meio, titular, indPag. Pix exige chave e identificador; à vista omite parcelas.' },
  { id: 'ciot-6', doc: 'CIOT', schemaRef: 'DCS_PEF_v1.1', path: 'RetornoANTT/CodigoCIOT', tag: 'CodigoCIOT', grupo: 'Retorno', tipo: 'string (12 pos.) + DV', ocorrencia: '1-1', obrigatoriedade: 'Gerado pelo sistema', descricao: 'Código oficial retornado pela ANTT com verificador e AvisoTransportador.' },

  // DPS / NFS-e Nacional 1.02
  { id: 'dps-1', doc: 'DPS', schemaRef: 'DPS_v1.02', path: 'DPS/infDPS/nDPS', tag: 'nDPS', grupo: '01 · Emissão', tipo: 'TSNumDPS (1..15 díg.)', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Número da DPS sem zero à esquerda, até 15 dígitos.' },
  { id: 'dps-2', doc: 'DPS', schemaRef: 'DPS_v1.02', path: 'DPS/infDPS/dCompet', tag: 'dCompet', grupo: '01 · Emissão', tipo: 'TSData', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Data de competência do serviço prestado.' },
  { id: 'dps-3', doc: 'DPS', schemaRef: 'DPS_v1.02', path: 'DPS/infDPS/indDest', tag: 'indDest', grupo: '02 · Pessoas', tipo: 'xs:string [0,1]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', regra: 'E0908 / E0910', descricao: 'Se 0, omitir grupo dest (E0908). Se 1, exigir dest (E0910).' },
  { id: 'dps-4', doc: 'DPS', schemaRef: 'DPS_v1.02', path: 'DPS/infDPS/prest/regTrib/opSimpNac', tag: 'opSimpNac', grupo: '03 · Regime', tipo: 'xs:string [1,2,3]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', regra: 'E0313', descricao: '1 não optante, 2 MEI (veda cTribMun), 3 ME/EPP.' },
  { id: 'dps-5', doc: 'DPS', schemaRef: 'DPS_v1.02', path: 'DPS/infDPS/serv/cServ/cTribNac', tag: 'cTribNac', grupo: '04 · Serviço', tipo: 'string (6 díg.)', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Código de tributação nacional (ex.: 160101 transporte municipal).' },
  { id: 'dps-6', doc: 'DPS', schemaRef: 'DPS_v1.02', path: 'DPS/infDPS/serv/cServ/cTribMun', tag: 'cTribMun', grupo: '04 · Serviço', tipo: 'string (3 díg.)', ocorrencia: '0-1', obrigatoriedade: 'Condicional', regra: 'E0313 / E0315', descricao: 'Vedado para MEI (E0313). Valor 000 é rejeitado (E0315).' },
  { id: 'dps-7', doc: 'DPS', schemaRef: 'DPS_v1.02', path: 'DPS/infDPS/valores/vServPrest/vServ', tag: 'vServ', grupo: '05 · Valores', tipo: 'TSDecV', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Valor bruto do serviço prestado.' },
  { id: 'dps-8', doc: 'DPS', schemaRef: 'DPS_v1.02', path: 'DPS/infDPS/IBSCBS', tag: 'IBSCBS', grupo: '06 · Revisão', tipo: 'grupo', ocorrencia: '0-1', obrigatoriedade: 'Condicional', descricao: 'Indicador de operação, CST e cClassTrib conforme competência e versão.' },

  // NF-e 4.00 (PL 010i v1.02 / NT 2025.002 v1.62)
  { id: 'nfe-1', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/ide/natOp', tag: 'natOp', grupo: '01 · Operação', tipo: 'TString (1..60)', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Descrição da natureza da operação.' },
  { id: 'nfe-2', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/ide/indPres', tag: 'indPres', grupo: '01 · Operação', tipo: 'xs:string [0..9]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Indicador de presença do comprador no estabelecimento.' },
  { id: 'nfe-3', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/det', tag: 'det (1..990)', grupo: '03 · Produtos', tipo: 'grupo', ocorrencia: '1-990', obrigatoriedade: 'Obrigatório', regra: 'Limite 990', descricao: 'Máximo de 990 itens por NF-e. O 991º item é bloqueado sem fracionar silenciosamente.' },
  { id: 'nfe-4', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/det/prod/qCom', tag: 'qCom', grupo: '03 · Produtos', tipo: 'TDec_1104', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Quantidade comercial com até 4 casas decimais.' },
  { id: 'nfe-5', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/det/prod/vUnCom', tag: 'vUnCom', grupo: '03 · Produtos', tipo: 'TDec_1110', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Valor unitário comercial com até 10 casas decimais.' },
  { id: 'nfe-6', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/det/prod/cEAN', tag: 'cEAN', grupo: '03 · Produtos', tipo: 'string | SEM GTIN', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'GTIN comercial ou literal SEM GTIN quando aplicável.' },
  { id: 'nfe-7', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/det/imposto/IBSCBS', tag: 'IBSCBS', grupo: '04 · Tributos', tipo: 'grupo (CST, cClassTrib)', ocorrencia: '0-1', obrigatoriedade: 'Condicional', regra: 'NT 2025.002 v1.62', descricao: 'Reforma tributária: IBS estadual/municipal, CBS e IS conforme vigência.' },
  { id: 'nfe-8', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/transp/modFrete', tag: 'modFrete', grupo: '05 · Transporte', tipo: 'xs:string [0..4,9]', ocorrencia: '1-1', obrigatoriedade: 'Obrigatório', descricao: 'Modalidade do frete (0 emitente, 1 destinatário, 2 terceiros, 3 próprio emit., 4 próprio dest., 9 sem frete).' },
  { id: 'nfe-9', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/pag/detPag', tag: 'detPag (1..100)', grupo: '06 · Financeiro', tipo: 'grupo (tPag, vPag)', ocorrencia: '1-100', obrigatoriedade: 'Obrigatório', descricao: 'Meios de pagamento separados do grupo de cobrança/fatura/duplicatas.' },
  { id: 'nfe-10', doc: 'NF-e', schemaRef: 'PL_010i_v1.02', path: 'NFe/infNFe/total/ICMSTot/vNF', tag: 'vNF / vNFTot', grupo: '06 · Financeiro', tipo: 'TDec_1302', ocorrencia: '1-1', obrigatoriedade: 'Gerado pelo sistema', descricao: 'Valor total recalculado e confrontado com o declarado por item.' },
];

export function generateCatalogHtml(): string {
  const rows = CATALOG_ENTRIES.map(
    (e) => `
      <tr>
        <td><strong>${e.doc}</strong><br><small>${e.schemaRef}</small></td>
        <td><code>${e.tag}</code><br><small>${e.path}</small></td>
        <td>${e.grupo}</td>
        <td>${e.tipo}</td>
        <td>${e.ocorrencia}</td>
        <td>${e.obrigatoriedade}${e.regra ? `<br><span class="rule">${e.regra}</span>` : ''}</td>
        <td>${e.descricao}</td>
      </tr>`
  ).join('\n');

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Catálogo Fiscal de Campos e Tags — GerenteMax v1.0</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 24px; background: #F4F7FA; color: #112438; }
  header { background: #143B5C; color: #fff; padding: 24px; border-radius: 12px; border-bottom: 4px solid #0E9F8B; margin-bottom: 20px; }
  .stats { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 18px; }
  .stat { background: #fff; border: 1px solid #DCE4EC; border-radius: 8px; padding: 10px 14px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 10px; overflow: hidden; font-size: 13px; }
  th { background: #143B5C; color: #fff; text-align: left; padding: 10px; }
  td { padding: 10px; border-bottom: 1px solid #E2E8F0; vertical-align: top; }
  code { background: #EDF2F7; padding: 2px 5px; border-radius: 4px; font-size: 12px; }
  .rule { display: inline-block; margin-top: 3px; background: #E8F6F2; color: #0B7D6D; padding: 1px 6px; border-radius: 4px; font-size: 11px; font-weight: 600; }
</style>
</head>
<body>
  <header>
    <h1 style="margin:0 0 6px">GerenteMax · Catálogo HTML de Tags e Campos</h1>
    <p style="margin:0;opacity:.9">Recorte estrutural da especificação v1.0 — 29 DEZ 2026 (${SCHEMA_COUNTS.total.toLocaleString('pt-BR')} nós catalogados nos esquemas de entrada).</p>
  </header>
  <div class="stats">
    <div class="stat"><strong>CT-e 4.00:</strong> ${SCHEMA_COUNTS['CT-e']} nós</div>
    <div class="stat"><strong>MDF-e 3.00b:</strong> ${SCHEMA_COUNTS['MDF-e']} nós</div>
    <div class="stat"><strong>CIOT v1.1:</strong> ${SCHEMA_COUNTS.CIOT} nós</div>
    <div class="stat"><strong>DPS 1.02:</strong> ${SCHEMA_COUNTS.DPS} nós</div>
    <div class="stat"><strong>NF-e 4.00:</strong> ${SCHEMA_COUNTS['NF-e']} nós</div>
  </div>
  <table>
    <thead>
      <tr><th>Documento</th><th>Tag / Caminho</th><th>Grupo</th><th>Tipo</th><th>Ocorr.</th><th>Obrigatoriedade</th><th>Descrição</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;
}
