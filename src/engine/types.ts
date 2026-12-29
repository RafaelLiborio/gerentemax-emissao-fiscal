export type Ambiente = 'homologacao' | 'producao';
export type PerfilAcesso = 'operador' | 'fiscal' | 'administrador' | 'auditor';
export type DocKind = 'cte' | 'mdfe' | 'ciot' | 'nfse' | 'nfe';
export type ModeloCodigo = '57' | '58' | 'CIOT' | 'DPS' | '55';

export type DocumentoStatus =
  | 'rascunho'
  | 'com_pendencias'
  | 'pronto'
  | 'em_processamento'
  | 'aguardando_consulta'
  | 'rejeitado'
  | 'autorizado'
  | 'encerrado'
  | 'cancelado';

export type ViagemStatus = 'planejada' | 'em_transito' | 'encerrada' | 'com_pendencia_fiscal';

export type NetworkSimMode = 'normal' | 'timeout' | 'sefaz_rejection';

export type IssueSeverity = 'bloqueio_local' | 'alerta' | 'rejeicao_oficial';

export interface ValidationIssue {
  id: string;
  severity: IssueSeverity;
  layer: 1 | 2 | 3 | 4 | 5 | 6;
  ruleCode: string;
  sefazCode?: string;
  section: string;
  fieldId?: string;
  message: string;
  actionHint?: string;
  targetRoute?: string;
  originLabel: string; // e.g., "Validação local baseada na F113" or "SEFAZ rejeitou"
}

export interface ValidationResult {
  valid: boolean;
  hasAlerts: boolean;
  rulePackVersion: string;
  evaluatedAt: string;
  issues: ValidationIssue[];
}

export interface SerieConfig {
  modelo: ModeloCodigo;
  ambiente: Ambiente;
  serie: string;
  ultimoNumero: number;
}

export interface Filial {
  id: string;
  codigo: string;
  nome: string;
  razaoSocial: string;
  cnpj: string;
  ie: string;
  im: string;
  crt: '1' | '2' | '3';
  uf: string;
  cMun: string;
  xMun: string;
  cep: string;
  endereco: string;
  rntrc: string;
  credenciado: boolean;
  certificadoValido: boolean;
  certificadoValidade: string;
  series: SerieConfig[];
}

export interface MunicipioInfo {
  cMun: string;
  xMun: string;
  uf: string;
  cepPrefix: string;
  cepExemplo: string;
  nfseConfigurado: boolean;
  nfseVersao?: '1.01' | '1.02';
  aliquotasIssPermitidas?: number[];
  cTribMunValidos?: { codigo: string; descricao: string }[];
}

export interface EventoFiscal {
  id: string;
  documentoId: string;
  docKind: DocKind;
  tipo:
    | 'criacao'
    | 'validacao'
    | 'envio'
    | 'consulta_recuperacao'
    | 'autorizacao'
    | 'rejeicao'
    | 'cancelamento'
    | 'carta_correcao'
    | 'inclusao_condutor'
    | 'encerramento_mdfe'
    | 'encerramento_ciot'
    | 'substituicao';
  protocolo?: string;
  codigo?: string;
  mensagem: string;
  dataHora: string;
  usuario: string;
  detalhes?: Record<string, string>;
}

export interface Participante {
  documento: string; // CPF or CNPJ (string preserving leading zeros)
  razaoSocial: string;
  ie?: string;
  indIE: '1' | '2' | '9'; // 1 Contribuinte, 2 Isento, 9 Não contribuinte
  im?: string;
  uf: string;
  cMun: string;
  xMun: string;
  cep: string;
  endereco: string;
  email?: string;
  telefone?: string;
}

export interface BaseDocument {
  id: string;
  docKind: DocKind;
  modelo: ModeloCodigo;
  filialId: string;
  ambiente: Ambiente;
  serie: string;
  numero: string;
  status: DocumentoStatus;
  version: number;
  updatedAt: string;
  createdAt: string;
  viagemId?: string;
  crmOportunidadeId?: string;
  chaveAcesso?: string;
  protocolo?: string;
  rulePackVersion: string;
  lastValidation?: ValidationResult;
  frozenSnapshot?: string;
  pendingAttemptKey?: string;
  clienteNome: string;
  valorTotal: number;
  placaPrincipal?: string;
  ciotVinculado?: string;
}

export interface OportunidadeCRM {
  id: string;
  codigo: string;
  titulo: string;
  clienteNome: string;
  clienteDocumento: string;
  clienteUF: string;
  clienteCMun: string;
  clienteXMun: string;
  produtoDescricao: string;
  ncm: string;
  cfop: string;
  unidade: string;
  precoUnitario: number;
  quantidadeTotal: number;
  quantidadeFaturada: number;
  filialId: string;
  ambiente: Ambiente;
  vincularViagem?: boolean;
  ultimoRascunhoNFeId?: string;
}

