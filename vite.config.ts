import { defineConfig } from 'vite';

// Relative Pfade, damit das ZIP in jedem Unterordner läuft (CrazyGames).
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
});
