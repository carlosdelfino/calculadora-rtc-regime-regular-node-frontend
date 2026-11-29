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

test('RTC-013 cliente unificado preserva contexto, decimais, bases e avisos', async () => {
  const client = ClientFactory.createCalculator(async (url, options) => {
    assert.equal(url, '/calculadora/base-calculo/base-calculo-unificada');
    assert.equal(JSON.parse(String(options?.body)).vProd, '1.005');
    return Response.json({ baseRG: '1.00', baseIS: '1.00', baseSN: '1.00', avisos: ['Campo ignorado'], nest_step: 'Revisar avisos' });
  });
  assert.deepEqual((await client.calculateUnified({ anoFatoGerador: 2026, tipoDocumento: 55, natureza: 'bem', vProd: '1.005' })).avisos, ['Campo ignorado']);
  for (const payload of [null, [], {}, { baseRG: '1.00', baseIS: '1.00', baseSN: '1.00', avisos: [123], nest_step: 'Revisar' }]) {
    await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json(payload)).calculateUnified({ anoFatoGerador: 2026, tipoDocumento: 55, natureza: 'bem' }), /inesperada/);
  }
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({ error: { code: 'INVALID_INPUT', message: 'Modelo inválido', details: [] }, nest_step: 'Corrigir' }, { status: 422 })).calculateUnified({ anoFatoGerador: 2026, tipoDocumento: 55, natureza: 'bem' }), ApiError);
});

test('RTC-018 cliente NFS-e preserva contexto, documentos, bases nulas e erros de negócio', async () => {
  const client = ClientFactory.createCalculator(async (url, options) => {
    assert.equal(url, '/calculadora/base-calculo/base-calculo-unificada-nfse');
    const body = JSON.parse(String(options?.body));
    assert.equal(body.documentos[0].vAjusteAplic, '0.005');
    assert.equal(body.locacao.pCopropriedade, '10.5');
    return Response.json({ baseRG: null, baseSN: '99.50', avisos: ['E1302 MEI'], erros: [{ codigo: 'EXXX-REGAP', mensagem: 'Regime ausente' }], nest_step: 'Revisar' });
  });
  const result = await client.calculateNfse({ anoFatoGerador: 2026, opSimpNac: 3, situacao: 'locacao9903', locacao: { pCopropriedade: '10.5', vTotOper: '1000', vDescIncondTot: '5', somaAjustesLocImoveis: '5' }, documentos: [{ tpAjusteBC: '101', vAjusteAplic: '0.005' }] });
  assert.equal(result.baseRG, null); assert.equal(result.baseSN, '99.50'); assert.equal(result.erros[0].codigo, 'EXXX-REGAP');
  for (const payload of [{ baseRG: 1, baseSN: '1.00', avisos: [], erros: [], nest_step: 'x' }, { baseRG: '1.00', baseSN: '1.00', avisos: [], erros: [{ codigo: 1, mensagem: 'x' }], nest_step: 'x' }, { baseRG: '1.00', baseSN: '1.00', avisos: [], erros: [] }]) {
    await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json(payload)).calculateNfse({ anoFatoGerador: 2026, opSimpNac: 1, situacao: 'comum' }), /inesperada/);
  }
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({ error: { code: 'INVALID_INPUT', message: 'locacao obrigatória', details: [{ field: 'locacao' }] }, nest_step: 'Corrigir' }, { status: 422 })).calculateNfse({ anoFatoGerador: 2026, opSimpNac: 1, situacao: 'locacao9903' }), ApiError);
});

test('RTC-020 cliente de pedágio serializa trechos, lê aviso e valida a resposta', async () => {
  const tributo = { aliquota: 0.9, aliquotaEfetiva: 0.09, tributoCalculado: 0.18 };
  const trecho = { numero: 1, municipio: 1200013, uf: 'AC', baseCalculo: 200, extensaoTrecho: 10, cbs: tributo, ibsEstadual: tributo, ibsMunicipal: tributo };
  const total = { baseCalculo: 200, valorApurado: 1.8, valorDevido: 1.8, valorTributo: 1.8 };
  const client = ClientFactory.createCalculator(async (url, options) => {
    assert.equal(url, '/calculadora/pedagio');
    const body = JSON.parse(String(options?.body));
    assert.equal(body.trechos[0].extensao, '10.5');
    assert.equal(body.codigoMunicipioOrigem, 1200013);
    return new Response(JSON.stringify({ trechos: [trecho], total: { cbsTotal: total, ibsEstadualTotal: total, ibsMunicipalTotal: total }, nest_step: 'Revisar' }), { status: 200, headers: { 'content-type': 'application/json', 'x-warning-dados-simulados': '1' } });
  });
  const input = { dataHoraEmissao: '2026-06-03T03:00:00-03:00', codigoMunicipioOrigem: 1200013, ufMunicipioOrigem: 'AC', cst: '000', cClassTrib: '000002', baseCalculo: '200', trechos: [{ numero: 1, municipio: 1200013, uf: 'AC', extensao: '10.5' }] };
  const result = await client.calculatePedagio(input);
  assert.equal(result.dadosSimulados, 1);
  assert.equal(result.trechos[0].cbs.tributoCalculado, 0.18);
  for (const payload of [{ trechos: 'x', total: {}, nest_step: 'x' }, { trechos: [], nest_step: 'x' }, { trechos: [{ ...trecho, cbs: { aliquota: 'x' } }], total: { cbsTotal: total, ibsEstadualTotal: total, ibsMunicipalTotal: total }, nest_step: 'x' }]) {
    await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json(payload)).calculatePedagio(input), /inesperada/);
  }
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({ error: { code: 'MUNICIPIO_NAO_ENCONTRADO', message: 'inexistente', details: [] }, nest_step: 'Corrigir' }, { status: 404 })).calculatePedagio(input), (error: unknown) => error instanceof ApiError && error.code === 'MUNICIPIO_NAO_ENCONTRADO');
});

test('RTC-006 cliente rejeita resposta inesperada e propaga falhas de rede', async () => {
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({})).calculate('is-mercadorias', { anoFatoGerador: 2027 }), /inesperada/);
  await assert.rejects(() => ClientFactory.createCalculator(async () => { throw new Error('offline'); }).calculate('is-mercadorias', { anoFatoGerador: 2027 }), /offline/);
});