export interface CTeDocRef {
  id: string;
  chave: string;
  tipo: 'nfe' | 'docAnt' | 'outros';
  origem: 'xml' | 'manual';
  ambiente?: Ambiente;
  modelo?: string;
  emitenteDoc?: string;
  emitenteNome?: string;
  destinatarioDoc?: string;
  destinatarioNome?: string;
  pesoKg?: number;
  valorCarga?: number;
  divergencias?: string[];
  importStatus?: string;
}

export interface CTeMedicao {
  id: string;
  cUnid: '00' | '01' | '02' | '03' | '04' | '05'; // 01 kg, 02 ton, 03 und
  tpMed: string;
  qCarga: number;
}

export interface CTeComponenteValor {
  id: string;
  xNome: string;
  vComp: number;
}

export interface CTeDraft extends BaseDocument {
  docKind: 'cte';
  modelo: '57';
  // 01 Operação
  dhEmi: string;
  cfop: string;
  natOp: string;
  tpCTe: '0' | '1' | '3'; // 0 normal, 1 complemento, 3 substituição
  tpServ: '0' | '1' | '2' | '3' | '4';
  modal: '01';
  chCTeRef?: string;
  // 02 Percurso
  cMunEnv: string;
  xMunEnv: string;
  ufEnv: string;
  cMunIni: string;
  xMunIni: string;
  ufIni: string;
  cepIni: string;
  cMunFim: string;
  xMunFim: string;
  ufFim: string;
  cepFim: string;
  retira: '0' | '1';
  xDetRetira?: string;
  origemDivergenteConfirmada?: boolean;
  ufAlteradaCalculoInvalido?: boolean;
  // 03 Pessoas
  emitente: Participante & { crt: '1' | '2' | '3'; rntrc: string };
  remetente: Participante;
  destinatario: Participante;
  expedidor?: Participante;
  recebedor?: Participante;
  tomaTipo: '0' | '1' | '2' | '3' | '4'; // 0..3 -> toma3, 4 -> toma4
  toma4?: Participante;
  // 04 Documentos
  docs: CTeDocRef[];
  // 05 Carga
  proPred: string;
  vCarga: number;
  vCargaAverb: number;
  medicoes: CTeMedicao[];
  rntrc: string;
  ordemColeta?: string;
  // 06 Valores
  vTPrest: number;
  vRec: number;
  componentes: CTeComponenteValor[];
  icmsCst: string;
  icmsAliq: number;
  icmsBase: number;
  icmsValor: number;
  partilhaAplicavel: boolean;
  ibsCbsCst: string;
  ibsCbsClassTrib: string;
  ibsCbsAtivo: boolean;
  nt2027Ativo: boolean;
}

export interface MDFeDescargaGrupo {
  id: string;
  cMunDescarga: string;
  xMunDescarga: string;
  ufDescarga: string;
  chCTe: string[];
  chNFe: string[];
}

export interface MDFeCondutor {
  id: string;
  xNome: string;
  cpf: string;
}

export interface MDFeReboque {
  id: string;
  placa: string;
  tara: number;
  capKG: number;
  tpCar: string;
  uf: string;
  renavam: string;
}

export interface MDFeParcela {
  id: string;
  nParcela: string;
  dVenc: string;
  vParcela: number;
}

export interface MDFeDraft extends BaseDocument {
  docKind: 'mdfe';
  modelo: '58';
  // 01 Identificação
  dhEmi: string;
  dhIniViagem: string;
  modal: '1';
  ufIni: string;
  ufFim: string;
  tpEmit: '1' | '2' | '3'; // 1 prestador, 2 carga própria, 3 CT-e globalizado
  tpTransp: '' | '1' | '2' | '3'; // 1 ETC, 2 TAC, 3 CTC
  // 02 Percurso
  munCarrega: { cMun: string; xMun: string }[];
  ufPercurso: string[];
  descargas: MDFeDescargaGrupo[];
  // 03 Veículos
  veicTracao: {
    placa: string;
    tara: number;
    capKG: number;
    tpRod: string;
    tpCar: string;
    uf: string;
    renavam: string;
    proprietarioDoc?: string;
    proprietarioNome?: string;
    rntrc?: string;
  };
  condutores: MDFeCondutor[];
  reboques: MDFeReboque[];
  lacres: string[];
  // 05 Contratos (infANTT)
  rntrc: string;
  ciotCodigo: string;
  ciotResponsavelDoc: string;
  ciotIdVinculado?: string;
  infContratanteDoc: string;
  infContratanteNome: string;
  valePedFornecedor?: string;
  valePedComprovante?: string;
  valePedValor?: number;
  infPagPresente: boolean;
  infPag: {
    xNome: string;
    doc: string;
    componentes: { tpComp: string; vComp: number; xComp?: string }[];
    vContrato: number;
    indPag: '0' | '1'; // 0 à vista, 1 a prazo
    codBanco: string;
    codAgencia: string;
    chavePix: string;
    parcelas: MDFeParcela[];
  };
  // 06 Mercadoria
  prodPredTipoCarga: string;
  prodPredNome: string;
  prodPredNcm: string;
  prodPredGtin: string;
  cepCarregaLotacao?: string;
  cepDescarregaLotacao?: string;
  seguroResp: '1' | '2';
  seguradoraNome: string;
  seguroApolice: string;
  seguroAverbacoes: string[];
  cUnidCarga: '01' | '02'; // 01 kg, 02 t
  qCarga: number;
  vCarga: number;
  // Encerramento
  encerramento?: {
    data: string;
    uf: string;
    cMun: string;
    xMun: string;
    protocolo: string;
  };
}

