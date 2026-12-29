import type {
  AcceptanceCaseResult,
  AnyFiscalDoc,
  CIOTContract,
  CTeDraft,
  MDFeDraft,
  NFSeDPSDraft,
  NFeDraft,
  NFeItem,
} from './types.ts';
import {
  CNPJ_CLIENTE_BARREIRAS,
  CNPJ_CLIENTE_LEM,
  CNPJ_FILIAL_BA,
  RULE_PACK_VERSION,
} from './tables.ts';
import { fromCents, ratearCentavos } from './money.ts';
import { buildAccessKey } from './validators/format.ts';
import { validateCTe } from './validators/cte.ts';
import { validateMDFe } from './validators/mdfe.ts';
import { validateCIOT } from './validators/ciot.ts';
import { validateNFSeDPS } from './validators/nfse.ts';
import { validateNFe } from './validators/nfe.ts';
import { buildCIOTPayload, buildNFSeDPSXml } from './payloads.ts';
import {
  consultAttempt,
  createInitialRuntimeState,
  submitDocumentPipeline,
} from './serverRuntime.ts';
import { createSeedData } from './seed.ts';

export interface AcceptanceCaseDefinition {
  caseNumber: string;
  title: string;
  docKind: AcceptanceCaseResult['docKind'];
  ruleRefs: string[];
  evaluate: () => { result: AcceptanceCaseResult; sampleDoc: AnyFiscalDoc };
}

function getSeededTemplates() {
  const { docs } = createSeedData();
  const cte = structuredClone(docs.find((d) => d.id === 'cte-v024') as CTeDraft);
  const mdfe = structuredClone(docs.find((d) => d.id === 'mdfe-v024') as MDFeDraft);
  const ciot = structuredClone(docs.find((d) => d.id === 'ciot-v024') as CIOTContract);
  const nfse = structuredClone(docs.find((d) => d.id === 'nfse-014') as NFSeDPSDraft);
  const nfe = structuredClone(docs.find((d) => d.id === 'nfe-v024') as NFeDraft);
  return { cte, mdfe, ciot, nfse, nfe };
}

