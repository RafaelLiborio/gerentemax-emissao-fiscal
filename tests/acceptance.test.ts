import { describe, expect, it } from 'vitest';
import { calcItemSubtotal, ratearCentavos } from '../src/engine/money.ts';
import {
  buildAccessKey,
  computeCNPJWithDV,
  isValidCNPJ,
  isValidCPF,
  isValidIEByUF,
  parseAccessKey,
} from '../src/engine/validators/format.ts';
import { validateCTe } from '../src/engine/validators/cte.ts';
import { maskSensitiveLog } from '../src/engine/payloads.ts';
import { runAllAcceptanceCases } from '../src/engine/acceptanceRunner.ts';
import { createSeedData } from '../src/engine/seed.ts';
import type { CTeDraft } from '../src/engine/types.ts';

describe('Precisão decimal e rateio de centavos', () => {
  it('calcula 2,5 * 19,90 = 49,75 e com desconto de 2,00 = 47,75 (PDF p. 11)', () => {
    const res = calcItemSubtotal('2.5000', '19.9000000000', 2);
    expect(res.vProd).toBe(49.75);
    expect(res.subtotal).toBe(47.75);
  });

  it('rateia R$ 1,00 entre três itens iguais em 0,33 / 0,33 / 0,34 (Caso 12)', () => {
    expect(ratearCentavos(100, [1, 1, 1])).toEqual([33, 33, 34]);
  });
});

describe('Validadores de formato (Camada 2)', () => {
  it('valida CPF oficial Mod-11', () => {
    expect(isValidCPF('52998224725')).toBe(true);
    expect(isValidCPF('11111111111')).toBe(false);
    expect(isValidCPF('52998224726')).toBe(false);
  });

  it('valida CNPJ numérico e alfanumérico (IN RFB 2229/2024)', () => {
    const numeric = computeCNPJWithDV('123456780001');
    const alpha = computeCNPJWithDV('12ABC3450001');
    expect(isValidCNPJ(numeric)).toBe(true);
    expect(isValidCNPJ(alpha)).toBe(true);
    expect(isValidCNPJ(alpha.slice(0, 13) + ((Number(alpha[13]) + 1) % 10))).toBe(false);
  });

  it('valida IE por perfil da UF e rejeita ISENTO para contribuinte', () => {
    expect(isValidIEByUF('098451234', 'BA')).toBe(true);
    expect(isValidIEByUF('ISENTO', 'BA')).toBe(false);
    expect(isValidIEByUF('1234', 'SP')).toBe(false);
  });

  it('gera e valida chave de 44 posições com DV Mod-11', () => {
    const key = buildAccessKey({
      cUF: '29',
      aamm: '2612',
      cnpjEmit: computeCNPJWithDV('12ABC3450001'),
      modelo: '55',
      serie: '901',
      numero: '142',
    });
    const parsed = parseAccessKey(key);
    expect(parsed.validFormat).toBe(true);
    expect(parsed.validDV).toBe(true);
    expect(parsed.modelo).toBe('55');
  });
});

describe('Regra CT-e G048 / 531 e mascaramento de logs', () => {
  it('bloqueia vRec > vTPrest indicando excesso exato de R$ 100,00 sem reduzir automaticamente (PDF p. 7)', () => {
    const { docs } = createSeedData();
    const cte = structuredClone(docs.find((d) => d.id === 'cte-v024') as CTeDraft);
    cte.vTPrest = 2400;
    cte.vRec = 2500;
    const v = validateCTe(cte);
    const issue = v.issues.find((i) => i.ruleCode === 'G048' && i.sefazCode === '531');
    expect(v.valid).toBe(false);
    expect(issue?.message).toContain('100,00');
    expect(cte.vRec).toBe(2500);
  });

  it('mascara dados bancários e chaves Pix nos logs de diagnóstico (PDF p. 9)', () => {
    const raw = {
      InfPagamento: {
        ChavePix: 'financeiro@rotaoeste.com.br',
        IdentificadorPix: 'PIX-SECRET-9988',
        Conta: '45890-7',
      },
    };
    const masked = JSON.stringify(maskSensitiveLog(raw));
    expect(masked).not.toContain('financeiro@rotaoeste.com.br');
    expect(masked).not.toContain('PIX-SECRET-9988');
    expect(masked).not.toContain('45890-7');
    expect(masked).toContain('MASCARADO');
  });
});

describe('Todos os 14 casos de aceite do protótipo (PDF p. 13)', () => {
  const results = runAllAcceptanceCases();
  it('executa exatamente 14 cenários', () => {
    expect(results).toHaveLength(14);
  });

  for (const res of results) {
    it(`Caso ${res.caseNumber}: ${res.title}`, () => {
      expect(res.passed, res.mensagemApresentada).toBe(true);
    });
  }
});
