![header](https://capsule-render.vercel.app/api?type=waving&color=gradient&height=200&section=header&text=Frontend%20—%20Calculadora%20RTC&fontSize=36&fontAlignY=35&animation=twinkling)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![Language: Portuguese](https://img.shields.io/badge/Language-Portuguese-brightgreen.svg)
![Status](https://img.shields.io/badge/Status-Ongoing-yellow)
![Stack](https://img.shields.io/badge/Stack-Vite%20%2B%20TS%20%2B%20React-orange)
![visitors](https://visitor-badge.laobi.icu/badge?page_id=RapportTecnologia.calculadora-rtc-regime-regular-node-frontend_readme)

# Frontend — Calculadora RTC, Regime Regular (Node.js)

SPA do front da **Calculadora da Reforma Tributária do Consumo (RTC) —
Regime Regular**. Este repositório é um **submódulo** do monorepo
[calculadora-rtc-regime-regular-node](https://github.com/carlosdelfino/calculadora-rtc-regime-regular-node)
e consome a API do repositório
[calculadora-rtc-regime-regular-node-backend](https://github.com/carlosdelfino/calculadora-rtc-regime-regular-node-backend).

## Exemplo de observabilidade — pacote 11

Na aba **Regime geral**, **Executar lote misto** envia sete itens ao endpoint de observabilidade: um válido, classificação inexistente (REG-005), violações estruturais acumuladas (VAL), NCM/NBS simultâneos (REG-001), CST inexistente (REG-004) base de cálculo ausente (REG-025, ponteiro `#/itens/5/baseCalculo`) e tributação regular indevida (REG-022, ponteiro `#/itens/6/tributacaoRegular`). O painel mostra os estados individuais, ponteiros de erro e JSON com total parcial. O cliente tipado `calcularObservabilidade` mantém o transporte pela Factory e usa a mesma origem, sem persistência de dados fiscais.

Validação: `npm test` e `npm run test:e2e` (RTC-036). É um port incremental de homologação: acumula violações estruturais VAL, mapeia os REG/CAL de negócio já implementados com ponteiros por campo e estado por categoria do Java; erros de negócio retornam o primeiro por item, como o Java.

## Pacote 22 — IS sem valor definido (0.20.0)

A aba **Dados abertos** mostra "não definida em lei (VN)" quando a NCM tem
incidência ad rem do IS sem valor no catálogo, como na base do Java.

## Pacote 21 — exemplos alinhados ao Java 1.8.0 (0.19.0)

Na aba **Regime geral**, o cenário **Alíquotas de referência 2027 (catálogo)**
mostra a CBS de 10,4% sem alíquotas nominais; os cenários de nominais e de IS
sobre cigarro passaram para 2028. Consultas de IS usam a vigência 2027-03-01 e
a versão da base exibida é V0078. Verificação: `npm run test:e2e` (RTC-034).

## Pacote 20 — validação XML (0.18.0)

A opção **Validar XML (XSD)** da aba **Operacional** escolhe documento
(inclui nfse) e subtipo (grupo/nota) e envia o XML a `validarXml(tipo,
subtipo, xml)` como `application/xml`. Cenários: **Validar grupo NF-e**,
**CST inválido (erro)** e **grupo validado como nota (erro)**; o XML gerado
pela opção anterior pode ser colado para conferência. Erros mostram código,
linha/coluna e regra `cvc-*`. Verificação RTC-054: `npm test` e `npm run test:e2e`.

## Pacote 19 — geração XML por documento (0.17.0)

A opção **Gerar XML do ROC** da aba **Operacional** escolhe o documento
(nfe, nfce, cte, cte-simplificado, bpe, bpe-tm, nf3e) e envia o ROC editável a
`gerarXml(tipo, roc)`. Cenários: **NF-e com dois itens**, **NF3e com dois
itens**, **BPe simples**, **BPe TM com compra governamental** e **CT-e com dois
itens (erro)**. O resultado de `/calculadora/regime-geral` pode ser colado
diretamente. XML exibido como texto; valores ilustrativos, sem recálculo nem
persistência. Verificação RTC-052: `npm test` e `npm run test:e2e`.

## Pacote 18 — exemplos de geração XML BPe (0.16.0)

Na aba **Operacional**, selecione **Gerar fragmento XML BPe** ou restaure
**BPe simples**, **BPe com compra governamental** ou **BPe com dois itens
(erro)**. O campo **ROC em JSON** é editável. O cliente tipado `gerarXmlBpe`
usa `POST /calculadora/xml/generate?tipo=bpe`, na mesma origem, e recebe
`{ tipo, xml, nest_step }`. O XML é exibido como texto, nunca como HTML.
Não há persistência dos dados fiscais.

Os valores dos exemplos são ilustrativos: o serviço não recalcula o ROC.
O fragmento não é uma nota completa/assinada e não foi validado por XSD.
Somente BPe normal foi portado; os catálogos de tipos continuam descrevendo
o suporte Java, não suporte integral no Node.

Verificação RTC-050: `npm test` cobre contrato, falhas e resposta inválida;
`npm run test:e2e` cobre XML simples, compra governamental, dois itens
rejeitados e JSON malformado pela interface com backend real.

## Requisitos

- Node.js 22 (ver `.nvmrc` — com nvm: `nvm use`)

## Stack

SPA rápida e leve:

- **[Vite](https://vite.dev/)** + **TypeScript** — build e tipagem;
- **React** — formulários e componentes por funcionalidade;
- Cliente HTTP tipado, injetável via Factory, com valores monetários como strings.

React Router, Redux Toolkit e Refine constavam do planejamento inicial, mas não
são necessários para os dois exemplos desta entrega e não foram instalados.
Adicione-os quando houver navegação, estado compartilhado ou CRUD que os justifique.

## Build e entrega pelo backend

Na raiz do monorepo, com Node 22 ativo:

```bash
npm --prefix backend ci
npm --prefix frontend ci
npm run build
npm start
```

Abra `http://127.0.0.1:3000`. O Vite gera `index.html` e assets diretamente em
`backend/public/`, sem servidor frontend separado em produção. Essa pasta deve
ser incluída no artefato de deploy do backend, mas não é versionada.
`emptyOutDir: false` evita apagar arquivos existentes no destino; assets antigos
não são removidos automaticamente. Para releases, prefira um checkout limpo de CI.
Não use a pasta de build para uploads, arquivos privados ou edição manual.
A API é consumida com URLs relativas, na mesma origem, sem CORS permissivo.

Para desenvolvimento, execute o backend e, em outro terminal,
`npm --prefix frontend run dev`. O proxy do Vite encaminha API e documentação
para o backend na porta 3000.

## Segundo pacote — bases unificadas

A aba **Bases unificadas** consome `/calculadora/base-calculo/base-calculo-unificada`.
Ela apresenta seleção de modelo 55/65 e natureza BEM/SERVICO, quinze componentes,
três bases (RG, IS, SN), avisos do backend e o JSON da resposta. Há cenários de
NF-e de bens, NFC-e com campos ignorados e serviço em NF-e, com botão para restaurar
os valores. Não confunda serviço em NF-e com NFS-e: esta última ainda não foi portada.

O cálculo unificado aceita bases negativas, trata nulos como zero e publica duas
casas HALF_EVEN; essas regras não alteram os endpoints anteriores. Campos fora de
contexto são ignorados com aviso, em vez de rejeitados. O catálogo Java termina em
2033; não extrapolamos sua vigência. Os testes de navegador cobrem cenários, avisos,
restauração e tela móvel. Nenhuma fórmula fiscal é executada no frontend.

## Terceiro pacote — bases NFS-e

A aba **Bases NFS-e** consome `/calculadora/base-calculo/base-calculo-unificada-nfse`.
Ela apresenta opção pelo Simples Nacional, situação (comum, salão parceiro,
locação 99.03), regime de apuração, cinco componentes do serviço, linhas
editáveis de documentos de ajuste (adicionar/remover) e o grupo de locação.

Os cenários cobrem não optante, optante ME/EPP com ajustes, locação com
copropriedade e MEI. O painel mostra `baseRG`/`baseSN` (ou “não aplicável”
quando nulas), `avisos` e `erros` de negócio com código e mensagem — que neste
endpoint chegam com HTTP 200, ao contrário das rejeições estruturais 422.
O teste de navegador remove uma linha de ajuste e recalcula; nenhuma fórmula
fiscal é executada no frontend.

## Quarto pacote — pedágio por trechos

A aba **Pedágio** consome `/calculadora/pedagio`. Ela apresenta o cabeçalho da
operação (emissão, origem, CST, cClassTrib e base) e linhas editáveis de trechos
(número, UF, município IBGE e extensão), com adicionar/remover.

Os cenários cobrem o vetor oficial AC→AL, um rateio por maior resto, município
fora da UF (404 `MUNICIPIO_NAO_PERTENCE_UF`) e data fora da vigência do catálogo
(404 `ALIQUOTA_NAO_ENCONTRADA` — hoje o catálogo cobre somente 2026). O painel
mostra uma linha por trecho e tributo (alíquota, alíquota efetiva e valor) e os
totais de CBS, IBS estadual e IBS municipal, além do JSON e do aviso de dados
simulados quando presente no cabeçalho da resposta. Nenhuma fórmula fiscal é
executada no frontend.

## Quinto pacote — apoio NFS-e

A aba **Apoio NFS-e** consome os serviços de apoio do pacote `nfse/`:

- **Base de cálculo simples** (`POST /calculadora/nfse/base-calculo`), com
  quatro cenários restauráveis: vetor oficial 70.75, vigência 2033 (90.00),
  base negativa e PIS em 2027 (ambos 422).
- **Validar combinação** (`POST /calculadora/nfse/indicador-operacao/validate`)
  com NBS, cClassTrib, cIndOp e cTribNac opcional de 4/6 dígitos.
- **Consultas do catálogo** (`GET`): local da operação por indicador e data,
  indicadores vigentes com filtro NBS e fallback, locais de fornecimento e de
  incidência com filtro por código e situações/classificações por NBS com o
  fallback `000001` do Java.

O painel alterna entre valor monetário, resultado da validação, locais da
operação e tabelas de catálogo, sempre com o contrato JSON expandível. Nenhuma
regra de vigência ou de catálogo é replicada no navegador.

## Sexto pacote — dados abertos

A aba **Dados abertos** consome o pacote `dados-abertos/`:

- **Consultar nomenclatura**: NCM (`GET /calculadora/dados-abertos/ncm`) ou NBS
  (`GET /calculadora/dados-abertos/nbs`) com hierarquia de descrições e
  tributação pelo Imposto Seletivo por data de referência.
- **Listagens do catálogo** (`GET`): UFs, municípios por UF, NCMs vigentes,
  NBS vigentes e NBS aplicáveis por `cClassTrib`.

O painel mostra a sinalização de tributação, as alíquotas ad valorem/ad rem,
a hierarquia textual e tabelas de catálogo limitadas aos primeiros itens, com
o contrato JSON expandível. Nenhuma regra de vigência é replicada no
navegador.

## Sétimo pacote — classificações tributárias

A aba **Classificações** consome as consultas de CST e `cClassTrib`:

- **Cenários de uso** restauráveis: medicamentos (200032, redução de 60%),
  tributação integral em NFS-e, Simples Nacional (410002), Imposto Seletivo em
  2027 e classificação inexistente (404).
- **Detalhar classificação**: tratamento, percentuais de redução por tributo,
  créditos e DF-e admitidos (CBS/IBS ou IS).
- **Validar para DF-e**: se a classificação vale para o documento e quais grupos
  (IBS/CBS, diferimento, crédito presumido) ele exige.
- **Listar**: árvore CST → classificações filtrada por DF-e, todas as
  classificações vigentes (com aviso de dados simulados do IS) ou as de um CST.

## Oitavo pacote — dados abertos auxiliares

A aba **Auxiliares** consome o subconjunto final do `DadosAbertosController`:

- **Consulta parametrizada** com cenários restauráveis: nomenclatura por DF-e
  (ex.: `NF-e` + `200038` → `EXCECAO_NCM`), validadores NBS (9 dígitos) e NCM
  (8 dígitos) por fato gerador, alíquota de referência por ente (União, UF ou
  município por código IBGE) e fundamentações legais vigentes.
- **Catálogos e cronogramas**: grupos de DF-e, grupos de atores com filtro de
  papel (Fornecedor/Adquirente), classificações por NBS e por atores,
  redutores de compra governamental, transferências CBS/IBS e versão da base.

O painel mostra o resultado estruturado (nomenclatura, obrigatoriedade,
alíquotas, cronogramas e metadados de versão) com o contrato JSON expandível
e o erro seguro da API. Nenhuma regra de vigência é replicada no navegador.

## Nono pacote — operacional

A aba **Operacional** consome os serviços de apoio da API:

- **Catálogo de erros**: busca de `codigo` (`GET observabilidade/erros`),
  com cenários para código conhecido (`REG-002`) e desconhecido (erro 404
  com `code`/`nest_step` visíveis ao usuário).
- **Download por plataforma**: `GET download/url` demonstrando plataforma
  configurada (`{ "downloadUrl" }`), conhecida sem URL (204, exibido como
  indisponível) e desconhecida (404).
- **Status de versão**: `GET /versao/status` com os campos locais/remotos e
  os três indicadores de comparação (aplicação, versão e data da base).

## Organização e extensão

- `src/api/client.ts`: contrato tipado, timeout e erros seguros, com Factory e
  transporte `fetch` injetável para testes.
- `src/features/base-calculo/`: exemplos declarativos, rótulos e formulário;
  componentes monetários são enviados como strings sem conversão para Number.
- `featureTabs` em `src/features/base-calculo/Calculator.tsx`: registro
  declarativo das abas; uma nova funcionalidade entra com uma linha.
- `src/main.tsx`: composição da aplicação; `src/style.css`: paleta Rapport.

Para ampliar, implemente primeiro serviço e contrato no backend; depois adicione
um módulo de funcionalidade e seu cliente tipado. Não replique fórmulas fiscais
no navegador. O exemplo mostra resultado, erro e orientação `nest_step`.
O nome `nest_step` segue a regra atual da API, não `next_step`.

## Verificação

```bash
npm --prefix frontend test
npm --prefix frontend run build
npm --prefix frontend exec -- playwright install chromium
npm --prefix frontend run test:e2e
```

Se Chrome já estiver instalado, use `PLAYWRIGHT_CHANNEL=chrome` no teste E2E.
Os testes E2E geram o build e iniciam um backend real na porta 3107, sem rede
externa nem API simulada. Exercitam os dois cálculos, erro fiscal, fallback SPA,
isolamento da API e viewport móvel. O relatório de cobertura do backend é obtido
com `npm --prefix backend run test:coverage`.

## Escopo

- Interface da calculadora do **Regime Regular** (IBS + CBS, LC 214/2025);
- Consumo da API do backend com tratamento de `nest_step` e erros estruturados;
- Componentização seguindo a paleta e padrões de design do monorepo.

## Convenções

Siga os documentos do monorepo:
[CONVENCIONAL.md](https://github.com/carlosdelfino/calculadora-rtc-regime-regular-node/blob/main/CONVENCIONAL.md) ·
[CONTRIBUTING.md](https://github.com/carlosdelfino/calculadora-rtc-regime-regular-node/blob/main/CONTRIBUTING.md) ·
[GOVERNANCE.md](https://github.com/carlosdelfino/calculadora-rtc-regime-regular-node/blob/main/GOVERNANCE.md) ·
[SECURITY.md](https://github.com/carlosdelfino/calculadora-rtc-regime-regular-node/blob/main/SECURITY.md)

## Changelog

| Data | Versão | Descrição |
|---|---|---|
| 2026-12-31 | 0.20.0 | Dados abertos indicam ad rem do IS não definido em lei |
| 2026-12-31 | 0.19.0 | Exemplos do regime geral, IS e versão da base alinhados ao Java 1.8.0 |
| 2026-12-31 | 0.18.0 | Validação XML (XSD) na aba Operacional com regra e posição do erro; RTC-054 |
| 2026-12-31 | 0.17.0 | Geração XML por documento na aba Operacional (NF-e, NF3e, BPe TM e CT-e inválido); RTC-052 |
| 2026-12-30 | 0.16.0 | Exemplos editáveis de BPe simples, compra governamental e rejeição de dois itens; cliente tipado e RTC-050 |
| 2026-12-28 | 0.15.0 | Aba Operacional lista tipos de documento XML geráveis/validáveis (`listarTiposXml`); RTC-048 validado |
| 2026-12-26 | 0.14.0 | Botão "Executar com erro global": demonstra 422 com lista `errors[]` (ErroDetalhe) na observabilidade; RTC-046 validado |
| 2026-12-24 | 0.13.0 | Sétimo item do lote misto: tributação regular indevida (REG-022); RTC-044 validado |
| 2026-12-07 | 0.11.0 | Aba Regime geral: apuração ROC com cenários restauráveis (integral, nominais, IS, erros) e cliente tipado; RTC-034 validado |
| 2026-12-06 | 0.10.0 | Aba Operacional: catálogo de erros, download por plataforma e status de versão; RTC-031 validado |
| 2026-12-02 | 0.9.0 | Aba Auxiliares: nomenclatura, validadores NBS/NCM, alíquota por ente, grupos DF-e/atores, fundamentações, cronogramas e versão da base; RTC-029 validado |
| 2026-11-29 | 0.6.0 | Aba Apoio NFS-e: base simples, validador de combinação e consultas de catálogo; RTC-022 validado |
| 2026-12-01 | 0.8.0 | Aba Classificações (detalhe, validade por DF-e, árvore CST) e registro declarativo de abas; RTC-027 validado |
| 2026-11-30 | 0.7.0 | Aba Dados abertos: consultas NCM/NBS e listagens de catálogo; RTC-024 validado |
| 2026-11-29 | 0.5.0 | Aba Pedágio com trechos editáveis e cenários restauráveis |
| 2026-11-29 | 0.4.0 | Aba Bases NFS-e com documentos e locação 99.03 |
| 2026-11-27 | 0.3.0 | Aba Bases unificadas NF-e/NFC-e com avisos e cenários |
| 2026-11-27 | 0.1.0 | Inicialização do repositório |

![footer](https://capsule-render.vercel.app/api?type=waving&color=gradient&height=100&section=footer&animation=twinkling)
