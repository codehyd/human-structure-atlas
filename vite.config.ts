import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    license: { fileName: 'third-party-licenses.md' },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
