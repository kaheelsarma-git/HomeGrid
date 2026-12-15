import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = dirname(currentFile);

export function shouldDisableHmr(): boolean {
  if (process.env.HOMEGRID_ENABLE_HMR === 'true') {
    return false;
  }
  if (process.env.DISABLE_HMR === 'true' || process.env.HOMEGRID_DISABLE_HMR === 'true') {
    return true;
  }
  const appUrl = process.env.APP_URL;
  if (appUrl && appUrl !== 'MY_APP_URL') {
    return true;
  }
  if (process.env.K_SERVICE || process.env.CLOUD_RUN_JOB) {
    return true;
  }
  return false;
}

export default defineConfig(() => {
  const disableHmr = shouldDisableHmr();

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = resolve(currentDirectory, 'dist');
          const srcAssets = resolve(currentDirectory, 'src/assets');
          const distAssets = resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': resolve(currentDirectory, '.'),
      },
    },
    server: {
      hmr: disableHmr ? false : true,
      ws: disableHmr ? false : {},
      watch: disableHmr ? null : {},
    },
  };
});
