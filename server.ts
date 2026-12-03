import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalRedirectTarget } from './src/data/publicPages.ts';
import {
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  renderHtmlDocument,
  resolvePublicOrigin,
} from './src/utils/documentResponse.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

function getRequestOrigin(req: express.Request): string {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`;
  const forwarded = Array.isArray(proto) ? proto[0] : proto;
  const hostValue = Array.isArray(host) ? host[0] : host;
  return resolvePublicOrigin(`${forwarded}://${hostValue}`, process.env.PUBLIC_ORIGIN || process.env.APP_URL);
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'randkit' });
  });

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain; charset=utf-8').send(buildRobotsTxt(getRequestOrigin(req)));
  });

  app.get('/sitemap.xml', (req, res) => {
    res.type('application/xml; charset=utf-8').send(buildSitemapXml(getRequestOrigin(req)));
  });

  app.get('/llms.txt', (req, res) => {
    res.type('text/markdown; charset=utf-8').send(buildLlmsTxt(getRequestOrigin(req)));
  });

  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const target = canonicalRedirectTarget(req.originalUrl);
    if (!target) return next();
    res.redirect(301, target);
  });

  let vite: import('vite').ViteDevServer | undefined;
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
  }

  app.use('*', async (req, res, next) => {
    const url = req.originalUrl;
    if (url.startsWith('/api/') || url.includes('.')) {
      return next();
    }

    try {
      const origin = getRequestOrigin(req);
      let template: string;

      if (!isProd && vite) {
        template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
      } else {
        template = fs.readFileSync(path.resolve(__dirname, 'dist/index.html'), 'utf-8');
      }

      const rendered = renderHtmlDocument(template, req.originalUrl, origin);
      if (!rendered.indexable) {
        res.set('X-Robots-Tag', 'noindex, follow');
      }
      res
        .status(rendered.status)
        .set({ 'Content-Type': 'text/html; charset=utf-8' })
        .end(rendered.html);
    } catch (err) {
      if (!isProd && vite) {
        vite.ssrFixStacktrace(err as Error);
      }
      next(err);
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RandomKit server listening on http://localhost:${PORT}`);
  });
}

createServer();
