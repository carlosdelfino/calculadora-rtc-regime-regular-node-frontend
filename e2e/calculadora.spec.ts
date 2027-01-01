/**
 * Valida os exemplos completos no navegador contra backend real.
 * Exercita sucesso, rejeição fiscal, navegação e layout móvel do build publicado.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { test, expect } from '@playwright/test';

test('RTC-036 RTC-040 observabilidade mostra sucesso, VAL e REG no mesmo lote', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Regime geral', exact: true }).click();
  await page.getByRole('button', { name: 'Executar lote misto' }).click();
  const result = page.getByRole('region', { name: 'Resultado do lote' });
  await expect(result).toContainText('Item 1: CALCULADO');
  await expect(result).toContainText('Item 2: INCONSISTENCIA_ENTRADA');
  await expect(result).toContainText('Item 3: INCONSISTENCIA_ENTRADA');
  await expect(result).toContainText('#/itens/1');
  await expect(result).toContainText('VAL-009');
  await expect(result).toContainText('#/itens/2/cClassTrib');
  await expect(result).toContainText('REG-005');
  await expect(result).toContainText('REG-001');
  await expect(result).toContainText('REG-004');
  await expect(result).toContainText('Item 5: INCONSISTENCIA_ENTRADA');
  await expect(result).toContainText('Item 6: INCONSISTENCIA_ENTRADA');
  await expect(result).toContainText('REG-025');
  await expect(result).toContainText('#/itens/5/baseCalculo');
  await expect(result).toContainText('Item 7: INCONSISTENCIA_ENTRADA');
  await expect(result).toContainText('REG-022');
  await expect(result).toContainText('#/itens/6/tributacaoRegular');
});

test('RTC-006 RTC-007 build servido pelo backend calcula CBS/IBS e IS', async ({ page }) => {
  const failures: string[] = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Calculadora RTC', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Calcular base' }).click();
  await expect(page.locator('output')).toHaveText('R$ 105.00');
  await page.getByRole('button', { name: 'Imposto Seletivo', exact: true }).click();
  await page.getByLabel('Bonificação', { exact: true }).fill('5.00');
  await page.getByRole('button', { name: 'Calcular base' }).click();
  await expect(page.locator('output')).toHaveText('R$ 100.00');
  await page.getByLabel('Bonificação', { exact: true }).fill('500.00');
  await page.getByRole('button', { name: 'Calcular base' }).click();
  await expect(page.getByRole('alert')).toContainText('Base de cálculo não pode ser negativa');
  expect(failures).toEqual([]);
});

test('RTC-013 bases unificadas mostram três resultados, avisos e cenários restauráveis', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Bases unificadas', exact: true }).click();
  await page.getByRole('button', { name: 'Calcular bases unificadas' }).click();
  await expect(page.getByLabel('Base RG', { exact: true })).toHaveText('R$ 850.00');
  await expect(page.getByLabel('Base SN', { exact: true })).toHaveText('R$ 1030.00');
  await page.getByLabel('Cenário de exemplo').selectOption('1');
  await expect(page.getByLabel('Base RG', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Calcular bases unificadas' }).click();
  await expect(page.getByLabel('Base RG', { exact: true })).toHaveText('R$ 830.00');
  await expect(page.getByRole('region', { name: 'Avisos do cálculo' })).toContainText('documento modelo 65');
  await page.getByLabel('Produtos ou serviços (vProd)', { exact: true }).fill('200');
  await page.getByRole('button', { name: 'Restaurar cenário' }).click();
  await expect(page.getByLabel('Produtos ou serviços (vProd)', { exact: true })).toHaveValue('1000');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('RTC-013 formulário unificado recupera estado após falha de transporte', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Bases unificadas', exact: true }).click();
  await page.route('**/base-calculo-unificada', route => route.abort());
  await page.getByRole('button', { name: 'Calcular bases unificadas' }).click();
  await expect(page.getByRole('alert')).toContainText('Não foi possível acessar a API');
  await expect(page.getByRole('button', { name: 'Calcular bases unificadas' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'CBS / IBS', exact: true })).toBeEnabled();
});

