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
- **React** + **React Router** — roteamento;
- **[Redux Toolkit](https://redux-toolkit.js.org/)** — estado global;
- **[Refine](https://refine.dev/)** — framework de administração/CRUD sobre React.

## Escopo

- Interface da calculadora do **Regime Regular** (IBS + CBS, LC 214/2025);
- Consumo da API do backend com tratamento de `next_step` e erros estruturados;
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
