import type {
  AnyFiscalDoc,
  CIOTContract,
  CTeDraft,
  MDFeDraft,
  NFSeDPSDraft,
  NFeDraft,
} from './types.ts';
import { formatMaskSensitive, onlyDigits } from './validators/format.ts';
import { calcItemSubtotal } from './money.ts';
import { reconcileNFe } from './validators/nfe.ts';

function esc(val: string | number | undefined): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildCTeXml(d: CTeDraft): string {
  const tpAmb = d.ambiente === 'producao' ? '1' : '2';
  const tomaBlock =
    d.tomaTipo === '4' && d.toma4
      ? `<toma4>
        <toma>4</toma>
        <CNPJ>${esc(d.toma4.documento)}</CNPJ>
        <IE>${esc(d.toma4.ie)}</IE>
        <xNome>${esc(d.toma4.razaoSocial)}</xNome>
      </toma4>`
      : `<toma3><toma>${d.tomaTipo}</toma></toma3>`;

  const docsXml = d.docs
    .map((doc) => `<infNFe><chave>${esc(doc.chave)}</chave></infNFe>`)
    .join('\n          ');

  const medXml = d.medicoes
    .map(
      (m) =>
        `<infQ><cUnid>${esc(m.cUnid)}</cUnid><tpMed>${esc(m.tpMed)}</tpMed><qCarga>${m.qCarga.toFixed(4)}</qCarga></infQ>`
    )
    .join('\n          ');

  const compXml = d.componentes
    .map((c) => `<Comp><xNome>${esc(c.xNome)}</xNome><vComp>${c.vComp.toFixed(2)}</vComp></Comp>`)
    .join('\n        ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<CTe xmlns="http://www.portalfiscal.inf.br/cte">
  <infCte versao="4.00" Id="CTe${esc(d.chaveAcesso || 'SIMULACAO')}">
    <ide>
      <mod>57</mod>
      <serie>${esc(d.serie)}</serie>
      <nCT>${esc(d.numero || '0')}</nCT>
      <dhEmi>${esc(d.dhEmi)}</dhEmi>
      <CFOP>${esc(d.cfop)}</CFOP>
      <natOp>${esc(d.natOp)}</natOp>
      <tpCTe>${d.tpCTe}</tpCTe>
      <tpAmb>${tpAmb}</tpAmb>
      <modal>01</modal>
      <tpServ>${d.tpServ}</tpServ>
      <cMunEnv>${esc(d.cMunEnv)}</cMunEnv>
      <xMunEnv>${esc(d.xMunEnv)}</xMunEnv>
      <UFEnv>${esc(d.ufEnv)}</UFEnv>
      <cMunIni>${esc(d.cMunIni)}</cMunIni>
      <xMunIni>${esc(d.xMunIni)}</xMunIni>
      <UFIni>${esc(d.ufIni)}</UFIni>
      <cMunFim>${esc(d.cMunFim)}</cMunFim>
      <xMunFim>${esc(d.xMunFim)}</xMunFim>
      <UFFim>${esc(d.ufFim)}</UFFim>
      <retira>${d.retira}</retira>
      ${tomaBlock}
    </ide>
    <emit>
      <CNPJ>${esc(d.emitente.documento)}</CNPJ>
      <IE>${esc(d.emitente.ie)}</IE>
      <xNome>${esc(d.emitente.razaoSocial)}</xNome>
      <CRT>${d.emitente.crt}</CRT>
    </emit>
    <rem>
      <CNPJ>${esc(d.remetente.documento)}</CNPJ>
      <xNome>${esc(d.remetente.razaoSocial)}</xNome>
    </rem>
    <dest>
      <CNPJ>${esc(d.destinatario.documento)}</CNPJ>
      <xNome>${esc(d.destinatario.razaoSocial)}</xNome>
    </dest>
    <vPrest>
      <vTPrest>${d.vTPrest.toFixed(2)}</vTPrest>
      <vRec>${d.vRec.toFixed(2)}</vRec>
      ${compXml}
    </vPrest>
    <imp>
      <ICMS><ICMS${esc(d.icmsCst)}><CST>${esc(d.icmsCst)}</CST><vBC>${d.icmsBase.toFixed(2)}</vBC><pICMS>${d.icmsAliq.toFixed(2)}</pICMS><vICMS>${d.icmsValor.toFixed(2)}</vICMS></ICMS${esc(d.icmsCst)}></ICMS>
    </imp>
    <infCTeNorm>
      <infCarga>
        <vCarga>${d.vCarga.toFixed(2)}</vCarga>
        <proPred>${esc(d.proPred)}</proPred>
        ${medXml}
      </infCarga>
      <infDoc>
        ${docsXml}
      </infDoc>
      <infModal versaoModal="4.00">
        <rodo><RNTRC>${esc(d.rntrc)}</RNTRC></rodo>
      </infModal>
    </infCTeNorm>
  </infCte>
</CTe>`;
}

export function buildMDFeXml(d: MDFeDraft): string {
  const tpAmb = d.ambiente === 'producao' ? '1' : '2';
  const qCTe = d.descargas.reduce((a, g) => a + g.chCTe.length, 0);
  const qNFe = d.descargas.reduce((a, g) => a + g.chNFe.length, 0);

  const munCarregaXml = d.munCarrega
    .map((m) => `<infMunCarrega><cMunCarrega>${esc(m.cMun)}</cMunCarrega><xMunCarrega>${esc(m.xMun)}</xMunCarrega></infMunCarrega>`)
    .join('\n      ');

  const descargasXml = d.descargas
    .map((g) => {
      const ctes = g.chCTe.map((k) => `<infCTe><chCTe>${esc(k)}</chCTe></infCTe>`).join('');
      const nfes = g.chNFe.map((k) => `<infNFe><chNFe>${esc(k)}</chNFe></infNFe>`).join('');
      return `<infMunDescarga><cMunDescarga>${esc(g.cMunDescarga)}</cMunDescarga><xMunDescarga>${esc(g.xMunDescarga)}</xMunDescarga>${ctes}${nfes}</infMunDescarga>`;
    })
    .join('\n      ');

  const ciotXml = d.ciotCodigo
    ? `<infCIOT><CIOT>${esc(onlyDigits(d.ciotCodigo))}</CIOT><CNPJ>${esc(d.ciotResponsavelDoc)}</CNPJ></infCIOT>`
    : '';

  const infPagXml = d.infPagPresente
    ? `<infPag>
          <xNome>${esc(d.infPag.xNome)}</xNome>
          <CNPJ>${esc(d.infPag.doc)}</CNPJ>
          <vContrato>${d.infPag.vContrato.toFixed(2)}</vContrato>
          <indPag>${d.infPag.indPag}</indPag>
          ${d.infPag.indPag === '1' ? d.infPag.parcelas.map((p) => `<infPrazo><nParcela>${esc(p.nParcela)}</nParcela><dVenc>${esc(p.dVenc)}</dVenc><vParcela>${p.vParcela.toFixed(2)}</vParcela></infPrazo>`).join('') : ''}
        </infPag>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<MDFe xmlns="http://www.portalfiscal.inf.br/mdfe">
  <infMDFe versao="3.00" Id="MDFe${esc(d.chaveAcesso || 'SIMULACAO')}">
    <ide>
      <tpAmb>${tpAmb}</tpAmb>
      <tpEmit>${d.tpEmit}</tpEmit>
      ${d.tpTransp ? `<tpTransp>${d.tpTransp}</tpTransp>` : ''}
      <mod>58</mod>
      <serie>${esc(d.serie)}</serie>
      <nMDF>${esc(d.numero || '0')}</nMDF>
      <modal>1</modal>
      <dhEmi>${esc(d.dhEmi)}</dhEmi>
      <UFIni>${esc(d.ufIni)}</UFIni>
      <UFFim>${esc(d.ufFim)}</UFFim>
      ${munCarregaXml}
    </ide>
    <infModal versaoModal="3.00">
      <rodo>
        <infANTT>
          <RNTRC>${esc(d.rntrc)}</RNTRC>
          ${ciotXml}
          ${infPagXml}
        </infANTT>
        <veicTracao>
          <placa>${esc(d.veicTracao.placa)}</placa>
          <tara>${d.veicTracao.tara}</tara>
          <capKG>${d.veicTracao.capKG}</capKG>
          <tpRod>${esc(d.veicTracao.tpRod)}</tpRod>
          <tpCar>${esc(d.veicTracao.tpCar)}</tpCar>
          <UF>${esc(d.veicTracao.uf)}</UF>
          ${d.condutores.map((c) => `<condutor><xNome>${esc(c.xNome)}</xNome><CPF>${esc(c.cpf)}</CPF></condutor>`).join('')}
        </veicTracao>
      </rodo>
    </infModal>
    <infDoc>
      ${descargasXml}
    </infDoc>
    <prodPred>
      <tpCarga>${esc(d.prodPredTipoCarga)}</tpCarga>
      <xProd>${esc(d.prodPredNome)}</xProd>
      ${d.prodPredNcm ? `<NCM>${esc(onlyDigits(d.prodPredNcm))}</NCM>` : ''}
    </prodPred>
    <tot>
      <qCTe>${qCTe}</qCTe>
      <qNFe>${qNFe}</qNFe>
      <vCarga>${d.vCarga.toFixed(2)}</vCarga>
      <cUnid>${d.cUnidCarga}</cUnid>
      <qCarga>${d.qCarga.toFixed(4)}</qCarga>
    </tot>
  </infMDFe>
</MDFe>`;
}

/**
 * Generates CIOT JSON payload according to DCS PEF v1.1.
 * Explicitly omits `parcelas` when `indPag === '0'` (à vista — Case 08).
 */
export function buildCIOTPayload(c: CIOTContract): Record<string, unknown> {
  const infPagamento: Record<string, unknown> = {
    MeioPagamento: c.meioPagamento,
    TitularCredito: {
      Nome: c.titularCreditoNome,
      Documento: c.titularCreditoDoc,
    },
    IndicadorPagamento: c.indPag === '0' ? 'AVISTA' : 'APRAZO',
  };

  if (c.meioPagamento === 'PIX') {
    infPagamento.ChavePix = c.pixChave;
    infPagamento.IdentificadorPix = c.pixIdentificador;
  } else if (c.meioPagamento === 'CONTA_BANCARIA') {
    infPagamento.Banco = c.banco;
    infPagamento.Agencia = c.agencia;
    infPagamento.Conta = c.conta;
  }

  // Case 08: ONLY include parcelas when indPag === '1' (a prazo)
  if (c.indPag === '1') {
    infPagamento.Parcelas = c.parcelas.map((p) => ({
      NumeroParcela: p.nParcela,
      DataVencimento: p.dVenc,
      ValorParcela: Number(p.vParcela.toFixed(2)),
    }));
  }

  const payload: Record<string, unknown> = {
    Versao: '1.1',
    TipoViagem: Number(c.tipoViagem),
    Contratante: { Documento: c.contratanteDoc, Nome: c.contratanteNome },
    Contratado: {
      Documento: c.contratadoDoc,
      Nome: c.contratadoNome,
      RNTRC: c.contratadoRntrc,
    },
    RNTRCVeiculo: c.contratadoRntrc,
    Frota: {
      PlacaTracao: c.veiculoPlaca,
      EixosTracao: c.veiculoEixos,
      Implementos: c.implementos.map((i) => ({ Placa: i.placa, Eixos: i.eixos })),
    },
    Periodo: { Inicio: c.dataInicio, Fim: c.dataFim },
    ValorFrete: Number(c.valorFrete.toFixed(2)),
    InfPagamento: infPagamento,
  };

  if (c.tipoViagem !== '3') {
    payload.Percurso = {
      Padrao: c.padraoLocal,
      Origem: c.origemValor,
      Destino: c.destinoValor,
      DistanciaKm: c.distanciaKm,
    };
    payload.Carga = {
      Natureza: c.naturezaCarga,
      NCM: c.ncm4,
      TipoCarga: c.tipoCargaAntt,
      PesoKg: c.pesoKg,
      ...(c.tipoViagem === '1'
        ? {
            AltoDesempenho: c.altoDesempenho,
            RetornoVazio: c.retornoVazio,
            ComposicaoVeicular: c.composicaoVeicular,
          }
        : {}),
    };
  }

  if (c.tipoViagem === '2') {
    payload.ContratantesCargaFrac = c.demaisContratantes.map((dc) => ({
      Documento: dc.doc,
      Nome: dc.nome,
    }));
  }

  return payload;
}

/**
 * Generates DPS 1.02 XML.
 * Omits `<dest>` when `indDest === '0'` (E0908) and omits `<cTribMun>` when MEI (E0313).
 */
export function buildNFSeDPSXml(d: NFSeDPSDraft): string {
  const tpAmb = d.ambiente === 'producao' ? '1' : '2';
  const destBlock =
    d.indDest === '1' && d.dest
      ? `\n    <dest>
      <CNPJ>${esc(d.dest.documento)}</CNPJ>
      <xNome>${esc(d.dest.razaoSocial)}</xNome>
    </dest>`
      : '';

  const cTribMunTag =
    d.opSimpNac !== '2' && d.cTribMun.trim()
      ? `\n        <cTribMun>${esc(d.cTribMun.trim())}</cTribMun>`
      : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<DPS xmlns="http://www.sped.fazenda.gov.br/nfse" versao="${esc(d.versaoLeiaute)}">
  <infDPS Id="DPS${esc(d.cLocEmi)}2${esc(d.prestador.documento)}${esc(d.serie.padStart(5, '0'))}${esc(d.nDPS.padStart(15, '0'))}">
    <tpAmb>${tpAmb}</tpAmb>
    <dhEmi>${esc(d.dhEmi)}</dhEmi>
    <verAplic>${esc(d.verAplic)}</verAplic>
    <serie>${esc(d.serie)}</serie>
    <nDPS>${esc(d.nDPS)}</nDPS>
    <dCompet>${esc(d.dCompet)}</dCompet>
    <tpEmit>${d.tpEmit}</tpEmit>
    <cLocEmi>${esc(d.cLocEmi)}</cLocEmi>
    <prest>
      <CNPJ>${esc(d.prestador.documento)}</CNPJ>
      <regTrib>
        <opSimpNac>${d.opSimpNac}</opSimpNac>
        <regEspTrib>${esc(d.regEspTrib)}</regEspTrib>
      </regTrib>
    </prest>
    <toma>
      <CNPJ>${esc(d.tomador.documento)}</CNPJ>
      <xNome>${esc(d.tomador.razaoSocial)}</xNome>
    </toma>
    <indDest>${d.indDest}</indDest>${destBlock}
    <serv>
      <locPrest><cLocPrestacao>${esc(d.cLocPrest)}</cLocPrestacao></locPrest>
      <cServ>
        <cTribNac>${esc(d.cTribNac)}</cTribNac>${cTribMunTag}
        <xDescServ>${esc(d.xDescServ)}</xDescServ>
      </cServ>
    </serv>
    <valores>
      <vServPrest><vServ>${d.vServ.toFixed(2)}</vServ></vServPrest>
    </valores>
  </infDPS>
</DPS>`;
}

export function buildNFeXml(d: NFeDraft): string {
  const tpAmb = d.ambiente === 'producao' ? '1' : '2';
  const rec = reconcileNFe(d);
  const detXml = d.itens
    .slice(0, 50) // Keep preview manageable if 990+ items
    .map((item) => {
      const sub = calcItemSubtotal(item.qCom, item.vUnCom, item.vDesc);
      return `<det nItem="${item.nItem}">
        <prod>
          <cProd>${esc(item.cProd)}</cProd>
          <cEAN>${esc(item.cEAN || 'SEM GTIN')}</cEAN>
          <xProd>${esc(item.xProd)}</xProd>
          <NCM>${esc(item.ncm)}</NCM>
          <CFOP>${esc(item.cfop)}</CFOP>
          <uCom>${esc(item.uCom)}</uCom>
          <qCom>${esc(item.qCom)}</qCom>
          <vUnCom>${esc(item.vUnCom)}</vUnCom>
          <vProd>${sub.vProd.toFixed(2)}</vProd>
          ${item.vDesc > 0 ? `<vDesc>${item.vDesc.toFixed(2)}</vDesc>` : ''}
          <indTot>${item.indTot}</indTot>
        </prod>
        <imposto>
          <ICMS><ICMS${esc(item.cstCsosn)}><orig>${esc(item.origem)}</orig><CST>${esc(item.cstCsosn)}</CST><vICMS>${item.vIcmsDeclared.toFixed(2)}</vICMS></ICMS${esc(item.cstCsosn)}></ICMS>
          <IBSCBS><CST>${esc(item.ibsCbsCst)}</CST><cClassTrib>${esc(item.ibsCbsClassTrib)}</cClassTrib><vIBS>${item.vIbs.toFixed(2)}</vIBS><vCBS>${item.vCbs.toFixed(2)}</vCBS></IBSCBS>
        </imposto>
      </det>`;
    })
    .join('\n      ');

  const truncatedNote =
    d.itens.length > 50 ? `\n      <!-- ... ${d.itens.length - 50} itens omitidos apenas na prévia visual ... -->` : '';

  const pagXml = d.pagamentos
    .map((p) => `<detPag><indPag>${p.indPag}</indPag><tPag>${esc(p.tPag)}</tPag><vPag>${p.vPag.toFixed(2)}</vPag></detPag>`)
    .join('\n      ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe versao="4.00" Id="NFe${esc(d.chaveAcesso || 'SIMULACAO')}">
    <ide>
      <mod>55</mod>
      <serie>${esc(d.serie)}</serie>
      <nNF>${esc(d.numero || '0')}</nNF>
      <dhEmi>${esc(d.dhEmi)}</dhEmi>
      <natOp>${esc(d.natOp)}</natOp>
      <tpNF>${d.tpNF}</tpNF>
      <idDest>${d.idDest}</idDest>
      <tpAmb>${tpAmb}</tpAmb>
      <finNFe>${d.finNFe}</finNFe>
      <indFinal>${d.indFinal}</indFinal>
      <indPres>${d.indPres}</indPres>
    </ide>
    <emit>
      <CNPJ>${esc(d.emitente.documento)}</CNPJ>
      <xNome>${esc(d.emitente.razaoSocial)}</xNome>
      <CRT>${d.emitente.crt}</CRT>
    </emit>
    <dest>
      <CNPJ>${esc(d.destinatario.documento)}</CNPJ>
      <xNome>${esc(d.destinatario.razaoSocial)}</xNome>
    </dest>
    ${detXml}${truncatedNote}
    <total>
      <ICMSTot>
        <vProd>${rec.vProdRecalc.toFixed(2)}</vProd>
        <vDesc>${rec.vDescRecalc.toFixed(2)}</vDesc>
        <vFrete>${rec.vFreteRecalc.toFixed(2)}</vFrete>
        <vICMS>${rec.vIcmsRecalc.toFixed(2)}</vICMS>
        <vNF>${rec.vNfRecalc.toFixed(2)}</vNF>
      </ICMSTot>
      <IBSCBSTot>
        <vIBS>${rec.vIbsRecalc.toFixed(2)}</vIBS>
        <vCBS>${rec.vCbsRecalc.toFixed(2)}</vCBS>
      </IBSCBSTot>
      <vNFTot>${rec.vNfTotRecalc.toFixed(2)}</vNFTot>
    </total>
    <transp><modFrete>${d.modFrete}</modFrete></transp>
    <pag>
      ${pagXml}
      ${d.vTroco > 0 ? `<vTroco>${d.vTroco.toFixed(2)}</vTroco>` : ''}
    </pag>
  </infNFe>
</NFe>`;
}

export function buildDocumentPayload(doc: AnyFiscalDoc): { format: 'XML' | 'JSON'; content: string } {
  switch (doc.docKind) {
    case 'cte':
      return { format: 'XML', content: buildCTeXml(doc) };
    case 'mdfe':
      return { format: 'XML', content: buildMDFeXml(doc) };
    case 'ciot':
      return { format: 'JSON', content: JSON.stringify(buildCIOTPayload(doc), null, 2) };
    case 'nfse':
      return { format: 'XML', content: buildNFSeDPSXml(doc) };
    case 'nfe':
      return { format: 'XML', content: buildNFeXml(doc) };
  }
}

const SENSITIVE_KEYS = new Set([
  'chavepix',
  'pixchave',
  'identificadorpix',
  'pixidentificador',
  'conta',
  'agencia',
  'codbanco',
  'codagencia',
  'banco',
]);

/**
 * Redacts banking and Pix fields from diagnostic logs (PDF p. 9).
 */
export function maskSensitiveLog(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (Array.isArray(input)) return input.map((v) => maskSensitiveLog(v));
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        out[key] = typeof val === 'string' && val ? `[MASCARADO:${formatMaskSensitive(val)}]` : '[MASCARADO]';
      } else {
        out[key] = maskSensitiveLog(val);
      }
    }
    return out;
  }
  return input;
}
