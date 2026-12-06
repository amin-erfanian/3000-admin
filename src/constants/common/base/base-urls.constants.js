const ENVIRONMENT = import.meta.env.VITE_APP_MODE;

const BASE_URL_MAPPER = {
  dev: '/api',
  prod: 'https://admin.store3000.ir/api',
};

// `vite dev` always uses its /api proxy (vite.config.js), even with VITE_APP_MODE=prod:
// calling the production server directly from localhost is cross-origin, which its CORS
// and auth cookie don't allow. The proxy forwards to production instead.
export default import.meta.env.DEV
  ? '/api'
  : BASE_URL_MAPPER[ENVIRONMENT] || '';
