import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: process.env.VITE_BASE ?? './',
  plugins: [react(), tailwindcss()],
  build: {
    license: { fileName: 'third-party-licenses.md' },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});