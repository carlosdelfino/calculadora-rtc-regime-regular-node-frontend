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

test('RTC-052 cliente gera XML por documento e propaga rejeições e contratos inválidos', async () => {
  const roc = { objetos: [{ nObj: 1, tribCalc: { IBSCBS: { CST: '000', cClassTrib: '000001' } } }], total: { tribCalc: {} } };
  const client = ClientFactory.createCalculator(async (url, options) => {
    assert.equal(url, '/calculadora/xml/generate?tipo=cte-simplificado');
    assert.equal(options?.method, 'POST');
    assert.deepEqual(JSON.parse(String(options?.body)), roc);
    return Response.json({ tipo: 'cte-simplificado', xml: '<infCte/>', nest_step: 'Validar grupo' });
  });
  assert.equal((await client.gerarXml('cte-simplificado', roc)).xml, '<infCte/>');
  for (const payload of [null, [], {}, { tipo: 1, xml: 'x', nest_step: 'x' }, { tipo: 'nfe', xml: 1, nest_step: 'x' }, { tipo: 'nfe', xml: '<x/>' }]) {
    await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json(payload)).gerarXml('nfe', roc), /Resposta inesperada/);
  }
  const failure = ClientFactory.createCalculator(async () => Response.json({ error: { code: 'INVALID_ROC', message: 'Um item obrigatório.', details: [{ field: 'objetos' }] }, nest_step: 'Corrigir ROC' }, { status: 422 }));
  await assert.rejects(() => failure.gerarXml('cte', roc), (error: unknown) => error instanceof ApiError && error.code === 'INVALID_ROC' && error.nextStep === 'Corrigir ROC' && error.details[0].field === 'objetos');
});

test('RTC-054 cliente valida XML com application/xml e propaga XML_INVALIDO com posição', async () => {
  const client = ClientFactory.createCalculator(async (url, options) => {
    assert.equal(url, '/calculadora/xml/validate?tipo=nfse&subtipo=nota');
    assert.equal(options?.method, 'POST');
    assert.equal((options?.headers as Record<string, string>)['content-type'], 'application/xml');
    assert.equal(options?.body, '<NFSe/>');
    return Response.json({ valido: true, tipo: 'nfse', subtipo: 'nota', nest_step: 'ok' });
  });
  assert.equal((await client.validarXml('nfse', 'nota', '<NFSe/>')).valido, true);
  for (const payload of [null, [], { valido: false, tipo: 'nfe', nest_step: 'x' }, { valido: true, tipo: 1, nest_step: 'x' }, { valido: true, tipo: 'nfe' }]) {
    await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json(payload)).validarXml('nfe', 'grupo', '<a/>'), /Resposta inesperada/);
  }
  const falha = ClientFactory.createCalculator(async () => Response.json({ error: { code: 'XML_INVALIDO', message: 'Erro na linha 2, coluna 3', details: [{ field: 'xml', linha: 2, coluna: 3, regra: 'cvc-pattern-valid' }] }, nest_step: 'Corrigir' }, { status: 422 }));
  await assert.rejects(() => falha.validarXml('nfe', 'grupo', '<a/>'), (error: unknown) => error instanceof ApiError && error.code === 'XML_INVALIDO' && error.details[0].regra === 'cvc-pattern-valid' && error.details[0].linha === 2);
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({}, { status: 500 })).validarXml('nfe', 'grupo', '<a/>'), (error: unknown) => error instanceof ApiError && error.code === 'HTTP_ERROR');
});

test('RTC-036 cliente observabilidade preserva estados e rejeita contrato inválido', async () => {
  const input = { municipio: 2611606, itens: [] };
  const client = ClientFactory.createCalculator(async url => {
    assert.equal(url, '/calculadora/observabilidade/regime-geral');
    return Response.json({ objetos: [{ nObj: 1, estadoItem: 'INCONSISTENCIA_ENTRADA', erros: [] }], total: null, nest_step: 'Revisar' });
  });
  assert.equal((await client.calcularObservabilidade(input)).total, null);
  const invalid = ClientFactory.createCalculator(async () => Response.json({ objetos: [{}] }));
  await assert.rejects(() => invalid.calcularObservabilidade(input), /Resposta inesperada/);
  const failure = ClientFactory.createCalculator(async () => Response.json({ error: { code: 'INVALID_FIELD', message: 'Inválido', details: [] }, nest_step: 'Corrigir' }, { status: 400 }));
  await assert.rejects(() => failure.calcularObservabilidade(input), ApiError);
});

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

