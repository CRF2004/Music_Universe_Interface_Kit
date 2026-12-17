import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const { CODESPACES, CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN } = process.env;
  const forwardedHost = CODESPACES === 'true' && CODESPACE_NAME && GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
    ? `${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`
    : undefined;

  return {
    base: process.env.VITE_BASE_PATH ?? '/',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      strictPort: true,
      allowedHosts: forwardedHost ? [forwardedHost] : [],
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Use the forwarded HTTPS origin in Codespaces and pin the local client to 3000.
      hmr: process.env.DISABLE_HMR === 'true' ? false : forwardedHost ? {} : { clientPort: 3000 },
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      // The physics runtime includes Rapier's WebAssembly bridge. Its raw
      // module is large, but the release budget is based on compressed
      // transfer size and it is loaded only with the 3D world.
      chunkSizeWarningLimit: 2500,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
              return 'react-vendor';
            }
            if (id.includes('/@react-three/rapier/') || id.includes('/@dimforge/rapier3d-compat/')) {
              return 'physics-runtime';
            }
            if (id.includes('/@react-three/fiber/') || id.includes('/@react-three/drei/')) {
              return 'three-react';
            }
            if (id.includes('/three/')) return 'three-runtime';
            if (id.includes('/motion/') || id.includes('/framer-motion/')) {
              return 'motion-runtime';
            }
            if (id.includes('/leva/')) return 'debug-tools';
            return undefined;
          },
        },
      },
    },
  };
});
