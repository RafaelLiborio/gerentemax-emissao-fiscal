/**
 * Exact scaled integer arithmetic helpers to prevent IEEE-754 cent drift.
 * Supports up to 4 decimals on qCom and 10 decimals on vUnCom (NF-e MOC 7.0).
 */

const SCALE_HIGH = 10n ** 10n; // 10 decimal places for unit prices
const SCALE_QTY = 10n ** 4n;   // 4 decimal places for quantities

export function parseScaled(value: string | number, decimals: number): bigint {
  const raw = String(value ?? '0').trim().replace(/\s/g, '');
  if (!raw) return 0n;
  // Support Brazilian comma format or dot format cleanly
  let normalized = raw;
  if (raw.includes(',') && raw.includes('.')) {
    normalized = raw.replace(/\./g, '').replace(',', '.');
  } else if (raw.includes(',')) {
    normalized = raw.replace(',', '.');
  }
  const negative = normalized.startsWith('-');
  const unsigned = negative ? normalized.slice(1) : normalized;
  const [intPart = '0', fracPart = ''] = unsigned.split('.');
  const cleanInt = intPart.replace(/\D/g, '') || '0';
  const cleanFrac = fracPart.replace(/\D/g, '');
  const padded = (cleanFrac + '0'.repeat(decimals)).slice(0, decimals);
  const res = BigInt(cleanInt) * 10n ** BigInt(decimals) + BigInt(padded || '0');
  return negative ? -res : res;
}

export function roundDivBigInt(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) return 0n;
  const sign = (numerator < 0n) !== (denominator < 0n) ? -1n : 1n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const q = n / d;
  const r = n % d;
  // Half-up rounding
  const rounded = r * 2n >= d ? q + 1n : q;
  return sign * rounded;
}

export function toCents(value: number | string): number {
  const scaled = parseScaled(value, 4);
  return Number(roundDivBigInt(scaled, 100n));
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function countDecimalPlaces(value: string | number): number {
  const s = String(value ?? '').trim().replace(',', '.');
  const idx = s.indexOf('.');
  if (idx === -1) return 0;
  return s.slice(idx + 1).replace(/0+$/, '').length;
}

/**
 * Computes commercial subtotal using exact integer scaling:
 * vProd = round(qCom (4 dec) * vUnCom (10 dec), 2 dec)
 * subtotal = vProd - vDesc
 * Example: 2.5 * 19.90 = 49.75; minus 2.00 = 47.75.
 */
export function calcItemSubtotal(
  qCom: string | number,
  vUnCom: string | number,
  vDesc: number | string = 0
): { vProd: number; vProdCents: number; vDescCents: number; subtotal: number; subtotalCents: number } {
  const q = parseScaled(qCom, 4); // * 10^4
  const u = parseScaled(vUnCom, 10); // * 10^10
  // q * u is * 10^14; to convert to cents (* 10^2), divide by 10^12
  const vProdCents = Number(roundDivBigInt(q * u, 10n ** 12n));
  const vDescCents = toCents(vDesc);
  const subtotalCents = vProdCents - vDescCents;
  return {
    vProd: fromCents(vProdCents),
    vProdCents,
    vDescCents,
    subtotal: fromCents(subtotalCents),
    subtotalCents,
  };
}

/**
 * Deterministic cent-exact allocation across weighted items (Case 12).
 * Allocates integer floor shares first, then assigns remaining pennies
 * to the last items so equal weights [1,1,1] splitting 100 cents give [33, 33, 34].
 */
export function ratearCentavos(totalCents: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  const totalInt = Math.round(totalCents);
  const safeWeights = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const weightSum = safeWeights.reduce((a, b) => a + b, 0);
  if (weightSum === 0) {
    // Fall back to equal weights if all zero
    return ratearCentavos(totalInt, weights.map(() => 1));
  }
  const scaledTotal = BigInt(totalInt);
  // Use micro-scaled weights for deterministic integer division
  const microWeights = safeWeights.map((w) => parseScaled(w, 6));
  const microSum = microWeights.reduce((a, b) => a + b, 0n);

  const shares = microWeights.map((mw) => Number((scaledTotal * mw) / microSum));
  let remainder = totalInt - shares.reduce((a, b) => a + b, 0);

  // Assign leftover cents from last positive-weight item backwards
  // so 100 cents across 3 equal items becomes [33, 33, 34] (PDF Case 12)
  let idx = shares.length - 1;
  while (remainder > 0 && idx >= 0) {
    if (safeWeights[idx] > 0) {
      shares[idx] += 1;
      remainder -= 1;
    }
    idx -= 1;
    if (idx < 0 && remainder > 0) idx = shares.length - 1;
  }
  return shares;
}

export function formatBRL(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatNumber(value: number, maxDecimals = 2): string {
  const num = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: maxDecimals === 0 ? 0 : Math.min(2, maxDecimals),
    maximumFractionDigits: maxDecimals,
  }).format(num);
}

export function ensurePositiveQtyUnits(): { high: bigint; qty: bigint } {
  return { high: SCALE_HIGH, qty: SCALE_QTY };
}