test('RTC-022 cliente de apoio NFS-e chama POSTs, GETs tipados e propaga erros', async () => {
  const chamadas: string[] = [];
  const client = ClientFactory.createCalculator(async url => {
    chamadas.push(String(url));
    if (String(url).endsWith('base-calculo')) return Response.json({ baseCalculo: 70.75, nest_step: 'ok' });
    if (String(url).endsWith('indicador-operacao/validate')) return Response.json({ valido: true, nbs: '115021000', cClassTrib: '000001', cIndOp: '100301', cTribNac: '0101', dataOcorrenciaFatoGerador: '2026-01-01', nest_step: 'ok' });
    if (String(url).includes('local-operacao')) return Response.json({ cIndOp: '100301', dataOcorrenciaFatoGerador: '2026-01-01', codigoLocalFornecimento: 11, localFornecimento: 'x', codigoLocalIncidencia: 2, localIncidencia: 'y', nest_step: 'ok' });
    if (String(url).includes('indicador-operacao')) return Response.json([{ cIndOp: '100301', tipoOperacao: 't', codigoLocalFornecimento: 11, localFornecimento: 'x', codigoLocalIncidencia: 2, localIncidencia: 'y', prestacaoServicoOnerosa: true, adquirenteExterior: false }]);
    if (String(url).includes('locais')) return Response.json([{ codigo: 1, descricao: 'x' }]);
    return Response.json([{ codigoSituacaoTributaria: '000', descricaoSituacaoTributaria: 's', codigoClassificacaoTributaria: '000001', descricaoClassificacaoTributaria: 'c' }]);
  });
  assert.equal((await client.calcularBaseNfse({ anoFatoGerador: 2026, valorServico: '100.00' })).baseCalculo, 70.75);
  assert.equal((await client.validarIndicadorOperacao({ nbs: '115021000', cClassTrib: '000001', cIndOp: '100301', cTribNac: '0101', dataOcorrenciaFatoGerador: '2026-01-01' })).valido, true);
  assert.equal((await client.consultarLocalOperacao('100301', '2026-01-01')).codigoLocalFornecimento, 11);
  assert.equal((await client.consultarIndicadoresOperacao('2026-01-01', '115021000'))[0].prestacaoServicoOnerosa, true);
  assert.equal((await client.consultarLocais('locais-fornecimento', 14))[0].codigo, 1);
  assert.equal((await client.consultarSituacoesClassificacoes('115021000', '2026-01-01'))[0].codigoClassificacaoTributaria, '000001');
  assert.ok(chamadas.some(url => url.includes('nbs=115021000')));
  for (const acao of [
    () => ClientFactory.createCalculator(async () => Response.json({ baseCalculo: '70.75', nest_step: 'x' })).calcularBaseNfse({ anoFatoGerador: 2026, valorServico: '1' }),
    () => ClientFactory.createCalculator(async () => Response.json({ valido: 'sim' })).validarIndicadorOperacao({ nbs: '1', cClassTrib: '1', cIndOp: '1', dataOcorrenciaFatoGerador: '2026-01-01' }),
    () => ClientFactory.createCalculator(async () => Response.json({})).consultarIndicadoresOperacao('2026-01-01'),
  ]) await assert.rejects(acao, /inesperada/);
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({ error: { code: 'NBS_NAO_ENCONTRADA', message: 'x', details: [] }, nest_step: 'Corrigir' }, { status: 404 })).consultarSituacoesClassificacoes('999999999', '2026-01-01'), (error: unknown) => error instanceof ApiError && error.code === 'NBS_NAO_ENCONTRADA');
});

test('RTC-006 cliente rejeita resposta inesperada e propaga falhas de rede', async () => {
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({})).calculate('is-mercadorias', { anoFatoGerador: 2027 }), /inesperada/);
  await assert.rejects(() => ClientFactory.createCalculator(async () => { throw new Error('offline'); }).calculate('is-mercadorias', { anoFatoGerador: 2027 }), /offline/);
});

