import type { Filial, MunicipioInfo } from './types.ts';
import { computeCNPJWithDV } from './validators/format.ts';

export const RULE_PACK_VERSION = '2026.12.29-v1.0';

export const CNPJ_FILIAL_BA = computeCNPJWithDV('123456780001');
export const CNPJ_FILIAL_GO = computeCNPJWithDV('123456780002');
export const CNPJ_FILIAL_SP = computeCNPJWithDV('123456780003');
export const CNPJ_ALPHA_DEMO = computeCNPJWithDV('12ABC3450001');

export const CNPJ_CLIENTE_BARREIRAS = computeCNPJWithDV('234567890001');
export const CNPJ_CLIENTE_LEM = computeCNPJWithDV('345678900001');
export const CNPJ_TRANSPORTADORA = computeCNPJWithDV('456789010001');
export const CNPJ_TOMADOR_GO = computeCNPJWithDV('567890120001');

export const FILIAIS: Filial[] = [
  {
    id: 'filial-ba',
    codigo: 'BA-01',
    nome: 'Filial BA — Luís Eduardo Magalhães',
    razaoSocial: 'Oeste Grãos e Logística Ltda',
    cnpj: CNPJ_FILIAL_BA,
    ie: '098451234',
    im: '445012',
    crt: '3',
    uf: 'BA',
    cMun: '2919553',
    xMun: 'Luís Eduardo Magalhães',
    cep: '47850000',
    endereco: 'Rodovia BR-242, Km 885, Distrito Industrial',
    rntrc: '00481920',
    credenciado: true,
    certificadoValido: true,
    certificadoValidade: '2027-08-15',
    series: [
      { modelo: '55', ambiente: 'homologacao', serie: '901', ultimoNumero: 142 },
      { modelo: '55', ambiente: 'producao', serie: '001', ultimoNumero: 4821 },
      { modelo: '57', ambiente: 'homologacao', serie: '901', ultimoNumero: 88 },
      { modelo: '57', ambiente: 'producao', serie: '001', ultimoNumero: 1930 },
      { modelo: '58', ambiente: 'homologacao', serie: '901', ultimoNumero: 23 },
      { modelo: '58', ambiente: 'producao', serie: '001', ultimoNumero: 512 },
      { modelo: 'DPS', ambiente: 'homologacao', serie: '90', ultimoNumero: 14 },
      { modelo: 'DPS', ambiente: 'producao', serie: '01', ultimoNumero: 309 },
      { modelo: 'CIOT', ambiente: 'homologacao', serie: 'H', ultimoNumero: 18 },
      { modelo: 'CIOT', ambiente: 'producao', serie: 'P', ultimoNumero: 410 },
    ],
  },
  {
    id: 'filial-go',
    codigo: 'GO-01',
    nome: 'Filial GO — Rio Verde',
    razaoSocial: 'Oeste Grãos e Logística Ltda — Filial Goiás',
    cnpj: CNPJ_FILIAL_GO,
    ie: '104928173',
    im: '882104',
    crt: '3',
    uf: 'GO',
    cMun: '5218805',
    xMun: 'Rio Verde',
    cep: '75901000',
    endereco: 'Av. Presidente Vargas, 2140, Setor Industrial',
    rntrc: '00481921',
    credenciado: true,
    certificadoValido: true,
    certificadoValidade: '2027-10-02',
    series: [
      { modelo: '55', ambiente: 'homologacao', serie: '902', ultimoNumero: 41 },
      { modelo: '55', ambiente: 'producao', serie: '002', ultimoNumero: 1205 },
      { modelo: '57', ambiente: 'homologacao', serie: '902', ultimoNumero: 19 },
      { modelo: '57', ambiente: 'producao', serie: '002', ultimoNumero: 644 },
      { modelo: '58', ambiente: 'homologacao', serie: '902', ultimoNumero: 7 },
      { modelo: '58', ambiente: 'producao', serie: '002', ultimoNumero: 210 },
      { modelo: 'DPS', ambiente: 'homologacao', serie: '91', ultimoNumero: 9 },
      { modelo: 'DPS', ambiente: 'producao', serie: '02', ultimoNumero: 112 },
      { modelo: 'CIOT', ambiente: 'homologacao', serie: 'H', ultimoNumero: 5 },
      { modelo: 'CIOT', ambiente: 'producao', serie: 'P', ultimoNumero: 190 },
    ],
  },
  {
    id: 'filial-sp',
    codigo: 'SP-01',
    nome: 'Filial SP — Campinas',
    razaoSocial: 'Oeste Grãos e Logística Ltda — Filial Campinas',
    cnpj: CNPJ_FILIAL_SP,
    ie: '244891230115',
    im: '559012',
    crt: '3',
    uf: 'SP',
    cMun: '3509502',
    xMun: 'Campinas',
    cep: '13060000',
    endereco: 'Rua das Indústrias, 410, Jardim Santa Lúcia',
    rntrc: '00481922',
    credenciado: true,
    certificadoValido: true,
    certificadoValidade: '2027-06-30',
    series: [
      { modelo: '55', ambiente: 'homologacao', serie: '903', ultimoNumero: 12 },
      { modelo: '55', ambiente: 'producao', serie: '003', ultimoNumero: 390 },
      { modelo: '57', ambiente: 'homologacao', serie: '903', ultimoNumero: 6 },
      { modelo: '57', ambiente: 'producao', serie: '003', ultimoNumero: 128 },
      { modelo: '58', ambiente: 'homologacao', serie: '903', ultimoNumero: 4 },
      { modelo: '58', ambiente: 'producao', serie: '003', ultimoNumero: 71 },
      { modelo: 'DPS', ambiente: 'homologacao', serie: '92', ultimoNumero: 2 },
      { modelo: 'DPS', ambiente: 'producao', serie: '03', ultimoNumero: 88 },
      { modelo: 'CIOT', ambiente: 'homologacao', serie: 'H', ultimoNumero: 3 },
      { modelo: 'CIOT', ambiente: 'producao', serie: 'P', ultimoNumero: 64 },
    ],
  },
];

