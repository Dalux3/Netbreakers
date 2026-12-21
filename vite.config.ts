import { DEBUG } from './src/config.ts';
import { defineConfig } from 'vite';

// Relative Pfade, damit das ZIP in jedem Unterordner läuft (CrazyGames).
export default defineConfig({
  base: './',
  define: { __SPIKE_DEBUG__: JSON.stringify(DEBUG) },
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] } },
    },
  },
});
