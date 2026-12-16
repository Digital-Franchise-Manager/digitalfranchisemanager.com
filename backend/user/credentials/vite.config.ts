import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  server: { fs: { allow: [fileURLToPath(new URL('../../../', import.meta.url))] } },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@supabase/supabase-js': fileURLToPath(new URL('./node_modules/@supabase/supabase-js', import.meta.url)),
    },
  },
  build: { sourcemap: false, assetsInlineLimit: 0 },
  esbuild: { jsx: 'automatic' },
});
