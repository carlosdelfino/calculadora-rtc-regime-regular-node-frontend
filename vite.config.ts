/**
 * Configura desenvolvimento e publicação estática pelo backend.
 * Preserva arquivos existentes no destino para evitar remoções destrutivas no build.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { defineConfig } from 'vite';

export default defineConfig({
  build: { outDir: '../backend/public', emptyOutDir: false },
  server: { proxy: { '/calculadora': 'http://127.0.0.1:3000', '/openapi.json': 'http://127.0.0.1:3000', '/swagger': 'http://127.0.0.1:3000', '/redoc': 'http://127.0.0.1:3000' } },
});