test('RTC-023 cliente de dados abertos chama GETs tipados e propaga erros', async () => {
  const chamadas: string[] = [];
  const client = ClientFactory.createCalculator(async url => {
    chamadas.push(String(url));
    if (String(url).endsWith('/ufs')) return Response.json([{ codigo: 12, sigla: 'AC', nome: 'ACRE' }]);
    if (String(url).includes('ufs/municipios')) return Response.json([{ codigo: 1200013, nome: 'Acrelândia' }]);
    if (String(url).includes('ncm/vigentes')) return Response.json([{ ncm: '24021000', descricao: 'Cigarro' }]);
    if (String(url).includes('/ncm?')) return Response.json({ tributadoPeloImpostoSeletivo: true, temAliquotaAdValorem: false, temAliquotaAdRem: true, aliquotaAdValorem: null, aliquotaAdRem: 21.3, capitulo: 'Fumo', posicao: 'x', subposicao: 'y', item: 'z', subitem: 'w', unidade: 'VN', nest_step: 'ok' });
    if (String(url).includes('/nbs?')) return Response.json({ tributadoPeloImpostoSeletivo: false, temAliquotaAdValorem: false, aliquotaAdValorem: null, capitulo: 'a', posicao: 'b', subposicao1: 'c', subposicao2: 'd', item: 'e', nest_step: 'ok' });
    return Response.json([{ codigo: '115021000', descricao: 'Serviço' }]);
  });
  assert.equal((await client.consultarUfsAbertos())[0].sigla, 'AC');
  assert.equal((await client.consultarMunicipiosAbertos('AC'))[0].nome, 'Acrelândia');
  assert.equal((await client.consultarNcmAberto('24021000', '2027-01-01')).aliquotaAdRem, 21.3);
  assert.equal((await client.consultarNcmsVigentesAbertos('2026-01-01'))[0].ncm, '24021000');
  assert.equal((await client.consultarNbsAberto('115021000', '2026-01-01')).tributadoPeloImpostoSeletivo, false);
  assert.equal((await client.listarNbsAbertas('2026-01-01'))[0].codigo, '115021000');
  assert.equal((await client.listarNbsAplicaveisAbertas('000001', '2026-01-01'))[0].codigo, '115021000');
  assert.ok(chamadas.some(url => url.includes('siglaUf=AC')) && chamadas.some(url => url.includes('cClassTrib=000001')));
  for (const acao of [
    () => ClientFactory.createCalculator(async () => Response.json({})).consultarUfsAbertos(),
    () => ClientFactory.createCalculator(async () => Response.json({ tributadoPeloImpostoSeletivo: 'sim' })).consultarNcmAberto('24021000', '2027-01-01'),
    () => ClientFactory.createCalculator(async () => Response.json({})).listarNbsAbertas('2026-01-01'),
  ]) await assert.rejects(acao, /inesperada/);
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({ error: { code: 'NCM_NAO_ENCONTRADA', message: 'x', details: [] }, nest_step: 'Corrigir' }, { status: 404 })).consultarNcmAberto('99999999', '2026-01-01'), (error: unknown) => error instanceof ApiError && error.code === 'NCM_NAO_ENCONTRADA');
});

