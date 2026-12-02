import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const workspaceRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  plugins: [react()],
  envDir: workspaceRoot,
  server: { port: 5173, proxy: { "/api": "http://localhost:3000" } },
  build: { outDir: 'dist' },
});
