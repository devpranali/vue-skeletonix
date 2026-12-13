/// <reference types="vitest/config" />
import { copyFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

const fileNames: Record<string, string> = {
  es: 'vue-skeletonix.js',
  cjs: 'vue-skeletonix.cjs',
  umd: 'vue-skeletonix.umd.js',
};

export default defineConfig({
  plugins: [
    dts({
      include: ['src'],
      // One bundled declaration file, plus a copy for CommonJS consumers.
      rollupTypes: true,
      afterBuild: () => {
        copyFileSync('dist/index.d.ts', 'dist/index.d.cts');
        copyFileSync('src/style.css', 'dist/style.css');
      },
    }),
  ],
  build: {
    target: 'es2019',
    sourcemap: false,
    lib: {
      entry: 'src/index.ts',
      name: 'VueSkeletonix',
      formats: ['es', 'cjs', 'umd'],
      fileName: (format) => fileNames[format],
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        exports: 'named',
        globals: { vue: 'Vue' },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    css: false,
  },
});
