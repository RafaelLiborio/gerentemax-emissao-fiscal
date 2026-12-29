import type { Ambiente, CTeDocRef } from '../types.ts';

export function onlyDigits(value: string): string {
  return String(value ?? '').replace(/\D/g, '');
}

export function cleanAlphaNum(value: string): string {
  return String(value ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');
}

export function isValidCPF(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i += 1) {
      sum += Number(digits[i]) * (len + 1 - i);
    }
    const mod = (sum * 10) % 11;
    return mod === 10 ? 0 : mod;
  };
  return calc(9) === Number(digits[9]) && calc(10) === Number(digits[10]);
}

/**
 * Supports both classic numeric CNPJ and IN RFB 2229/2024 alphanumeric CNPJ.
 * Each character in positions 0..11 is mapped by ASCII code - 48 ('0'->0 .. '9'->9, 'A'->17 .. 'Z'->42).
 * Positions 12..13 are strictly numeric check digits computed with Mod-11.
 */
export function isValidCNPJ(raw: string): boolean {
  const clean = cleanAlphaNum(raw);
  if (clean.length !== 14) return false;
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(clean)) return false;
  if (/^(\d)\1{13}$/.test(clean)) return false;

  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const charVal = (ch: string) => ch.charCodeAt(0) - 48;

  const dv = (weights: number[]) => {
    let sum = 0;
    for (let i = 0; i < weights.length; i += 1) {
      sum += charVal(clean[i]) * weights[i];
    }
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };

  return dv(weights1) === Number(clean[12]) && dv(weights2) === Number(clean[13]);
}

export function computeCNPJWithDV(base12: string): string {
  const clean = cleanAlphaNum(base12).padStart(12, '0').slice(0, 12);
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const charVal = (ch: string) => ch.charCodeAt(0) - 48;

  const calcDV = (str: string, weights: number[]) => {
    let sum = 0;
    for (let i = 0; i < weights.length; i += 1) {
      sum += charVal(str[i]) * weights[i];
    }
    const mod = sum % 11;
    return String(mod < 2 ? 0 : 11 - mod);
  };

  const d1 = calcDV(clean, weights1);
  const d2 = calcDV(clean + d1, weights2);
  return clean + d1 + d2;
}

export function isValidCpfOrCnpj(raw: string): boolean {
  const clean = cleanAlphaNum(raw);
  if (clean.length === 11 && /^\d+$/.test(clean)) return isValidCPF(clean);
  if (clean.length === 14) return isValidCNPJ(clean);
  return false;
}

/**
 * State-level IE profile validation (length + non-blank numeric check).
 */
const IE_LENGTHS_BY_UF: Record<string, number[]> = {
  AC: [13],
  AL: [9],
  AP: [9],
  AM: [9],
  BA: [8, 9],
  CE: [9],
  DF: [13],
  ES: [9],
  GO: [9],
  MA: [9],
  MT: [11],
  MS: [9],
  MG: [13],
  PA: [9],
  PB: [9],
  PR: [10],
  PE: [9, 14],
  PI: [9],
  RJ: [8],
  RN: [9, 10],
  RS: [10],
  RO: [9, 14],
  RR: [9],
  SC: [9],
  SP: [12],
  SE: [9],
  TO: [9, 11],
};

export function isValidIEByUF(ie: string | undefined, uf: string): boolean {
  if (!ie) return false;
  const trimmed = ie.trim().toUpperCase();
  if (!trimmed || trimmed === 'ISENTO') return false;
  const digits = onlyDigits(trimmed);
  const expected = IE_LENGTHS_BY_UF[uf.toUpperCase()];
  if (!expected) return digits.length >= 8 && digits.length <= 14;
  return expected.includes(digits.length);
}

/**
 * Mod-11 check digit for 43-digit access key prefix (supports alphanumeric emitter CNPJ).
 */