export interface CIOTParcela {
  id: string;
  nParcela: number;
  dVenc: string;
  vParcela: number;
}

export interface CIOTContract extends BaseDocument {
  docKind: 'ciot';
  modelo: 'CIOT';
  // Enquadramento
  executorTipo: 'TAC' | 'ETC_NAO_EQUIPARADA' | 'SUBCONTRATACAO';
  responsavelDeclaracao: 'CONTRATANTE_VIA_IPEF' | 'TRANSPORTADORA_HABILITADA';
  dispensaArt29: boolean;
  dispensaMotivo: '' | 'VEICULO_NOVO' | 'COMPOSICAO_ESPECIAL' | 'INTERNACIONAL';
  // Contrato
  tipoViagem: '1' | '2' | '3'; // 1 lotação, 2 fracionada, 3 TAC-Agregado
  contratanteDoc: string;
  contratanteNome: string;
  contratadoDoc: string;
  contratadoNome: string;
  contratadoRntrc: string;
  contratadoRntrcAtivo: boolean;
  destinatarioDoc?: string;
  destinatarioNome?: string;
  demaisContratantes: { id: string; doc: string; nome: string }[];
  // Frota e viagem
  veiculoPlaca: string;
  veiculoEixos: number;
  implementos: { id: string; placa: string; eixos: number }[];
  dataInicio: string;
  dataFim: string;
  padraoLocal: 'MUNICIPIO' | 'CEP' | 'COORDENADAS';
  origemValor: string;
  destinoValor: string;
  distanciaKm: number;
  // Carga e preço
  naturezaCarga: string;
  ncm4: string;
  tipoCargaAntt: 'CARGA_GERAL' | 'GRANEL_SOLIDO' | 'GRANEL_LIQUIDO' | 'FRIGORIFICADA' | 'PERIGOSA';
  pesoKg: number;
  altoDesempenho: boolean;
  retornoVazio: boolean;
  composicaoVeicular: boolean;
  pisoAplicavel: boolean;
  valorFrete: number;
  // Pagamento
  meioPagamento: 'CONTA_BANCARIA' | 'PIX' | 'CARTAO_FROTA';
  titularCreditoNome: string;
  titularCreditoDoc: string;
  indPag: '0' | '1'; // 0 à vista, 1 a prazo
  banco: string;
  agencia: string;
  conta: string;
  pixChave: string;
  pixIdentificador: string;
  parcelas: CIOTParcela[];
  // Retorno ANTT
  ciotCodigo12?: string;
  ciotVerificador?: string;
  avisoTransportador?: string;
  mdfeVinculadoId?: string;
}

export interface NFSeDPSDraft extends BaseDocument {
  docKind: 'nfse';
  modelo: 'DPS';
  // 01 Emissão
  versaoLeiaute: '1.01' | '1.02';
  dhEmi: string;
  verAplic: string;
  nDPS: string;
  dCompet: string;
  tpEmit: '1' | '2' | '3'; // 1 prestador, 2 tomador, 3 intermediário
  finNFSe: '0';
  cLocEmi: string;
  xLocEmi: string;
  ufEmi: string;
  // 02 Pessoas
  prestador: Participante;
  tomador: Participante;
  indDest: '0' | '1';
  dest?: Participante;
  intermediario?: Participante;
  // 03 Regime
  opSimpNac: '1' | '2' | '3'; // 1 não optante, 2 MEI, 3 ME/EPP
  regEspTrib: string;
  regApTribSN: string;
  // 04 Serviço
  cLocPrest: string;
  xLocPrest: string;
  cTribNac: string; // 6 digits
  cTribMun: string; // 3 digits (blocked if MEI or 000)
  cNbs: string; // 9 digits
  codInterno: string;
  xDescServ: string;
  grupoObra?: boolean;
  grupoExterior?: boolean;
  grupoEvento?: boolean;
  // 05 Valores
  vServ: number;
  vDescIncond: number;
  vDescCond: number;
  ajusteBase: number;
  tribISSQN: '1' | '2' | '3' | '4';
  retISS: boolean;
  aliqISS: number;
  vPIS: number;
  vCOFINS: number;
  vCP: number;
  vIRRF: number;
  vCSLL: number;
  // 06 Reforma / Revisão
  ibsCbsIndOp: string;
  ibsCbsCst: string;
  ibsCbsClassTrib: string;
  vIbs: number;
  vCbs: number;
}

