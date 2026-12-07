import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages için base path otomatik olarak repo adına veya './' göre ayarlanır
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
});