export const UF_CODES: Record<string, string> = {
  AC: '12', AL: '27', AM: '13', AP: '16', BA: '29', CE: '23', DF: '53',
  ES: '32', GO: '52', MA: '21', MG: '31', MS: '50', MT: '51', PA: '15',
  PB: '25', PE: '26', PI: '22', PR: '41', RJ: '33', RN: '24', RO: '11',
  RR: '14', RS: '43', SC: '42', SE: '28', SP: '35', TO: '17',
};

export const MUNICIPIOS: MunicipioInfo[] = [
  {
    cMun: '2919553',
    xMun: 'Luís Eduardo Magalhães',
    uf: 'BA',
    cepPrefix: '47850',
    cepExemplo: '47850000',
    nfseConfigurado: true,
    nfseVersao: '1.02',
    aliquotasIssPermitidas: [2, 3, 4, 5],
    cTribMunValidos: [
      { codigo: '161', descricao: 'Transporte municipal de cargas leves' },
      { codigo: '162', descricao: 'Entrega urbana e logística local' },
    ],
  },
  {
    cMun: '2903201',
    xMun: 'Barreiras',
    uf: 'BA',
    cepPrefix: '47800',
    cepExemplo: '47800000',
    nfseConfigurado: true,
    nfseVersao: '1.02',
    aliquotasIssPermitidas: [2, 3, 5],
    cTribMunValidos: [
      { codigo: '101', descricao: 'Transporte urbano de encomendas' },
      { codigo: '162', descricao: 'Coleta e entrega intramunicipal' },
    ],
  },
  {
    cMun: '2927408',
    xMun: 'Salvador',
    uf: 'BA',
    cepPrefix: '40000',
    cepExemplo: '40020000',
    nfseConfigurado: true,
    nfseVersao: '1.02',
    aliquotasIssPermitidas: [2, 3, 5],
    cTribMunValidos: [
      { codigo: '160', descricao: 'Transporte municipal de passageiros e carga' },
    ],
  },
  {
    cMun: '2911105',
    xMun: 'Formosa do Rio Preto',
    uf: 'BA',
    cepPrefix: '47990',
    cepExemplo: '47990000',
    nfseConfigurado: false, // Test municipal profile lock (p. 10)
  },
  {
    cMun: '5218805',
    xMun: 'Rio Verde',
    uf: 'GO',
    cepPrefix: '75901',
    cepExemplo: '75901000',
    nfseConfigurado: true,
    nfseVersao: '1.02',
    aliquotasIssPermitidas: [2, 3, 5],
    cTribMunValidos: [
      { codigo: '201', descricao: 'Frete urbano de apoio agrícola' },
    ],
  },
  {
    cMun: '5208707',
    xMun: 'Goiânia',
    uf: 'GO',
    cepPrefix: '74000',
    cepExemplo: '74010000',
    nfseConfigurado: true,
    nfseVersao: '1.02',
    aliquotasIssPermitidas: [2, 3, 5],
    cTribMunValidos: [
      { codigo: '161', descricao: 'Transporte municipal de carga geral' },
    ],
  },
  {
    cMun: '3509502',
    xMun: 'Campinas',
    uf: 'SP',
    cepPrefix: '13060',
    cepExemplo: '13060000',
    nfseConfigurado: true,
    nfseVersao: '1.02',
    aliquotasIssPermitidas: [2, 3, 5],
    cTribMunValidos: [
      { codigo: '301', descricao: 'Serviço logístico municipal' },
    ],
  },
  {
    cMun: '4302352',
    xMun: 'Bom Princípio',
    uf: 'RS',
    cepPrefix: '95765',
    cepExemplo: '95765000',
    nfseConfigurado: true,
    nfseVersao: '1.01',
    aliquotasIssPermitidas: [2, 3],
    cTribMunValidos: [
      { codigo: '110', descricao: 'Transporte rodoviário municipal' },
    ],
  },
];