test('RTC-018 bases NFS-e mostram cenários, documentos editáveis e erros de negócio', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Bases NFS-e', exact: true }).click();
  await page.getByRole('button', { name: 'Calcular bases NFS-e' }).click();
  await expect(page.getByLabel('Base RG', { exact: true })).toHaveText('R$ 80.00');
  await expect(page.getByLabel('Base SN', { exact: true })).toHaveText('não aplicável');
  await page.getByLabel('Cenário de exemplo').selectOption('1');
  await page.getByRole('button', { name: 'Calcular bases NFS-e' }).click();
  await expect(page.getByLabel('Base RG', { exact: true })).toHaveText('R$ 456.35');
  await expect(page.getByLabel('Base SN', { exact: true })).toHaveText('R$ 460.00');
  await page.getByRole('button', { name: 'Remover' }).first().click();
  await page.getByRole('button', { name: 'Calcular bases NFS-e' }).click();
  await expect(page.getByLabel('Base RG', { exact: true })).toHaveText('R$ 461.35');
  await page.getByLabel('Cenário de exemplo').selectOption('2');
  await page.getByRole('button', { name: 'Calcular bases NFS-e' }).click();
  await expect(page.getByLabel('Base RG', { exact: true })).toHaveText('R$ 89.00');
  await page.getByLabel('Cenário de exemplo').selectOption('3');
  await page.getByRole('button', { name: 'Calcular bases NFS-e' }).click();
  await expect(page.getByLabel('Base RG', { exact: true })).toHaveText('não aplicável');
  await expect(page.getByRole('region', { name: 'Avisos do cálculo' })).toContainText('E1302');
});

test('RTC-018 formulário NFS-e apresenta erros estruturais e recupera o estado', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Bases NFS-e', exact: true }).click();
  await page.getByLabel('Situação da operação').selectOption('locacao9903');
  await page.getByRole('button', { name: 'Calcular bases NFS-e' }).click();
  await expect(page.getByRole('alert')).toContainText('locacao');
  await expect(page.getByRole('button', { name: 'Calcular bases NFS-e' })).toBeEnabled();
  await page.route('**/base-calculo-unificada-nfse', route => route.abort());
  await page.getByLabel('Situação da operação').selectOption('comum');
  await page.getByRole('button', { name: 'Calcular bases NFS-e' }).click();
  await expect(page.getByRole('alert')).toContainText('Não foi possível acessar a API');
});

