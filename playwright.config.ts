/**
 * Executa aceitação contra o backend real servindo o build de produção.
 * Usa porta isolada para não reutilizar um servidor com estado desconhecido.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:3107', channel: process.env.PLAYWRIGHT_CHANNEL || undefined, trace: 'retain-on-failure' },
  webServer: { command: 'npm --prefix ../backend start', url: 'http://127.0.0.1:3107/health', env: { PORT: '3107' }, reuseExistingServer: false, stdout: 'pipe' },
});
