import { defineConfig } from 'vite';

export default defineConfig({
  assetsInclude: ['**/*.glsl', '**/*.frag', '**/*.vert'],
  server: {
    port: 5174
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
});