test('RTC-020 pedágio rateia trechos, mostra totais e recupera de erros', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pedágio', exact: true }).click();
  await page.getByRole('button', { name: 'Calcular pedágio' }).click();
  await expect(page.getByLabel('Total CBS', { exact: true })).toHaveText('R$ 1.80');
  await expect(page.getByLabel('Total IBS estadual', { exact: true })).toHaveText('R$ 0.20');
  await page.getByLabel('Cenário de exemplo').selectOption('1');
  await page.getByRole('button', { name: 'Calcular pedágio' }).click();
  await expect(page.getByLabel('Total CBS', { exact: true })).toHaveText('R$ 0.30');
  await page.getByRole('button', { name: 'Adicionar trecho' }).click();
  await page.getByLabel('Extensão do trecho').last().fill('5');
  await page.getByRole('button', { name: 'Calcular pedágio' }).click();
  await expect(page.getByLabel('Total CBS', { exact: true })).toHaveText('R$ 0.30');
  await page.getByLabel('Cenário de exemplo').selectOption('2');
  await page.getByRole('button', { name: 'Calcular pedágio' }).click();
  await expect(page.getByRole('alert')).toContainText('MUNICIPIO_NAO_PERTENCE_UF');
  await page.getByLabel('Cenário de exemplo').selectOption('3');
  await page.getByRole('button', { name: 'Calcular pedágio' }).click();
  await expect(page.getByRole('alert')).toContainText('ALIQUOTA_NAO_ENCONTRADA');
  await page.route('**/calculadora/pedagio', route => route.abort());
  await page.getByLabel('Cenário de exemplo').selectOption('0');
  await page.getByRole('button', { name: 'Calcular pedágio' }).click();
  await expect(page.getByRole('alert')).toContainText('Não foi possível acessar a API');
  await expect(page.getByRole('button', { name: 'Calcular pedágio' })).toBeEnabled();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('RTC-022 apoio NFS-e calcula base, valida combinação e consulta catálogo', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Apoio NFS-e', exact: true }).click();
  await page.getByRole('button', { name: 'Calcular base' }).click();
  await expect(page.locator('output').first()).toHaveText('R$ 70.75');
  await page.getByLabel('Cenário da base').selectOption('2');
  await page.getByRole('button', { name: 'Calcular base' }).click();
  await expect(page.getByRole('alert')).toContainText('Base de cálculo não pode ser negativa');
  await page.getByRole('button', { name: 'Validar combinação' }).click();
  await expect(page.locator('output').first()).toHaveText('Combinação válida');
  await page.getByRole('button', { name: 'Consultar' }).click();
  await expect(page.locator('output').first()).toContainText('Local do domicílio principal do adquirente');
  await page.getByLabel('Consulta', { exact: true }).selectOption('situacoes');
  await page.getByRole('button', { name: 'Consultar' }).click();
  await expect(page.getByRole('table')).toContainText('Tributação integral');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('RTC-007 SPA não intercepta API e se adapta a celular', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/exemplos/base-calculo');
  await expect(page.getByRole('button', { name: 'Calcular base' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const missing = await request.get('/calculadora/inexistente', { headers: { accept: 'text/html' } });
  expect(missing.status()).toBe(404);
  expect((await missing.json()).error.code).toBe('NOT_FOUND');
  expect((await request.get('/assets/missing.js')).status()).toBe(404);
});

test('RTC-024 dados abertos consulta NCM tributado e lista NBS aplicáveis', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Dados abertos', exact: true }).click();
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.locator('output').first()).toHaveText('sim');
  await expect(page.locator('.base-results')).toContainText('não definida em lei (VN)');
  await page.getByLabel('Listagem', { exact: true }).selectOption('aplicaveis');
  await page.getByRole('button', { name: 'Listar' }).click();
  await expect(page.locator('output').first()).toContainText('NBS');
  await page.getByLabel('Nomenclatura', { exact: true }).selectOption('nbs');
  await page.getByLabel('Código', { exact: true }).fill('115021000');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.locator('output').first()).toHaveText('não');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('RTC-027 classificações detalham cClassTrib, validam DF-e e listam árvore CST', async ({ page }) => {
  const failures: string[] = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Classificações', exact: true }).click();
  await page.getByRole('button', { name: 'Detalhar' }).click();
  const resultado = page.locator('aside');
  await expect(resultado.locator('.base-results')).toContainText('60% / 60% / 60%');
  await expect(resultado.locator('.base-results')).toContainText('NF-e (55)');
  await page.getByRole('button', { name: 'Validar para DF-e' }).click();
  await expect(resultado.locator('output').first()).toHaveText('não');
  await page.getByLabel('DF-e para validação').selectOption('NF-e');
  await page.getByRole('button', { name: 'Validar para DF-e' }).click();
  await expect(resultado.locator('output').first()).toHaveText('sim');
  await page.getByLabel('Filtrar por DF-e').selectOption('NF-e');
  await page.getByRole('button', { name: 'Listar' }).click();
  await expect(resultado.locator('output').first()).toContainText('CSTs');
  await expect(resultado.locator('summary').first()).toContainText('000 · Tributação integral');
  await page.getByLabel('Cenário de uso').selectOption({ label: 'Imposto Seletivo (000001) · 2027' });
  await page.getByLabel('Visão').selectOption('todas');
  await page.getByRole('button', { name: 'Listar' }).click();
  await expect(resultado.locator('.notice')).toContainText('x-warning-dados-simulados = 1');
  await page.getByLabel('Cenário de uso').selectOption({ label: 'Classificação inexistente · erro 404' });
  await page.getByRole('button', { name: 'Detalhar' }).click();
  await expect(page.getByRole('alert')).toContainText('CLASSIFICACAO_NAO_ENCONTRADA');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(failures).toEqual([]);
});

test('RTC-029 auxiliares: nomenclatura, validador NBS, alíquota e catálogos', async ({ page }) => {
  const failures: string[] = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Auxiliares', exact: true }).click();
  const resultado = page.locator('aside');
  // nomenclatura: exceção NCM em NF-e (cenário restaurado por padrão)
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(resultado.locator('.base-results')).toContainText('EXCECAO_NCM');
  // validador NBS aplicável
  await page.getByLabel('Operação', { exact: true }).selectOption('aplicavel');
  await page.getByLabel('cClassTrib', { exact: true }).fill('200028');
  await page.getByLabel('Código', { exact: true }).fill('122012000');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(resultado.locator('output').first()).toHaveText('sim');
  await page.getByLabel('Código', { exact: true }).fill('122012001');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(resultado.locator('output').first()).toHaveText('não');
  // alíquota de UF
  await page.getByLabel('Operação', { exact: true }).selectOption('aliquota');
  await page.getByLabel('Ente', { exact: true }).selectOption('uf');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(resultado.locator('.base-results')).toContainText('0.1%');
  // catálogos
  await page.getByLabel('Listagem', { exact: true }).selectOption('versao');
  await page.getByRole('button', { name: 'Listar' }).click();
  await expect(resultado.locator('.base-results')).toContainText('V0078');
  await page.getByLabel('Listagem', { exact: true }).selectOption('dfe');
  await page.getByRole('button', { name: 'Listar' }).click();
  await expect(resultado.locator('output').first()).toContainText('grupos de DF-e');
  await page.getByLabel('Listagem', { exact: true }).selectOption('porNbs');
  await page.getByLabel('NBS', { exact: true }).fill('122012000');
  await page.getByRole('button', { name: 'Listar' }).click();
  await expect(resultado.locator('output').first()).toContainText('classificações');
  // erro 404: NBS inexistente
  await page.getByLabel('NBS', { exact: true }).fill('115122000');
  await page.getByRole('button', { name: 'Listar' }).click();
  await expect(page.getByRole('alert')).toContainText('NBS_NAO_ENCONTRADA');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(failures).toEqual([]);
});

test('RTC-031 operacional: catálogo de erros, download e status de versão', async ({ page }) => {
  const failures: string[] = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Operacional', exact: true }).click();
  const resultado = page.locator('aside');
  // catálogo de erros: REG-005 restaurado por padrão
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(resultado.locator('.base-results')).toContainText('REG-005');
  await expect(resultado.locator('.base-results')).toContainText('Classificação tributária não encontrada');
  // código inexistente → 404
  await page.getByLabel('Código', { exact: true }).fill('REG-017');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('NOT_FOUND');
  // download: sem plataformas configuradas → 404
  await page.getByLabel('Operação', { exact: true }).selectOption('download');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('NOT_FOUND');
  // status de versão: comparativo local × online (remota pode estar indisponível)
  await page.getByLabel('Operação', { exact: true }).selectOption('versao');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(resultado.locator('.base-results')).toContainText('Aplicação');
  await expect(resultado.locator('.base-results')).toContainText(/atualizada|desatualizada|indisponível/);
  expect(failures).toEqual([]);
});

test('RTC-034 regime-geral: apuração integral, nominais e erros de validação', async ({ page }) => {
  const failures: string[] = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Regime geral', exact: true }).click();
  const resultado = page.locator('aside');
  // cenário padrão: tributação integral 2026 → CBS 0,9% + IBS UF 0,1%
  await page.getByRole('button', { name: 'Apurar tributos', exact: true }).click();
  await expect(resultado.locator('.base-results')).toContainText('Base de cálculo');
  await expect(resultado.locator('.base-results')).toContainText('0.9');
  await expect(resultado.locator('.base-results')).toContainText('0.1');
  await expect(resultado.getByText('LC 214/2025').first()).toBeVisible();
  // 2027: alíquotas de referência do catálogo (Java 1.8.0), sem nominais
  await page.getByText('Cenários restauráveis').click();
  await page.getByRole('button', { name: 'Alíquotas de referência 2027 (catálogo)' }).click();
  await page.getByRole('button', { name: 'Apurar tributos', exact: true }).click();
  await expect(resultado.locator('.base-results')).toContainText('10.4');
  // alíquotas nominais 2028 marcam o item como simulado
  await page.getByRole('button', { name: 'Alíquotas nominais 2028 (simulado)' }).click();
  await page.getByRole('button', { name: 'Apurar tributos', exact: true }).click();
  await expect(resultado.locator('.base-results')).toContainText('Simulado');
  // erro de negócio: NCM e NBS simultâneos → 422
  await page.getByRole('button', { name: 'Erro: NCM e NBS simultâneos' }).click();
  await page.getByRole('button', { name: 'Apurar tributos', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('BUSINESS_VALIDATION');
  // classificação inexistente → 404
  await page.getByRole('button', { name: 'Erro: classificação inexistente' }).click();
  await page.getByRole('button', { name: 'Apurar tributos', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('NOT_FOUND');
  expect(failures).toEqual([]);
});

test('RTC-046 observabilidade expõe erros globais como lista no leiaute ErroDetalhe', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Regime geral', exact: true }).click();
  await page.getByRole('button', { name: 'Executar com erro global' }).click();
  const result = page.getByRole('region', { name: 'Erros globais' });
  await expect(result).toContainText('HTTP 422');
  await expect(result).toContainText('REG-01');
  await expect(result).toContainText('#/municipio');
});

test('RTC-052 operacional gera XML de NF-e, NF3e, BPe TM e rejeita CT-e com dois itens', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Operacional', exact: true }).click();
  await page.getByLabel('Operação').selectOption('gerar-xml');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  const resultado = page.getByRole('region', { name: 'XML gerado' });
  await expect(resultado).toContainText('<infNFe xmlns="http://www.portalfiscal.inf.br/nfe">');
  await expect(resultado).toContainText('<det nItem="1">');
  await expect(resultado).toContainText('<vBC>100.00</vBC>');
  await expect(resultado.locator('infNFe')).toHaveCount(0);
  await page.getByText('Cenários restauráveis', { exact: true }).click();
  await page.getByRole('button', { name: 'NF3e com dois itens', exact: true }).click();
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(resultado).toContainText('<infNF3e xmlns="http://www.portalfiscal.inf.br/nf3e">');
  await expect(resultado).toContainText('<det nItem="2">');
  await page.getByRole('button', { name: 'BPe TM com compra governamental', exact: true }).click();
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(resultado).toContainText('<det nViagem="1">');
  await expect(resultado).toContainText('<pRedutor>60.00</pRedutor>');
  await page.getByRole('button', { name: 'CT-e com dois itens (erro)', exact: true }).click();
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('INVALID_ROC');
  await expect(resultado).toHaveCount(0);
  await page.getByLabel('ROC em JSON').fill('{');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('JSON do ROC inválido');
});

test('RTC-054 operacional valida XML contra XSD, mostra regra e posição dos erros', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Operacional', exact: true }).click();
  await page.getByLabel('Operação').selectOption('validar-xml');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.getByLabel('Resultado da validação')).toContainText('XML válido (nfe/grupo)');
  await page.getByText('Cenários restauráveis', { exact: true }).click();
  await page.getByRole('button', { name: 'Validar grupo NF-e com CST inválido (erro)', exact: true }).click();
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('XML_INVALIDO');
  await expect(page.getByRole('alert')).toContainText('linha 6, coluna 9');
  await expect(page.getByRole('alert')).toContainText('regra cvc-pattern-valid');
  await page.getByRole('button', { name: 'Validar grupo NF-e como nota (erro)', exact: true }).click();
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('cvc-elt.1.a');
  await page.getByLabel('Operação').selectOption('gerar-xml');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  const gerado = await page.getByRole('region', { name: 'XML gerado' }).locator('pre').textContent();
  await page.getByLabel('Operação').selectOption('validar-xml');
  await page.getByLabel('Subtipo').selectOption('grupo');
  await page.getByRole('textbox', { name: 'XML', exact: true }).fill(gerado ?? '');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await expect(page.getByLabel('Resultado da validação')).toContainText('XML válido');
});

test('RTC-048 operacional lista tipos de documento XML por operação', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Operacional', exact: true }).click();
  await page.getByLabel('Operação').selectOption('xml-geracao');
  await page.getByRole('button', { name: 'Consultar' }).click();
  await expect(page.getByRole('complementary')).toContainText('geração de XML');
  await expect(page.getByRole('complementary')).toContainText('NFe (nfe, v1.36)');
  await expect(page.getByRole('complementary')).toContainText('NF3E (nf3e, v1.14a)');
  await page.getByLabel('Operação').selectOption('xml-validacao');
  await page.getByRole('button', { name: 'Consultar' }).click();
  await expect(page.getByRole('complementary')).toContainText('validação de XML');
  await expect(page.getByRole('complementary')).toContainText('NFSe (nfse, v1.01.03 - NT004)');
});