test('RTC-027 cliente de classificações monta rotas, propaga warning e valida contratos', async () => {
  const chamadas: string[] = [];
  const classificacao = { codigo: '200032', descricao: 'Medicamentos', incompativelComSuspensao: false, exigeGrupoDesoneracao: false, possuiPercentualReducao: true, indicaApropriacaoCreditoAdquirenteCbs: true, indicaApropriacaoCreditoAdquirenteIbs: true, indicaCreditoPresumidoFornecedor: false, indicaCreditoPresumidoAdquirente: false, percentualReducaoCbs: 60, tiposDfeClassificacao: [{ tipo: 55, sigla: 'NF-e', descricao: 'Nota' }] };
  const client = ClientFactory.createCalculator(async url => {
    const caminho = String(url);
    chamadas.push(caminho);
    if (caminho.includes('situacoes-tributarias')) return Response.json([{ id: 1, codigo: '000', descricao: 'Integral', classificacoesTributarias: [{ codigo: '000001', descricao: 'A' }] }]);
    if (caminho.includes('/class-trib/')) return Response.json({ ...classificacao, nest_step: 'ok' });
    if (caminho.includes('/NFS-e/')) return Response.json({ siglaDfeInformado: 'NFS-e', validoParaSiglaDfeInformado: false, exigeGrupoTributacaoRegular: false, permiteDiferimento: false, possibilidadeCreditoPresumido: false, exigeGrupoIbsCbs: true, nest_step: 'ok' });
    return Response.json([classificacao], { headers: caminho.includes('imposto-seletivo?') ? { 'x-warning-dados-simulados': '1' } : {} });
  });
  assert.equal((await client.consultarCstsComClassificacoes('cbs-ibs', '2027-01-01', 'NF-e'))[0].classificacoesTributarias[0].codigo, '000001');
  await client.consultarCstsComClassificacoes('is', '2027-01-01');
  assert.equal((await client.consultarClassificacoes('is', '2027-01-01')).dadosSimulados, 1);
  assert.equal((await client.consultarClassificacoes('cbs-ibs', '2026-01-01')).dadosSimulados, null);
  assert.equal((await client.consultarClassificacaoPorCodigo('cbs-ibs', '200032', '2026-01-01')).percentualReducaoCbs, 60);
  assert.equal((await client.consultarClassificacoesPorCst('is', '000', '2027-01-01')).length, 1);
  assert.equal((await client.consultarValidadeDfe('NFS-e', '200032', '2026-01-01')).validoParaSiglaDfeInformado, false);
  assert.deepEqual(chamadas, [
    '/calculadora/dados-abertos/situacoes-tributarias/cbs-ibs?siglaDfe=NF-e&data=2027-01-01',
    '/calculadora/dados-abertos/situacoes-tributarias/is?data=2027-01-01',
    '/calculadora/dados-abertos/classificacoes-tributarias/imposto-seletivo?data=2027-01-01',
    '/calculadora/dados-abertos/classificacoes-tributarias/cbs-ibs?data=2026-01-01',
    '/calculadora/dados-abertos/classificacoes-tributarias/cbs-ibs/class-trib/200032?data=2026-01-01',
    '/calculadora/dados-abertos/classificacoes-tributarias/imposto-seletivo/000?data=2027-01-01',
    '/calculadora/dados-abertos/classificacoes-tributarias/cbs-ibs/NFS-e/200032?data=2026-01-01',
  ]);
  for (const acao of [
    () => ClientFactory.createCalculator(async () => Response.json([{ codigo: '000' }])).consultarCstsComClassificacoes('cbs-ibs', '2026-01-01'),
    () => ClientFactory.createCalculator(async () => Response.json([{ codigo: '000001', possuiPercentualReducao: 'sim' }])).consultarClassificacoes('cbs-ibs', '2026-01-01'),
    () => ClientFactory.createCalculator(async () => Response.json({ codigo: '000001' })).consultarClassificacaoPorCodigo('is', '000001', '2027-01-01'),
    () => ClientFactory.createCalculator(async () => Response.json({ validoParaSiglaDfeInformado: true })).consultarValidadeDfe('NFE', '000001', '2026-01-01'),
  ]) await assert.rejects(acao, /inesperada/);
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({ error: { code: 'SIGLA_DFE_NAO_ENCONTRADA', message: 'Sigla DFe inválida: XX', details: [{ field: 'siglaDfe' }] }, nest_step: 'Corrigir' }, { status: 422 })).consultarValidadeDfe('XX', '000001', '2026-01-01'), (error: unknown) => error instanceof ApiError && error.code === 'SIGLA_DFE_NAO_ENCONTRADA');
});

