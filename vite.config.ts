import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const hmrDisabled = process.env.DISABLE_HMR === 'true';

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname || __dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      // Keep file watching off when DISABLE_HMR=true to prevent flickering during edits,
      // while keeping Vite's WebSocket endpoint attached cleanly to the shared HTTP server.
      hmr: {
        overlay: !hmrDisabled,
      },
      ws: {
        path: '/__vite_hmr',
        ...(process.env.VITE_HMR_HOST ? { host: process.env.VITE_HMR_HOST } : {}),
        ...(process.env.VITE_HMR_PROTOCOL ? { protocol: process.env.VITE_HMR_PROTOCOL } : {}),
        ...(process.env.VITE_HMR_CLIENT_PORT
          ? { clientPort: Number(process.env.VITE_HMR_CLIENT_PORT) }
          : {}),
      },
      watch: hmrDisabled
        ? null
        : {
            ignored: ['**/db.sqlite3*', '**/.venv/**', '**/staticfiles/**', '**/__pycache__/**'],
          },
    },
  };
});