export function findMunicipio(cMun: string): MunicipioInfo | undefined {
  return MUNICIPIOS.find((m) => m.cMun === cMun);
}

export function findFilial(id: string): Filial | undefined {
  return FILIAIS.find((f) => f.id === id);
}

export const CFOP_CTE = [
  { code: '5353', label: '5353 — Prestação de transporte a estabelecimento comercial (mesma UF)' },
  { code: '5352', label: '5352 — Prestação de transporte a estabelecimento industrial (mesma UF)' },
  { code: '5357', label: '5357 — Prestação de transporte a não contribuinte (mesma UF)' },
  { code: '6353', label: '6353 — Prestação de transporte interestadual (estab. comercial)' },
  { code: '6352', label: '6352 — Prestação de transporte interestadual (estab. industrial)' },
];

export const CFOP_NFE = [
  { code: '5102', label: '5102 — Venda de mercadoria adquirida (interna)' },
  { code: '5101', label: '5101 — Venda de produção do estabelecimento (interna)' },
  { code: '6102', label: '6102 — Venda de mercadoria adquirida (interestadual)' },
  { code: '5405', label: '5405 — Venda de mercadoria com ST (interna)' },
  { code: '5202', label: '5202 — Devolução de compra (interna)' },
];

export const MEIOS_PAGAMENTO_NFE = [
  { code: '01', label: '01 — Dinheiro' },
  { code: '03', label: '03 — Cartão de Crédito' },
  { code: '04', label: '04 — Cartão de Débito' },
  { code: '15', label: '15 — Boleto Bancário' },
  { code: '17', label: '17 — Pagamento Instantâneo (PIX)' },
  { code: '90', label: '90 — Sem pagamento' },
  { code: '99', label: '99 — Outros' },
];

