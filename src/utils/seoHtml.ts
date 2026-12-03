import { getSeoForRoute } from '../data/seoCatalog.ts';

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildRobotsTxt(origin: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    '',
    '# Generative AI & Search Crawlers explicitly welcomed',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    '',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    `# Machine-readable LLM summary: ${origin}/llms.txt`,
  ].join('\n');
}

export function injectSeoIntoHtml(html: string, pathname: string, origin: string): string {
  const seo = getSeoForRoute(pathname, origin);
  const canonicalUrl = `${origin}${seo.canonicalPath}`;
  const safeTitle = escapeAttr(seo.title);
  const safeDesc = escapeAttr(seo.description);

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${seo.title.replace(/</g, '&lt;')}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${safeDesc}" />`,
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:type" content="${seo.ogType}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${safeDesc}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${safeDesc}" />`,
    );

  const canonicalTags = `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />\n    <meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`;
  const jsonLdScript = `<script type="application/ld+json">${JSON.stringify(seo.jsonLd)}</script>`;

  out = out
    .replace('<!--SSR_CANONICAL-->', canonicalTags)
    .replace('<!--SSR_JSONLD-->', jsonLdScript);

  return out;
}
