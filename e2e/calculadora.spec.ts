/**
 * Valida os exemplos completos no navegador contra backend real.
 * Exercita sucesso, rejeição fiscal, navegação e layout móvel do build publicado.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { test, expect } from '@playwright/test';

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
