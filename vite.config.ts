import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  optimizeDeps: {
    noDiscovery: true,
    include: ['react', 'react-dom/client', 'react/jsx-runtime', '@radix-ui/react-select', '@radix-ui/react-dialog', 'zod'],
  },
  test: {
    environment: 'node',
    include: ['src/tests/**/*.test.ts'],
  },
});