export function computeAccessKeyDV(key43: string): string {
  const clean = cleanAlphaNum(key43);
  if (clean.length !== 43) return '0';
  let weight = 2;
  let sum = 0;
  for (let i = 42; i >= 0; i -= 1) {
    const val = clean[i].charCodeAt(0) - 48;
    sum += val * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const mod = sum % 11;
  const dv = mod < 2 ? 0 : 11 - mod;
  return String(dv);
}

export interface ParsedAccessKey {
  validFormat: boolean;
  validDV: boolean;
  cUF: string;
  aamm: string;
  cnpjEmit: string;
  modelo: string;
  serie: string;
  numero: string;
  tpEmis: string;
  cNF: string;
  cDV: string;
  expectedDV: string;
}

export function parseAccessKey(raw: string): ParsedAccessKey {
  const clean = cleanAlphaNum(raw);
  const validFormat = clean.length === 44 && /^\d{6}[0-9A-Z]{14}\d{24}$/.test(clean);
  if (!validFormat) {
    return {
      validFormat: false,
      validDV: false,
      cUF: '',
      aamm: '',
      cnpjEmit: '',
      modelo: '',
      serie: '',
      numero: '',
      tpEmis: '',
      cNF: '',
      cDV: '',
      expectedDV: '',
    };
  }
  const prefix = clean.slice(0, 43);
  const expectedDV = computeAccessKeyDV(prefix);
  const cDV = clean[43];
  return {
    validFormat: true,
    validDV: expectedDV === cDV,
    cUF: clean.slice(0, 2),
    aamm: clean.slice(2, 6),
    cnpjEmit: clean.slice(6, 20),
    modelo: clean.slice(20, 22),
    serie: clean.slice(22, 25),
    numero: clean.slice(25, 34),
    tpEmis: clean.slice(34, 35),
    cNF: clean.slice(35, 43),
    cDV,
    expectedDV,
  };
}

export function buildAccessKey(params: {
  cUF: string;
  aamm: string;
  cnpjEmit: string;
  modelo: '55' | '57' | '58';
  serie: string;
  numero: string;
  tpEmis?: string;
  cNF?: string;
}): string {
  const cUF = onlyDigits(params.cUF).padStart(2, '0').slice(0, 2);
  const aamm = onlyDigits(params.aamm).padStart(4, '0').slice(0, 4);
  const cnpj = cleanAlphaNum(params.cnpjEmit).padStart(14, '0').slice(0, 14);
  const modelo = onlyDigits(params.modelo).padStart(2, '0').slice(0, 2);
  const serie = onlyDigits(params.serie).padStart(3, '0').slice(0, 3);
  const numero = onlyDigits(params.numero).padStart(9, '0').slice(0, 9);
  const tpEmis = onlyDigits(params.tpEmis ?? '1').padStart(1, '0').slice(0, 1);
  const cNF = onlyDigits(params.cNF ?? '00123456').padStart(8, '0').slice(0, 8);
  const key43 = `${cUF}${aamm}${cnpj}${modelo}${serie}${numero}${tpEmis}${cNF}`;
  return `${key43}${computeAccessKeyDV(key43)}`;
}

export function formatDocId(raw: string): string {
  const clean = cleanAlphaNum(raw);
  if (clean.length === 11 && /^\d+$/.test(clean)) {
    return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  if (clean.length === 14) {
    return clean.replace(/([0-9A-Z]{2})([0-9A-Z]{3})([0-9A-Z]{3})([0-9A-Z]{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  return raw;
}

/**
 * Lightweight browser-safe XML tag extractor (works in both Node and Browser without DOMParser).
 */
function extractTagValue(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'i');
  const match = xml.match(re);
  return match ? match[1].trim() : '';
}

function extractBlock(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const match = xml.match(re);
  return match ? match[1] : '';
}

export function parseNFeXml(xmlText: string, expectedAmbiente: Ambiente): {
  ok: boolean;
  ref?: CTeDocRef;
  error?: string;
} {
  if (!xmlText || !xmlText.includes('<infNFe')) {
    return { ok: false, error: 'Arquivo XML não contém o bloco <infNFe>.' };
  }
  const idMatch = xmlText.match(/Id="NFe([0-9A-Z]{44})"/i);
  const chTag = extractTagValue(xmlText, 'chNFe');
  const chave = (idMatch?.[1] || chTag || '').toUpperCase();
  const parsed = parseAccessKey(chave);

  if (!parsed.validFormat) {
    return { ok: false, error: `Chave de acesso inválida ou ausente no XML (${chave || 'vazia'}).` };
  }

  const tpAmb = extractTagValue(xmlText, 'tpAmb');
  const ambiente: Ambiente = tpAmb === '1' ? 'producao' : 'homologacao';
  const emitBlock = extractBlock(xmlText, 'emit');
  const destBlock = extractBlock(xmlText, 'dest');
  const totalBlock = extractBlock(xmlText, 'ICMSTot');
  const volBlock = extractBlock(xmlText, 'vol');

  const emitDoc = extractTagValue(emitBlock, 'CNPJ') || extractTagValue(emitBlock, 'CPF');
  const emitNome = extractTagValue(emitBlock, 'xNome');
  const destDoc = extractTagValue(destBlock, 'CNPJ') || extractTagValue(destBlock, 'CPF');
  const destNome = extractTagValue(destBlock, 'xNome');
  const vNF = Number(extractTagValue(totalBlock, 'vNF') || '0');
  const pesoB = Number(extractTagValue(volBlock, 'pesoB') || '0');

  const divergencias: string[] = [];
  if (!parsed.validDV) {
    divergencias.push(`Dígito verificador da chave diverge (esperado ${parsed.expectedDV}, recebido ${parsed.cDV}).`);
  }
  if (parsed.modelo !== '55') {
    divergencias.push(`Modelo ${parsed.modelo} não corresponde a NF-e (55).`);
  }
  if (ambiente !== expectedAmbiente) {
    divergencias.push(
      `Ambiente do XML (${ambiente === 'producao' ? 'Produção' : 'Simulação'}) difere do ambiente ativo.`
    );
  }

  return {
    ok: true,
    ref: {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      chave,
      tipo: 'nfe',
      origem: 'xml',
      ambiente,
      modelo: parsed.modelo,
      emitenteDoc: emitDoc,
      emitenteNome: emitNome,
      destinatarioDoc: destDoc,
      destinatarioNome: destNome,
      pesoKg: pesoB || 0,
      valorCarga: vNF || 0,
      divergencias,
      importStatus: divergencias.length > 0 ? 'Importada com alertas' : 'Importada com sucesso',
    },
  };
}

export function generateSyntheticNFeXml(params: {
  chave: string;
  ambiente: Ambiente;
  emitenteDoc: string;
  emitenteNome: string;
  destinatarioDoc: string;
  destinatarioNome: string;
  vNF: number;
  pesoB: number;
  xProd: string;
}): string {
  const tpAmb = params.ambiente === 'producao' ? '1' : '2';
  return `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe>
    <infNFe Id="NFe${params.chave}" versao="4.00">
      <ide>
        <mod>55</mod>
        <tpAmb>${tpAmb}</tpAmb>
        <natOp>Venda de mercadoria</natOp>
      </ide>
      <emit>
        <CNPJ>${cleanAlphaNum(params.emitenteDoc)}</CNPJ>
        <xNome>${params.emitenteNome}</xNome>
      </emit>
      <dest>
        <CNPJ>${cleanAlphaNum(params.destinatarioDoc)}</CNPJ>
        <xNome>${params.destinatarioNome}</xNome>
      </dest>
      <det nItem="1">
        <prod>
          <xProd>${params.xProd}</xProd>
          <vProd>${params.vNF.toFixed(2)}</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vNF>${params.vNF.toFixed(2)}</vNF>
        </ICMSTot>
      </total>
      <transp>
        <vol>
          <pesoB>${params.pesoB.toFixed(3)}</pesoB>
        </vol>
      </transp>
    </infNFe>
  </NFe>
</nfeProc>`;
}

export function formatMaskSensitive(text: string): string {
  if (!text) return '';
  if (text.length <= 4) return '****';
  return `${'*'.repeat(Math.max(2, text.length - 4))}${text.slice(-4)}`;
}
