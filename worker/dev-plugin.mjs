/**
 * `npm run dev` only: answers /api/* with the same code as the Cloudflare Worker
 * (worker/index.js), so the Business Scanner works locally without wrangler.
 * Builds and deploys don't use this file.
 */
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';

const workerFile = fileURLToPath(new URL('./index.js', import.meta.url));

/** @returns {import('vite').Plugin} */
export default function workerApiDev() {
  return {
    name: 'unlimora-worker-api-dev',
    apply: 'serve',
    configureServer(server) {
      /** @type {import('vite').Connect.NextHandleFunction} */
      const handle = async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();
        try {
          // Re-import on each request so edits to worker/index.js apply without a restart
          const { default: worker } = await import(`${pathToFileURL(workerFile).href}?t=${Date.now()}`);
          const request = new Request(`http://${req.headers.host || 'localhost'}${req.url}`, { method: req.method });
          const ctx = { waitUntil() {}, passThroughOnException() {} };
          const response = await worker.fetch(request, {}, ctx);
          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.config.logger.error(`[api] ${err instanceof Error ? err.stack : err}`);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'server' }));
        }
      };
      // First in line. Astro puts its own dev middleware (including the trailing-slash 404
      // that would catch /api/scan) at the front in its post hook, so this runs as a post
      // hook too; user plugins come after Astro's, so this ends up in front of them.
      return () => {
        server.middlewares.stack.unshift({ route: '', handle });
      };
    },
  };
}