export interface NFeItem {
  id: string;
  nItem: number;
  cProd: string;
  cEAN: string;
  xProd: string;
  ncm: string;
  cest: string;
  cfop: string;
  uCom: string;
  qCom: string; // decimal string up to 4 places
  vUnCom: string; // decimal string up to 10 places
  vProdDeclared: number;
  vDesc: number;
  vFrete: number;
  vSeg: number;
  vOutro: number;
  cEANTrib: string;
  uTrib: string;
  qTrib: string;
  vUnTrib: string;
  indTot: '0' | '1';
  origem: string;
  cstCsosn: string;
  icmsAliq: number;
  vIcmsDeclared: number;
  vIcmsSt: number;
  vFcp: number;
  vDifal: number;
  vIpi: number;
  vPis: number;
  vCofins: number;
  ibsCbsCst: string;
  ibsCbsClassTrib: string;
  vIbs: number;
  vCbs: number;
  vIs: number;
}

export interface NFeDetPag {
  id: string;
  tPag: string;
  vPag: number;
  indPag: '0' | '1';
  cardIntegrado?: boolean;
}

export interface NFeDuplicata {
  id: string;
  nDup: string;
  dVenc: string;
  vDup: number;
}

export interface NFeDraft extends BaseDocument {
  docKind: 'nfe';
  modelo: '55';
  // 01 Operação
  dhEmi: string;
  dhSaiEnt: string;
  natOp: string;
  tpNF: '0' | '1'; // 0 entrada, 1 saída
  idDest: '1' | '2' | '3';
  cMunFG: string;
  xMunFG: string;
  finNFe: '1' | '2' | '3' | '4';
  indFinal: '0' | '1';
  indPres: '0' | '1' | '2' | '3' | '4' | '9';
  indIntermed: '0' | '1';
  // 02 Pessoas
  emitente: Participante & { crt: '1' | '2' | '3' };
  destinatario: Participante;
  transportadoraNome?: string;
  transportadoraDoc?: string;
  autXmlDocs: string[];
  // 03 Produtos
  itens: NFeItem[];
  // 05 Transporte
  modFrete: '0' | '1' | '2' | '3' | '4' | '9';
  veiculoPlaca?: string;
  volumesQtd: number;
  volumesEspecie: string;
  pesoBruto: number;
  pesoLiquido: number;
  lacres: string[];
  // 06 Financeiro
  faturaNumero?: string;
  duplicatas: NFeDuplicata[];
  pagamentos: NFeDetPag[];
  vTroco: number;
  vNfDeclared: number;
  infAdFisco: string;
  infCpl: string;
}

export type AnyFiscalDoc = CTeDraft | MDFeDraft | CIOTContract | NFSeDPSDraft | NFeDraft;

export interface Viagem {
  id: string;
  codigo: string;
  titulo: string;
  filialId: string;
  ambiente: Ambiente;
  status: ViagemStatus;
  operacaoLabel: string;
  origemLabel: string;
  destinoLabel: string;
  pesoBrutoKg: number;
  valorMercadorias: number;
  valorPrestacao: number;
  nfeIds: string[];
  nfeChavesCount: number;
  cteId?: string;
  mdfeId?: string;
  ciotId?: string;
  pedidoRef?: string;
  updatedAt: string;
}

export interface CatalogEntry {
  id: string;
  doc: 'CT-e' | 'MDF-e' | 'CIOT' | 'DPS' | 'NF-e';
  schemaRef: string;
  path: string;
  tag: string;
  grupo: string;
  tipo: string;
  ocorrencia: string;
  obrigatoriedade: 'Obrigatório' | 'Condicional' | 'Opcional' | 'Gerado pelo sistema';
  regra?: string;
  descricao: string;
}

export interface DiagnosticLog {
  id: string;
  timestamp: string;
  operation: string;
  documentoId: string;
  docKind: DocKind;
  attemptKey?: string;
  payloadSummary: string;
  responseCode?: string;
  responseMessage?: string;
}

export interface AcceptanceCaseResult {
  caseNumber: string;
  title: string;
  docKind: DocKind;
  ruleRefs: string[];
  perfilFiscal: string;
  rulePackVersion: string;
  entrada: string;
  mensagemApresentada: string;
  evidencia: string;
  passed: boolean;
}