test('RTC-029 cliente auxiliar chama GETs tipados, lê aviso e propaga erros', async () => {
  const chamadas: string[] = [];
  const client = ClientFactory.createCalculator(async url => {
    chamadas.push(String(url));
    if (String(url).includes('fundamentacoes-legais')) return Response.json([{ codigoClassificacaoTributaria: '000001', descricaoClassificacaoTributaria: 'd', codigoSituacaoTributaria: '000', descricaoSituacaoTributaria: 's', conjuntoTributo: 'CBS e IBS', texto: 'Regra Geral', textoCurto: 'LC 214/2025' }]);
    if (String(url).includes('aliquota-uf')) return new Response(JSON.stringify({ aliquotaReferencia: 0.1, aliquotaPropria: 0.2, formaAplicacao: 'PROPRIA', nest_step: 'ok' }), { headers: { 'content-type': 'application/json', 'x-warning-dados-simulados': '1' } });
    if (String(url).includes('dfe/grupos')) return Response.json([{ id: '1', titulo: 'MERCADORIAS', tipos: [{ codigo: 'NFE', titulo: 't', modelo: '55', ordem: 1, suportado: true, permiteNcmZero: true }], ordem: 1 }]);
    if (String(url).includes('ator/grupos')) return Response.json([{ id: 1, descricao: 'g', ordem: 1, atores: [{ id: 22, descricao: 'a', ordem: 1 }] }]);
    if (String(url).includes('nomenclatura')) return Response.json({ siglaDfe: 'NF-e', cClassTrib: '200038', data: '2026-06-01', nomenclatura: 'EXCECAO_NCM', obrigatorio: true, ncmOpcional: false, nbsOpcional: false, nest_step: 'ok' });
    if (String(url).includes('transferencias-ibs')) return Response.json([{ valor: 100, inicioVigencia: '2027-01-01' }]);
    if (String(url).includes('nbs-aplicavel')) return Response.json({ cClassTrib: '200028', nbs: '122012000', dataOcorrenciaFatoGerador: '2026-06-01', valido: true, nest_step: 'ok' });
    if (String(url).includes('ncm-aplicavel')) return Response.json({ cClassTrib: '200003', ncm: '10064000', dataOcorrenciaFatoGerador: '2026-06-01', valido: false, nest_step: 'ok' });
    if (String(url).includes('/nbs?')) return Response.json(['200028']);
    if (String(url).includes('por-atores')) return Response.json([]);
    if (String(url).includes('versao')) return Response.json({ versaoApp: '0.9.0', descricaoVersaoApp: '0.9.0', versaoDb: 'V0074', descricaoVersaoDb: 'd', dataVersaoDb: '2026-11-26 00:00:00', ambiente: 'online', nest_step: 'ok' });
    return Response.json({}, { status: 404 });
  });
  assert.equal((await client.consultarFundamentacoesLegais('2026-06-01'))[0].texto, 'Regra Geral');
  const aliquota = await client.consultarAliquota('uf', '33', '2026-06-01');
  assert.equal(aliquota.item.aliquotaPropria, 0.2);
  assert.equal(aliquota.dadosSimulados, 1);
  assert.equal((await client.consultarGruposDfe('2026-06-01'))[0].tipos[0].codigo, 'NFE');
  assert.equal((await client.consultarGruposAtores('2026-06-01', 'FORNECEDOR'))[0].atores[0].id, 22);
  assert.equal((await client.consultarNomenclatura('NF-e', '200038', '2026-06-01')).nomenclatura, 'EXCECAO_NCM');
  assert.equal((await client.consultarHistorico('transferencias-ibs'))[0].valor, 100);
  assert.equal((await client.validarAplicavel('nbs', '200028', '122012000', '2026-06-01')).valido, true);
  assert.equal((await client.validarAplicavel('ncm', '200003', '99999999', '2026-06-01')).valido, false);
  assert.deepEqual(await client.listarClassificacoesPorNbs('122012000', '2026-06-01'), ['200028']);
  assert.deepEqual(await client.consultarClassificacoesPorAtores('2026-06-01', { fornecedor: '22' }), []);
  assert.equal((await client.consultarVersao()).versaoDb, 'V0074');
  assert.ok(chamadas.some(url => url.includes('codigoUf=33')) && chamadas.some(url => url.includes('papel=FORNECEDOR')) && chamadas.some(url => url.includes('nbs=122012000')));
  for (const acao of [
    () => ClientFactory.createCalculator(async () => Response.json({})).consultarFundamentacoesLegais('2026-06-01'),
    () => ClientFactory.createCalculator(async () => Response.json({ aliquotaReferencia: 'x' })).consultarAliquota('uniao', undefined, '2026-06-01'),
    () => ClientFactory.createCalculator(async () => Response.json({ valido: 'sim' })).validarAplicavel('nbs', '200028', '122012000', '2026-06-01'),
    () => ClientFactory.createCalculator(async () => Response.json({})).consultarVersao(),
  ]) await assert.rejects(acao, /inesperada/);
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({ error: { code: 'NBS_NAO_ENCONTRADA', message: 'x', details: [] }, nest_step: 'Corrigir' }, { status: 404 })).listarClassificacoesPorNbs('115122000', '2026-06-01'), (error: unknown) => error instanceof ApiError && error.code === 'NBS_NAO_ENCONTRADA');
});