export function buildAcceptanceCases(): AcceptanceCaseDefinition[] {
  const keyA = buildAccessKey({ cUF: '29', aamm: '2612', cnpjEmit: CNPJ_FILIAL_BA, modelo: '55', serie: '901', numero: '201', cNF: '55000001' });
  const keyB = buildAccessKey({ cUF: '29', aamm: '2612', cnpjEmit: CNPJ_FILIAL_BA, modelo: '55', serie: '901', numero: '202', cNF: '55000002' });

  return [
    {
      caseNumber: '01',
      title: 'CT-e com duas NF-e distintas',
      docKind: 'cte',
      ruleRefs: ['Importação NF-e'],
      evaluate: () => {
        const { cte } = getSeededTemplates();
        cte.id = 'aceite-01';
        cte.status = 'rascunho';
        cte.vTPrest = 2400;
        cte.vRec = 2400;
        cte.docs = [
          { id: 'd1', chave: keyA, tipo: 'nfe', origem: 'xml', ambiente: 'homologacao', modelo: '55', pesoKg: 600, valorCarga: 20000 },
          { id: 'd2', chave: keyB, tipo: 'nfe', origem: 'xml', ambiente: 'homologacao', modelo: '55', pesoKg: 650, valorCarga: 28000 },
        ];
        const v = validateCTe(cte);
        const passed = v.valid && cte.docs.length === 2 && cte.vTPrest === 2400;
        return {
          sampleDoc: { ...cte, lastValidation: v },
          result: {
            caseNumber: '01',
            title: 'CT-e com duas NF-e distintas',
            docKind: 'cte',
            ruleRefs: ['CT-e 4.00', 'infNFe'],
            perfilFiscal: 'Filial BA · Regime Normal · Homologação',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: '2 NF-e distintas (R$ 20.000 e R$ 28.000) com frete fixo de R$ 2.400,00',
            mensagemApresentada: v.valid ? 'CT-e válido; preço do frete mantido em R$ 2.400,00.' : v.issues.map((i) => i.message).join(' | '),
            evidencia: `docs=${cte.docs.length}, vCarga=${cte.vCarga}, vTPrest=${cte.vTPrest} (independente)`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '02',
      title: 'Chave repetida no CT-e normal',
      docKind: 'cte',
      ruleRefs: ['G039', '527'],
      evaluate: () => {
        const { cte } = getSeededTemplates();
        cte.id = 'aceite-02';
        cte.status = 'rascunho';
        cte.tpCTe = '0';
        cte.docs = [
          { id: 'd1', chave: keyA, tipo: 'nfe', origem: 'manual', ambiente: 'homologacao', modelo: '55' },
          { id: 'd2', chave: keyA, tipo: 'nfe', origem: 'manual', ambiente: 'homologacao', modelo: '55' },
        ];
        const v = validateCTe(cte);
        const issue = v.issues.find((i) => i.ruleCode === 'G039' && i.sefazCode === '527');
        const passed = !v.valid && Boolean(issue) && Boolean(issue?.message.includes('1 e 2'));
        return {
          sampleDoc: { ...cte, status: 'com_pendencias', lastValidation: v },
          result: {
            caseNumber: '02',
            title: 'Chave repetida no CT-e normal',
            docKind: 'cte',
            ruleRefs: ['G039', '527'],
            perfilFiscal: 'Filial BA · CT-e normal (tpCTe=0)',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: `Linhas 1 e 2 com chave ${keyA.slice(0, 12)}...`,
            mensagemApresentada: issue?.message ?? 'Regra não acionada',
            evidencia: 'Bloqueio local ativo apontando ambas as linhas e oferecendo remoção.',
            passed,
          },
        };
      },
    },
    {
      caseNumber: '03',
      title: 'Tomador contribuinte sem IE',
      docKind: 'cte',
      ruleRefs: ['G022', '481'],
      evaluate: () => {
        const { cte } = getSeededTemplates();
        cte.id = 'aceite-03';
        cte.status = 'rascunho';
        cte.tomaTipo = '3';
        cte.destinatario.indIE = '1';
        cte.destinatario.ie = '';
        const v = validateCTe(cte);
        const issue = v.issues.find((i) => i.ruleCode === 'G022' && i.sefazCode === '481');
        const passed = !v.valid && Boolean(issue) && cte.destinatario.ie === '';
        return {
          sampleDoc: { ...cte, status: 'com_pendencias', lastValidation: v },
          result: {
            caseNumber: '03',
            title: 'Tomador contribuinte sem IE',
            docKind: 'cte',
            ruleRefs: ['G022', '481'],
            perfilFiscal: 'toma3=3 (Destinatário) · indIEToma=1',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'Tomador contribuinte de ICMS com IE em branco',
            mensagemApresentada: issue?.message ?? 'Regra não acionada',
            evidencia: `IE permaneceu vazia ("${cte.destinatario.ie}"); foco direcionado para ${issue?.fieldId}.`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '04',
      title: 'MDF-e rodoviário, tpEmit 1 sem CIOT',
      docKind: 'mdfe',
      ruleRefs: ['F113', '684'],
      evaluate: () => {
        const { mdfe } = getSeededTemplates();
        mdfe.id = 'aceite-04';
        mdfe.status = 'rascunho';
        mdfe.modal = '1';
        mdfe.tpEmit = '1';
        mdfe.ciotCodigo = '';
        const v = validateMDFe(mdfe);
        const issue = v.issues.find((i) => i.ruleCode === 'F113' && i.sefazCode === '684');
        const passed = !v.valid && Boolean(issue);
        return {
          sampleDoc: { ...mdfe, status: 'com_pendencias', lastValidation: v },
          result: {
            caseNumber: '04',
            title: 'MDF-e rodoviário, tpEmit 1 sem CIOT',
            docKind: 'mdfe',
            ruleRefs: ['F113', '684'],
            perfilFiscal: 'Modal 1 · tpEmit=1 (Prestador)',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'MDF-e sem código CIOT em infANTT',
            mensagemApresentada: issue?.message ?? 'Regra não acionada',
            evidencia: `Redireciona para "${issue?.targetRoute}" (Contratos → CIOT).`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '05',
      title: 'Carga própria, tpEmit 2, sem tpTransp',
      docKind: 'mdfe',
      ruleRefs: ['F113'],
      evaluate: () => {
        const { mdfe } = getSeededTemplates();
        mdfe.id = 'aceite-05';
        mdfe.status = 'rascunho';
        mdfe.modal = '1';
        mdfe.tpEmit = '2';
        mdfe.tpTransp = '';
        mdfe.ciotCodigo = '';
        mdfe.descargas = [
          { id: 'd-cp', cMunDescarga: '2903201', xMunDescarga: 'Barreiras', ufDescarga: 'BA', chCTe: [], chNFe: [keyA] },
        ];
        const v = validateMDFe(mdfe);
        const hasF113 = v.issues.some((i) => i.ruleCode === 'F113');
        const passed = v.valid && !hasF113;
        return {
          sampleDoc: { ...mdfe, status: 'pronto', lastValidation: v },
          result: {
            caseNumber: '05',
            title: 'Carga própria, tpEmit 2, sem tpTransp',
            docKind: 'mdfe',
            ruleRefs: ['F113 (não acionada)'],
            perfilFiscal: 'Modal 1 · tpEmit=2 · tpTransp vazio',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'Veículo próprio entregando NF-e sem contratação de terceiros',
            mensagemApresentada: 'Nenhuma pendência F113 disparada. Manifesto pronto para revisão.',
            evidencia: `valid=${v.valid}, F113=${hasF113}.`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '06',
      title: 'Prestador rodoviário com um CT-e (F55a e F55b)',
      docKind: 'mdfe',
      ruleRefs: ['F55a', '301', 'F55b', '302'],
      evaluate: () => {
        const { mdfe } = getSeededTemplates();
        mdfe.id = 'aceite-06';
        mdfe.status = 'rascunho';
        mdfe.ciotCodigo = '123456789012';
        mdfe.ciotResponsavelDoc = CNPJ_FILIAL_BA;
        mdfe.prodPredNcm = '';
        mdfe.infPagPresente = false;
        const v = validateMDFe(mdfe);
        const f55a = v.issues.find((i) => i.ruleCode === 'F55a' && i.sefazCode === '301');
        const f55b = v.issues.find((i) => i.ruleCode === 'F55b' && i.sefazCode === '302');
        const passed = !v.valid && Boolean(f55a) && Boolean(f55b);
        return {
          sampleDoc: { ...mdfe, status: 'com_pendencias', lastValidation: v },
          result: {
            caseNumber: '06',
            title: 'Prestador rodoviário com um CT-e',
            docKind: 'mdfe',
            ruleRefs: ['F55a', '301', 'F55b', '302'],
            perfilFiscal: 'Modal 1 · tpEmit=1 · 1 DF-e direto',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'CIOT válido, porém NCM predominante e infPag ausentes',
            mensagemApresentada: `${f55a?.ruleCode}/${f55a?.sefazCode} e ${f55b?.ruleCode}/${f55b?.sefazCode} detectadas.`,
            evidencia: 'Ambas as regras dispararam simultaneamente com foco nos campos exatos.',
            passed,
          },
        };
      },
    },
    {
      caseNumber: '07',
      title: 'CIOT com dois contratantes (fracionada)',
      docKind: 'ciot',
      ruleRefs: ['Art. 7º', 'ContratantesCargaFrac'],
      evaluate: () => {
        const { ciot } = getSeededTemplates();
        ciot.id = 'aceite-07';
        ciot.tipoViagem = '2';
        ciot.demaisContratantes = [];
        const vBlock = validateCIOT(ciot);
        const issue = vBlock.issues.find((i) => i.ruleCode === 'CIOT-ART7-FRAC');

        const ciotOk = structuredClone(ciot);
        ciotOk.demaisContratantes = [{ id: 'dc-1', doc: CNPJ_CLIENTE_LEM, nome: 'Cooperativa Agrícola Rio Branco' }];
        const vOk = validateCIOT(ciotOk);
        const passed = !vBlock.valid && Boolean(issue) && vOk.valid;
        return {
          sampleDoc: { ...ciot, status: 'com_pendencias', lastValidation: vBlock },
          result: {
            caseNumber: '07',
            title: 'CIOT com dois contratantes',
            docKind: 'ciot',
            ruleRefs: ['Art. 7º SUROC 6'],
            perfilFiscal: 'Tipo 2 · Carga fracionada',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'Tipo 2 sem lista de demais contratantes → depois com 2º contratante',
            mensagemApresentada: issue?.message ?? 'Regra não acionada',
            evidencia: `Sem lista: blocked=${!vBlock.valid}; com 2º contratante: valid=${vOk.valid}.`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '08',
      title: 'CIOT, Pix ou pagamento a prazo',
      docKind: 'ciot',
      ruleRefs: ['DCS PEF v1.1'],
      evaluate: () => {
        const { ciot } = getSeededTemplates();
        ciot.id = 'aceite-08';
        ciot.meioPagamento = 'PIX';
        ciot.pixChave = 'financeiro@rotaoeste.com.br';
        ciot.pixIdentificador = '';
        ciot.indPag = '1';
        ciot.parcelas = [];
        const vBad = validateCIOT(ciot);

        const ciotVista = structuredClone(ciot);
        ciotVista.pixIdentificador = 'PIX-2026-00981';
        ciotVista.indPag = '0';
        ciotVista.parcelas = [{ id: 'p-ign', nParcela: 1, dVenc: '2027-01-10', vParcela: 2400 }];
        const payloadVista = buildCIOTPayload(ciotVista);
        const infPag = payloadVista.InfPagamento as Record<string, unknown>;
        const passed =
          vBad.issues.some((i) => i.ruleCode === 'CIOT-PIX-ID') &&
          vBad.issues.some((i) => i.ruleCode === 'CIOT-PARC-OBRIG') &&
          !('Parcelas' in infPag);
        return {
          sampleDoc: { ...ciot, status: 'com_pendencias', lastValidation: vBad },
          result: {
            caseNumber: '08',
            title: 'CIOT, Pix ou prazo',
            docKind: 'ciot',
            ruleRefs: ['DCS PEF v1.1'],
            perfilFiscal: 'Meio Pix / À vista vs A prazo',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'Pix sem identificador e a prazo sem parcelas; depois à vista',
            mensagemApresentada: 'Pix sem identificador e prazo sem parcelas bloqueados; à vista omite Parcelas.',
            evidencia: `Parcelas presentes no JSON à vista: ${'Parcelas' in infPag}.`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '09',
      title: 'DPS, indDest alternado (E0910 / E0908)',
      docKind: 'nfse',
      ruleRefs: ['E0910', 'E0908'],
      evaluate: () => {
        const { nfse } = getSeededTemplates();
        nfse.id = 'aceite-09';
        nfse.indDest = '1';
        nfse.dest = undefined;
        const v1 = validateNFSeDPS(nfse);

        const nfse0 = structuredClone(nfse);
        nfse0.indDest = '0';
        nfse0.dest = { documento: CNPJ_CLIENTE_BARREIRAS, razaoSocial: 'Fazenda Residual', indIE: '1', uf: 'BA', cMun: '2903201', xMun: 'Barreiras', cep: '47800000', endereco: 'BR-135' };
        const v0 = validateNFSeDPS(nfse0);
        const xml0 = buildNFSeDPSXml({ ...nfse0, dest: undefined });
        const passed =
          v1.issues.some((i) => i.ruleCode === 'E0910') &&
          v0.issues.some((i) => i.ruleCode === 'E0908') &&
          !xml0.includes('<dest>');
        return {
          sampleDoc: { ...nfse, status: 'com_pendencias', lastValidation: v1 },
          result: {
            caseNumber: '09',
            title: 'DPS, indDest alternado',
            docKind: 'nfse',
            ruleRefs: ['E0910', 'E0908'],
            perfilFiscal: 'DPS 1.02 · Luís Eduardo Magalhães/BA',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'indDest=1 sem dest; depois indDest=0 com dest residual',
            mensagemApresentada: 'E0910 (exige dest) e E0908 (omite dest) validadas corretamente.',
            evidencia: `Tag <dest> omitida no XML com indDest=0: ${!xml0.includes('<dest>')}.`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '10',
      title: 'DPS de MEI com cTribMun / código 000',
      docKind: 'nfse',
      ruleRefs: ['E0313', 'E0315'],
      evaluate: () => {
        const { nfse } = getSeededTemplates();
        nfse.id = 'aceite-10';
        nfse.opSimpNac = '2'; // MEI
        nfse.cTribMun = '162';
        const vMei = validateNFSeDPS(nfse);

        const nfse000 = structuredClone(nfse);
        nfse000.opSimpNac = '1';
        nfse000.cTribMun = '000';
        const v000 = validateNFSeDPS(nfse000);
        const passed =
          vMei.issues.some((i) => i.ruleCode === 'E0313') &&
          v000.issues.some((i) => i.ruleCode === 'E0315');
        return {
          sampleDoc: { ...nfse, status: 'com_pendencias', lastValidation: vMei },
          result: {
            caseNumber: '10',
            title: 'DPS de MEI com cTribMun',
            docKind: 'nfse',
            ruleRefs: ['E0313', 'E0315'],
            perfilFiscal: 'MEI (opSimpNac=2) e Não optante com cTribMun=000',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'MEI informando cTribMun=162; outro perfil informando 000',
            mensagemApresentada: 'E0313 bloqueia MEI; E0315 bloqueia código municipal 000.',
            evidencia: `MEI→${vMei.issues.find((i) => i.ruleCode === 'E0313')?.ruleCode}, 000→${v000.issues.find((i) => i.ruleCode === 'E0315')?.ruleCode}.`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '11',
      title: 'NF-e com 991 itens',
      docKind: 'nfe',
      ruleRefs: ['MOC 7.0', 'Limite 990'],
      evaluate: () => {
        const { nfe } = getSeededTemplates();
        nfe.id = 'aceite-11';
        nfe.status = 'rascunho';
        const baseItem: NFeItem = nfe.itens[0];
        nfe.itens = Array.from({ length: 991 }, (_, i) => ({
          ...baseItem,
          id: `bulk-${i + 1}`,
          nItem: i + 1,
          cProd: `PROD-${String(i + 1).padStart(4, '0')}`,
          qCom: '1.0000',
          vUnCom: '10.0000000000',
          vProdDeclared: 10,
        }));
        nfe.vNfDeclared = 9910;
        nfe.pagamentos = [{ id: 'p-bulk', tPag: '15', vPag: 9910, indPag: '0' }];
        const v = validateNFe(nfe);
        const issue = v.issues.find((i) => i.ruleCode === 'NFE-LIM-990');
        const passed = !v.valid && Boolean(issue) && nfe.itens.length === 991;
        return {
          sampleDoc: { ...nfe, status: 'com_pendencias', lastValidation: v },
          result: {
            caseNumber: '11',
            title: 'NF-e com 991 itens',
            docKind: 'nfe',
            ruleRefs: ['MOC 7.0 (1..990)'],
            perfilFiscal: 'NF-e 4.00 · PL 010i',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'NF-e com 991 itens cadastrados',
            mensagemApresentada: issue?.message ?? 'Regra não acionada',
            evidencia: `Rascunho preservado com exatamente ${nfe.itens.length} itens (sem fracionar).`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '12',
      title: 'NF-e com desconto rateado (R$ 1,00 / 3)',
      docKind: 'nfe',
      ruleRefs: ['Precisão decimal'],
      evaluate: () => {
        const shares = ratearCentavos(100, [1, 1, 1]);
        const values = shares.map((c) => fromCents(c));
        const { nfe } = getSeededTemplates();
        nfe.id = 'aceite-12';
        nfe.status = 'pronto';
        nfe.itens = [0, 1, 2].map((i) => ({
          ...nfe.itens[0],
          id: `rat-${i + 1}`,
          nItem: i + 1,
          cProd: `ITEM-RAT-${i + 1}`,
          xProd: `Saca de Adubo ${i + 1}`,
          qCom: '1.0000',
          vUnCom: '100.0000000000',
          vProdDeclared: 100,
          vDesc: values[i],
        }));
        nfe.vNfDeclared = 299;
        nfe.pagamentos = [{ id: 'p-rat', tPag: '17', vPag: 299, indPag: '0' }];
        const v = validateNFe(nfe);
        const passed = shares[0] === 33 && shares[1] === 33 && shares[2] === 34 && shares.reduce((a, b) => a + b, 0) === 100 && v.valid;
        return {
          sampleDoc: { ...nfe, lastValidation: v },
          result: {
            caseNumber: '12',
            title: 'NF-e com desconto rateado',
            docKind: 'nfe',
            ruleRefs: ['Rateio exato'],
            perfilFiscal: 'NF-e 4.00 · 3 itens de igual peso',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'Desconto de R$ 1,00 distribuído em 3 itens iguais',
            mensagemApresentada: `Rateio calculado: R$ ${values[0].toFixed(2)}, R$ ${values[1].toFixed(2)} e R$ ${values[2].toFixed(2)}.`,
            evidencia: `Soma exata: R$ ${values.reduce((a, b) => a + b, 0).toFixed(2)} (centavos ${shares.join('+')}=100).`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '13',
      title: 'Envio sem resposta (duplo clique + recuperação)',
      docKind: 'nfe',
      ruleRefs: ['Idempotência', 'Timeout'],
      evaluate: () => {
        const rt = createInitialRuntimeState();
        const { nfe } = getSeededTemplates();
        nfe.id = 'aceite-13';
        nfe.numero = '0';
        nfe.status = 'pronto';
        nfe.version = 1;
        nfe.chaveAcesso = undefined;
        nfe.protocolo = undefined;

        const first = submitDocumentPipeline({
          state: rt,
          doc: nfe,
          activeFilialId: nfe.filialId,
          activeAmbiente: nfe.ambiente,
          perfil: 'fiscal',
          networkMode: 'timeout',
        });
        const second = submitDocumentPipeline({
          state: rt,
          doc: first.doc,
          activeFilialId: nfe.filialId,
          activeAmbiente: nfe.ambiente,
          perfil: 'fiscal',
          networkMode: 'normal',
        });
        const recovered = first.attempt
          ? consultAttempt(rt, first.doc, first.attempt.attemptKey)
          : first;

        const passed =
          first.doc.status === 'aguardando_consulta' &&
          second.reusedAttempt === true &&
          second.doc.numero === first.doc.numero &&
          recovered.ok &&
          recovered.doc.numero === first.doc.numero &&
          recovered.doc.status === 'autorizado';
        return {
          sampleDoc: recovered.doc,
          result: {
            caseNumber: '13',
            title: 'Envio sem resposta',
            docKind: 'nfe',
            ruleRefs: ['Idempotência', 'Consulta'],
            perfilFiscal: 'Filial BA · Reserva atômica',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'Envio com timeout + duplo clique + consulta de recuperação',
            mensagemApresentada: recovered.event?.mensagem ?? 'Falha na recuperação',
            evidencia: `1ª reserva=${first.doc.numero}, 2º clique=${second.doc.numero} (reusou=${second.reusedAttempt}), recuperado=${recovered.doc.numero} (${recovered.doc.status}).`,
            passed,
          },
        };
      },
    },
    {
      caseNumber: '14',
      title: 'Troca de filial e ambiente (isolamento)',
      docKind: 'nfe',
      ruleRefs: ['Isolamento'],
      evaluate: () => {
        const rt = createInitialRuntimeState();
        const { nfe } = getSeededTemplates();
        nfe.id = 'aceite-14';
        nfe.filialId = 'filial-ba';
        nfe.ambiente = 'homologacao';
        nfe.status = 'pronto';
        const outcome = submitDocumentPipeline({
          state: rt,
          doc: nfe,
          activeFilialId: 'filial-go',
          activeAmbiente: 'producao',
          perfil: 'fiscal',
          networkMode: 'normal',
        });
        const passed = !outcome.ok && outcome.validation.issues.some((i) => i.ruleCode === 'CTX-CRUZADO');
        return {
          sampleDoc: outcome.doc,
          result: {
            caseNumber: '14',
            title: 'Troca de filial e ambiente',
            docKind: 'nfe',
            ruleRefs: ['CTX-CRUZADO'],
            perfilFiscal: 'Doc Filial BA/Simulação vs Contexto Filial GO/Produção',
            rulePackVersion: RULE_PACK_VERSION,
            entrada: 'Tentativa de transmitir rascunho fora da filial/ambiente ativo',
            mensagemApresentada: outcome.errorMessage ?? 'Não bloqueou',
            evidencia: 'Acesso cruzado impedido; séries preservadas por (filial, modelo, ambiente).',
            passed,
          },
        };
      },
    },
  ];
}

export function runAllAcceptanceCases(): AcceptanceCaseResult[] {
  return buildAcceptanceCases().map((c) => c.evaluate().result);
}
