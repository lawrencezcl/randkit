import { buildLlmsTxt, buildSitemapXml } from './src/data/seoCatalog.ts';
import { buildRobotsTxt, injectSeoIntoHtml } from './src/utils/seoHtml.ts';

interface WorkerEnv {
  ASSETS: {
    fetch(request: Request | string): Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const origin = url.origin;
    const pathname = url.pathname;

    if (pathname === '/api/health') {
      return Response.json({ ok: true, service: 'randkit', runtime: 'cloudflare-worker' });
    }

    if (pathname === '/robots.txt') {
      return new Response(buildRobotsTxt(origin), {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    if (pathname === '/sitemap.xml') {
      return new Response(buildSitemapXml(origin), {
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    if (pathname === '/llms.txt') {
      return new Response(buildLlmsTxt(origin), {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    // Let static files with extensions pass directly to Cloudflare Assets
    if (pathname.includes('.')) {
      return env.ASSETS.fetch(request);
    }

    const assetUrl = new URL('/index.html', origin);
    const indexResponse = await env.ASSETS.fetch(new Request(assetUrl.toString()));
    if (!indexResponse.ok) {
      return new Response('Application index not found.', { status: 404 });
    }

    const template = await indexResponse.text();
    const html = injectSeoIntoHtml(template, `${pathname}${url.search}`, origin);

    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  },
};
