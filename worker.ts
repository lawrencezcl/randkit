import {
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  renderHtmlDocument,
  resolvePublicOrigin,
} from './src/utils/documentResponse.ts';
import { canonicalRedirectTarget } from './src/data/publicPages.ts';

interface WorkerEnv {
  ASSETS: {
    fetch(request: Request | string): Promise<Response>;
  };
  /**
   * Optional absolute origin, such as https://example.com, for canonicals and the sitemap.
   * Leave this unset so the request host is used. Set it only after that host is actually serving the app.
   */
  PUBLIC_ORIGIN?: string;
}

function textResponse(body: string, contentType: string): Response {
  return new Response(body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const origin = resolvePublicOrigin(url.origin, env.PUBLIC_ORIGIN);
    const pathname = url.pathname;

    if (pathname === '/api/health') {
      return Response.json({ ok: true, service: 'randkit', runtime: 'cloudflare-worker' });
    }

    if (pathname === '/robots.txt') {
      return textResponse(buildRobotsTxt(origin), 'text/plain; charset=utf-8');
    }

    if (pathname === '/sitemap.xml') {
      return textResponse(buildSitemapXml(origin), 'application/xml; charset=utf-8');
    }

    if (pathname === '/llms.txt') {
      return textResponse(buildLlmsTxt(origin), 'text/markdown; charset=utf-8');
    }

    const redirectTo = canonicalRedirectTarget(`${pathname}${url.search}`);
    if (redirectTo) {
      return Response.redirect(new URL(redirectTo, origin), 301);
    }

    if (pathname.includes('.')) {
      return env.ASSETS.fetch(request);
    }

    const assetUrl = new URL('/index.html', url.origin);
    const indexResponse = await env.ASSETS.fetch(new Request(assetUrl.toString()));
    if (!indexResponse.ok) {
      return new Response('Application index not found.', { status: 404 });
    }

    const template = await indexResponse.text();
    const rendered = renderHtmlDocument(template, `${pathname}${url.search}`, origin);
    const headers = new Headers({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': rendered.status === 200 ? 'public, max-age=300' : 'no-store',
    });
    if (!rendered.indexable) {
      headers.set('X-Robots-Tag', 'noindex, follow');
    }

    return new Response(rendered.html, {
      status: rendered.status,
      headers,
    });
  },
};