test('RTC-031 cliente operacional: erros, download e status de versão', async () => {
  const chamadas: string[] = [];
  const client = ClientFactory.createCalculator(async url => {
    chamadas.push(String(url));
    if (String(url).includes('observabilidade/erros')) return Response.json({ codigo: 'REG-005', titulo: 'Classificação tributária não encontrada', descricao: 'd', nest_step: 'ok' });
    if (String(url).includes('platform=linux')) return new Response(null, { status: 204 });
    if (String(url).includes('download/url')) return Response.json({ downloadUrl: 'https://exemplo.com/rtc.zip', nest_step: 'ok' });
    if (String(url).includes('versao/status')) return Response.json({ aplicacaoAtualizada: false, dbAtualizada: true, dataDbAtualizada: true, versaoAplicacaoLocal: '0.9.0', versaoAplicacaoRemota: '0.9.1', versaoDbLocal: 'V0074', versaoDbRemota: 'V0074', dataDbLocal: '2026-11-26', dataDbRemota: '2026-11-26', nest_step: 'ok' });
    return Response.json({}, { status: 404 });
  });
  assert.equal((await client.consultarErro('REG-005')).titulo, 'Classificação tributária não encontrada');
  assert.equal((await client.resolverUrlDownload('windows')).downloadUrl, 'https://exemplo.com/rtc.zip');
  assert.equal((await client.resolverUrlDownload('linux')).downloadUrl, null);
  const status = await client.consultarStatusVersao();
  assert.equal(status.aplicacaoAtualizada, false);
  assert.equal(status.versaoAplicacaoRemota, '0.9.1');
  assert.ok(chamadas.some(url => url.includes('codigo=REG-005')) && chamadas.some(url => url.includes('platform=windows')) && chamadas.some(url => url.includes('/versao/status')));
  for (const acao of [
    () => ClientFactory.createCalculator(async () => Response.json({ codigo: 1 })).consultarErro('REG-005'),
    () => ClientFactory.createCalculator(async () => Response.json({ downloadUrl: 42 })).resolverUrlDownload('windows'),
    () => ClientFactory.createCalculator(async () => Response.json({ aplicacaoAtualizada: 'sim' })).consultarStatusVersao(),
  ]) await assert.rejects(acao, /inesperada/);
  await assert.rejects(() => ClientFactory.createCalculator(async () => Response.json({ error: { code: 'NOT_FOUND', message: 'plataforma', details: [] }, nest_step: 'Corrigir' }, { status: 404 })).resolverUrlDownload('msdos'), (error: unknown) => error instanceof ApiError && error.code === 'NOT_FOUND');
});

test('RTC-034 cliente regime-geral: apuração ROC e validação de resposta', async () => {
  const chamadas: { url: string; body: unknown }[] = [];
  const roc = {
    oper: null,
    objetos: [{
      nObj: 1, calculoSimulado: false,
      tribCalc: { IS: null, IBSCBS: { CST: '000', cClassTrib: '000001', gIBSCBS: { vBC: 100, gCBS: { pCBS: 0.9, gDif: null, gDevTrib: null, gRed: null, vCBS: 0.9 }, gIBSUF: { pIBSUF: 0.1, gDif: null, gDevTrib: null, gRed: null, vIBSUF: 0.1 }, gIBSMun: { pIBSMun: 0, gDif: null, gDevTrib: null, gRed: null, vIBSMun: 0 }, vIBS: 0.1, gTribRegular: null, gTribCompraGov: null }, gIBSCBSMono: null, memoriaCalculo: { cbs: 'texto', ibsUF: 'texto', ibsMun: 'texto' } } },
    }],
    total: { tribCalc: { ISTot: null, IBSCBSTot: { vBCIBSCBS: 100, gIBS: {}, gCBS: {}, gMono: {} } } },
    nest_step: 'ok',
  };
  const client = ClientFactory.createCalculator(async (url, init) => {
    chamadas.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return Response.json(roc);
  });
  const resultado = await client.calcularRegimeGeral({ municipio: 2611606, uf: 'PE', tpDoc: 55, dhFatoGerador: '2026-01-15T10:00:00', itens: [{ numero: 1, ncm: '04011010', cst: '000', cClassTrib: '000001', baseCalculo: '100.00' }] });
  assert.equal(resultado.objetos[0].tribCalc.IBSCBS?.gIBSCBS?.gCBS?.vCBS, 0.9);
  assert.equal(chamadas[0].url, '/calculadora/regime-geral');
  assert.equal((chamadas[0].body as { itens: { ncm: string }[] }).itens[0].ncm, '04011010');
  await assert.rejects(
    () => ClientFactory.createCalculator(async () => Response.json({ objetos: 'x' })).calcularRegimeGeral({ municipio: 1, itens: [] }),
    /inesperada/,
  );
  await assert.rejects(
    () => ClientFactory.createCalculator(async () => Response.json({ error: { code: 'BUSINESS_VALIDATION', message: 'NCM e NBS', details: [] }, nest_step: 'Corrigir' }, { status: 422 })).calcularRegimeGeral({ municipio: 1, itens: [] }),
    (error: unknown) => error instanceof ApiError && error.code === 'BUSINESS_VALIDATION',
  );
});
