const app = require('../src/app');

module.exports = (req, res) => {
  // Vercel API functions mount under /api, but our Express app expects /auth and /api routes.
  // Keep auth paths as-is, and prefix other requests with /api so data routes still resolve.
  if (!req.url.startsWith('/auth')) {
    req.url = `/api${req.url}`;
  }
  app(req, res);
};
