import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  outDir: './astro-dist/',
  build: {
    format: 'file'
  }
});
