import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

// The production API (same address as `prod` in src/constants/common/base/base-urls.constants.js)
const PROD_API = 'https://admin.store3000.ir/api';

// `vite dev` always sends API calls through this proxy, so the browser stays same-origin.
// VITE_APP_MODE (.env) picks where the proxy forwards to: a local server, or production.
const PROXY_TARGETS = {
  dev: {
    api: {
      target: 'http://localhost:3000',
      rewrite: (path) => path.replace(/^\/api/, ''),
    },
    uploads: { target: 'http://localhost:3000' },
  },
  prod: {
    // /api/... is forwarded as is: production serves the API under /api
    api: { target: new URL(PROD_API).origin },
    // Production only routes /api/uploads/... to the server
    uploads: {
      target: new URL(PROD_API).origin,
      rewrite: (path) => `${new URL(PROD_API).pathname}${path}`,
    },
  },
};

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const proxy = PROXY_TARGETS[env.VITE_APP_MODE === 'prod' ? 'prod' : 'dev'];

  return defineConfig({
    base: '/',
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        '/api': { ...proxy.api, changeOrigin: true, secure: true },
        '/uploads': { ...proxy.uploads, changeOrigin: true, secure: true },
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@import "@/assets/scss/main.scss";`,
        },
      },
    },
  });
};
