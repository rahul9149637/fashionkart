import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'fashionkart-api-middleware',
        async configureServer(server) {
          Object.assign(process.env, env);
          // Dynamic import keeps server-side Node modules (crypto, @google/genai)
          // out of the Vite client bundle.
          // Wrap apiRouter in a mini Express app so that req/res are properly
          // augmented with Express helpers (res.json, req.query, etc.) before
          // routing — Vite's connect middleware does not do this automatically.
          const { assertRuntimeEnv } = await import('./server/env.ts');
          assertRuntimeEnv();
          const { applyHttpHardening } = await import('./server/http.ts');
          const express = (await import('express')).default;
          const { apiRouter } = await import('./server/apiRouter.ts');
          const apiApp = express();
          applyHttpHardening(apiApp);
          apiApp.use('/', apiRouter);
          server.middlewares.use('/api', apiApp as any);
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 1200,
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
