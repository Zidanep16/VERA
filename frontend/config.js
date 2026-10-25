// ============================================================
// VERA frontend configuration - the ONE place for the backend API address.
//
// LOCAL development : leave API_BASE_URL as is (backend on this computer).
// PRODUCTION (Vercel): replace the value below with your Railway backend's
//                      public HTTPS address, e.g. 'https://your-backend.up.railway.app'
//                      (no trailing slash), then commit and redeploy.
// ============================================================
window.VERA_CONFIG = {
API_BASE_URL: 'https://vera-production-a7b1.up.railway.app'
};
