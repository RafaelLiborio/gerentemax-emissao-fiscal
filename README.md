# GerenteMax · Emissão Fiscal e Gestão de Fretes (v1.0)

Protótipo interativo da especificação **Produto Fiscal / Transporte Rodoviário** (29 DEZ 2026), reunindo **CT-e 4.00 (57)**, **MDF-e 3.00b (58)**, **CIOT (ANTT / DCS PEF v1.1)**, **NFS-e Nacional (DPS 1.02)** e **NF-e 4.00 (55)** com cadastros compartilhados, revisões próprias por documento e os **14 casos de aceite executáveis**.

> **Aviso de simulação:** todos os dados, chaves de acesso, protocolos e retornos do autorizador são fictícios e processados localmente para validação funcional. Não há transmissão real para SEFAZ, ANTT ou ADN.

---

## Funcionalidades principais

- **Contexto global isolado:** empresa/filial (`BA-01`, `GO-01`, `SP-01`), ambiente (`Simulação` / `Produção`), série independente por `(filial, modelo, ambiente)`, perfil de acesso (`Fiscal`, `Operador`, `Admin`, `Auditor`) e simulador de rede (`Normal`, `Timeout`, `Rejeição oficial`).
- **Do CRM ao rascunho fiscal:** oportunidades com controle de saldo e faturamento parcial direto para rascunho de NF-e preservando o vínculo.
- **Viagem V-024 (Bahia):** exemplo completo `Luís Eduardo Magalhães, BA → Barreiras, BA` (1.250 kg, R$ 48.000,00 mercadorias, R$ 2.400,00 prestação, 1 CT-e cobrindo 5 NF-e) demonstrando o bloqueio local da **F113 (684)** até a emissão e vínculo do CIOT.
- **5 editores dedicados** com salvamento com versão, indicadores de origem (`Editável`, `Calculado`, `Importado`), painel de revisão agrupado por seção com foco no primeiro campo inválido, visualizador XML/JSON e prévia de impressão (`DANFE`, `DACTE`, `DAMDFE`, `AvisoTransportador`, `DANFSe`):
  - **CT-e 4.00:** importação de XML / digitação de chave, divergência de origem sem sobrescrever cliente, regras `G022/481`, `G039/527`, `G048/531` (sem redução automática).
  - **MDF-e 3.00b:** seleção de município antes de adicionar chaves, movimentação sem duplicar carga, gatilhos `F113/684`, `F55a/301` e `F55b/302`.
  - **CIOT ANTT:** enquadramento, carga fracionada (`art. 7º`), piso mínimo de referência, regras de Pix / prazo / à vista (omitindo parcelas do JSON à vista) e mascaramento de dados bancários/Pix nos logs.
  - **NFS-e / DPS 1.02:** trava de perfil municipal não configurado, `nDPS` sem zero à esquerda, alternância `indDest` (`E0908` / `E0910`), vedação `cTribMun` para MEI (`E0313`) e código `000` (`E0315`).
  - **NF-e 4.00:** precisão exata (`qCom` 4 dec, `vUnCom` 10 dec), rateio exato de centavos (`R$ 1,00 / 3 = 0,33 + 0,33 + 0,34`), limite rígido de 990 itens (bloqueia o 991º sem fracionar), reconciliação declarado × recalculado e prévia com marca d'água de simulação.
- **Catálogo de Campos e Tags:** referência estrutural com a contagem da especificação (**2.320 nós**: 521 CT-e, 273 MDF-e, 57 CIOT, 324 DPS, 1.145 NF-e) e exportação para **Catálogo HTML**.
- **Tema Claro / Escuro e responsividade** (desktop, tablet e celular).
- **Motor servidor (`server/index.ts`):** pipeline de 6 camadas em Express (`POST /api/validate`, `POST /api/submit`, `POST /api/consult/:attemptKey`, `GET /api/health`) compartilhando exatamente as mesmas regras TypeScript da interface.

---

## Como executar

```bash
npm install

# Interface web (Vite)
npm run dev

# API opcional de validação/envio simulado (porta 3333)
npm run dev:server

# Verificação de tipos, testes automatizados (23 testes incluindo os 14 casos de aceite) e build
npm run typecheck
npm test
npm run build
```

---

## Roteiro dos 14 Casos de Aceite (`tests/acceptance.test.ts` e aba "Casos de Aceite")

| Caso | Cenário | Regra |
|---|---|---|
| 01 | CT-e com duas NF-e distintas | `infNFe` / frete independente |
| 02 | Chave repetida no CT-e normal | `G039 / 527` |
| 03 | Tomador contribuinte sem IE | `G022 / 481` |
| 04 | MDF-e rodoviário, `tpEmit 1` sem CIOT | `F113 / 684` |
| 05 | Carga própria, `tpEmit 2`, sem `tpTransp` | `F113` (não acionada) |
| 06 | Prestador rodoviário com um CT-e | `F55a / 301` e `F55b / 302` |
| 07 | CIOT com dois contratantes (fracionada) | `Art. 7º SUROC 6` |
| 08 | CIOT, Pix ou pagamento a prazo | `DCS PEF v1.1` |
| 09 | DPS, `indDest` alternado | `E0910` e `E0908` |
| 10 | DPS de MEI com `cTribMun` / código `000` | `E0313` e `E0315` |
| 11 | NF-e com 991 itens | `MOC 7.0 (1..990)` |
| 12 | NF-e com desconto rateado (`R$ 1,00 / 3`) | Precisão e rateio exato |
| 13 | Envio sem resposta (duplo clique + consulta) | Idempotência e reserva atômica |
| 14 | Troca de filial e ambiente | Isolamento cruzado |
