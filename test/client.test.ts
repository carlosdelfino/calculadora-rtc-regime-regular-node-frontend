/**
 * Verifica o contrato e as falhas do cliente HTTP com transporte injetável.
 * Mantém precisão decimal e regressões do navegador em testes determinísticos.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, ClientFactory } from '../src/api/client.ts';

test('RTC-006 cliente envia valores exatos e usa mesma origem', async () => {
  const client = ClientFactory.createCalculator(async (url, options) => {
    assert.equal(url, '/calculadora/base-calculo/cbs-ibs-mercadorias');
    assert.equal(options?.method, 'POST');
    assert.equal(JSON.parse(String(options?.body)).valorBem, '100.123456789');
    return Response.json({ baseCalculo: '100.123456789', nest_step: 'Revisar' });
  });
  assert.equal((await client.calculate('cbs-ibs-mercadorias', { anoFatoGerador: 2026, valorBem: '100.123456789' })).baseCalculo, '100.123456789');
});

test('RTC-006 regressão: transporte não recebe instância como receiver de fetch', async () => {
  const client = ClientFactory.createCalculator(async function (this: unknown) {
    assert.equal(this, undefined);
    return Response.json({ baseCalculo: '0.00', nest_step: 'Revisar' });
  });
  assert.equal((await client.calculate('is-mercadorias', { anoFatoGerador: 2027 })).baseCalculo, '0.00');
});

test('RTC-006 cliente preserva erros e orientação da API', async () => {
  const client = ClientFactory.createCalculator(async () => Response.json({ error: { code: 'INVALID_INPUT', message: 'Ano inválido', details: [{ field: 'anoFatoGerador' }] }, nest_step: 'Corrigir' }, { status: 422 }));
  await assert.rejects(() => client.calculate('is-mercadorias', { anoFatoGerador: 2026 }), (error: unknown) => error instanceof ApiError && error.code === 'INVALID_INPUT' && error.nextStep === 'Corrigir');
});

test('RTC-006 cliente rejeita resposta inesperada e propaga falhas de rede', async () => {
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({})).calculate('is-mercadorias', { anoFatoGerador: 2027 }), /inesperada/);
  await assert.rejects(() => ClientFactory.createCalculator(async () => { throw new Error('offline'); }).calculate('is-mercadorias', { anoFatoGerador: 2027 }), /offline/);
});
