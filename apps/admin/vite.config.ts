import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readAdminDevelopmentConfig } from './config';

const { adminPort } = readAdminDevelopmentConfig();

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: adminPort,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: adminPort,
  },
  build: {
    outDir: '../../dist/apps/admin',
    emptyOutDir: true,
  },
});
