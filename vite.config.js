import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Минифицированный ESM-дистрибутив Phaser: полный ESM (9.5 МБ) не помещается
// в память CI-окружения при рендере чанков; min-версия (1.5 МБ) собирается стабильно.
const phaserMin = fileURLToPath(new URL('./node_modules/phaser/dist/phaser.esm.min.js', import.meta.url));

export default defineConfig({
  base: './',
  resolve: { alias: { phaser: phaserMin } },
  server: { host: '0.0.0.0', port: 5173 },
  preview: { host: '0.0.0.0', port: 4173 },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks: { phaser: ['phaser'] }
      }
    }
  }
});
