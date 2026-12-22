import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        ...(() => {
          let resolvedOutDir = path.resolve(__dirname, 'dist');
          return {
            configResolved(config: {build: {outDir: string}}): void {
              resolvedOutDir = path.resolve(__dirname, config.build.outDir);
            },
            closeBundle(error?: Error): void {
              if (error) {
                return;
              }
              const srcAssets = path.resolve(__dirname, 'src/assets');
              const outAssets = path.resolve(resolvedOutDir, 'src/assets');
              if (fs.existsSync(resolvedOutDir) && fs.existsSync(srcAssets)) {
                fs.cpSync(srcAssets, outAssets, {recursive: true, force: true});
              }
            },
          };
        })(),
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