export const CST_ICMS_LIST = [
  { code: '00', label: '00 — Tributada integralmente' },
  { code: '20', label: '20 — Com redução de base de cálculo' },
  { code: '40', label: '40 — Isenta' },
  { code: '60', label: '60 — ICMS cobrado anteriormente por ST' },
  { code: '102', label: '102 — CSOSN Simples sem crédito' },
  { code: '500', label: '500 — CSOSN ICMS cobrado por ST' },
];

export const IBSCBS_CLASSTRIB = [
  { code: '000001', label: '000001 — Tributação integral IBS/CBS (NT 2025.002 v1.62)' },
  { code: '200003', label: '200003 — Alíquota reduzida alimentos/insumos agrícolas' },
  { code: '400001', label: '400001 — Isenção / não incidência' },
];

export const TIPOS_CARGA_MDFE = [
  { code: '01', label: '01 — Granel sólido' },
  { code: '02', label: '02 — Granel líquido' },
  { code: '03', label: '03 — Frigorificada' },
  { code: '04', label: '04 — Conteinerizada' },
  { code: '05', label: '05 — Carga geral' },
  { code: '06', label: '06 — Neogranel' },
  { code: '07', label: '07 — Perigosa (granel sólido)' },
];

export const TIPOS_RODADO = [
  { code: '01', label: '01 — Truck' },
  { code: '02', label: '02 — Toco' },
  { code: '03', label: '03 — Cavalo mecânico' },
  { code: '04', label: '04 — VAN' },
  { code: '05', label: '05 — Utilitário' },
  { code: '06', label: '06 — Outros' },
];

export const TIPOS_CARROCERIA = [
  { code: '00', label: '00 — Não aplicável' },
  { code: '01', label: '01 — Aberta' },
  { code: '02', label: '02 — Fechada / Baú' },
  { code: '03', label: '03 — Graneleira' },
  { code: '04', label: '04 — Porta contêiner' },
  { code: '05', label: '05 — Sider' },
];

/**
 * Simplified reference calculator for ANTT Minimum Freight Floor (Lotação).
 * Clearly marked as reference table for simulation (not official binding quote).
 */
export function calcPisoMinimoReferencia(params: {
  tipoCargaAntt: 'CARGA_GERAL' | 'GRANEL_SOLIDO' | 'GRANEL_LIQUIDO' | 'FRIGORIFICADA' | 'PERIGOSA';
  eixos: number;
  distanciaKm: number;
  altoDesempenho: boolean;
  retornoVazio: boolean;
}): number {
  const ccdByType: Record<string, number> = {
    CARGA_GERAL: 4.15,
    GRANEL_SOLIDO: 4.35,
    GRANEL_LIQUIDO: 4.75,
    FRIGORIFICADA: 5.2,
    PERIGOSA: 5.65,
  };
  const ccByType: Record<string, number> = {
    CARGA_GERAL: 340,
    GRANEL_SOLIDO: 360,
    GRANEL_LIQUIDO: 410,
    FRIGORIFICADA: 480,
    PERIGOSA: 510,
  };
  const eixosFactor = Math.max(2, params.eixos) / 3;
  const ccd = (ccdByType[params.tipoCargaAntt] ?? 4.15) * eixosFactor * (params.altoDesempenho ? 1.08 : 1);
  const cc = ccByType[params.tipoCargaAntt] ?? 340;
  const kmMult = params.retornoVazio ? 1.92 : 1;
  return Math.round((params.distanciaKm * ccd * kmMult + cc) * 100) / 100;
}

export const SCHEMA_COUNTS = {
  'CT-e': 521,
  'MDF-e': 273,
  CIOT: 57,
  DPS: 324,
  'NF-e': 1145,
  total: 2320,
} as const;
