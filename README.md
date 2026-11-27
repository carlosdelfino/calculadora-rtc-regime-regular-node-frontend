![header](https://capsule-render.vercel.app/api?type=waving&color=gradient&height=200&section=header&text=Frontend%20—%20Calculadora%20RTC&fontSize=36&fontAlignY=35&animation=twinkling)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![Language: Portuguese](https://img.shields.io/badge/Language-Portuguese-brightgreen.svg)
![Status](https://img.shields.io/badge/Status-Ongoing-yellow)
![Stack](https://img.shields.io/badge/Stack-Vite%20%2B%20TS%20%2B%20React-orange)

# Frontend — Calculadora RTC, Regime Regular (Node.js)

SPA do front da **Calculadora da Reforma Tributária do Consumo (RTC) —
Regime Regular**. Este repositório é um **submódulo** do monorepo
[calculadora-rtc-regime-regular-node](https://github.com/carlosdelfino/calculadora-rtc-regime-regular-node)
e consome a API do repositório
[calculadora-rtc-regime-regular-node-backend](https://github.com/carlosdelfino/calculadora-rtc-regime-regular-node-backend).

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

## Organização e extensão

- `src/api/client.ts`: contrato tipado, timeout e erros seguros, com Factory e
  transporte `fetch` injetável para testes.
- `src/features/base-calculo/`: exemplos declarativos, rótulos e formulário;
  componentes monetários são enviados como strings sem conversão para Number.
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
| 2026-11-27 | 0.1.0 | Inicialização do repositório |

![footer](https://capsule-render.vercel.app/api?type=waving&color=gradient&height=100&section=footer&animation=twinkling)
