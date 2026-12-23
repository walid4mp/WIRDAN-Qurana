import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
export default defineConfig({ base: '/admin/', plugins: [react()], server: { port: 5174, proxy: { '/v1': 'http://localhost:8080' }, fs: { allow: ['../..'] } }, build: { chunkSizeWarningLimit: 900, assetsInlineLimit: 0 } });
