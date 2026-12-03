import { GENERATOR_MAP } from '../data/seoCatalog.ts';
import {
  CONTENT_REVISION,
  INDEXABLE_PAGES,
  NOT_FOUND_COPY,
  PUBLIC_TOOLS,
  SITE_NAME,
  publicToolGroups,
  type PublicPage,
  classifyPath,
  isGiveawayProofDocument,
  normalizePath,
} from '../data/publicPages.ts';

export interface DocumentModel {
  status: 200 | 404;
  indexable: boolean;
  robots: string;
  title: string;
  description: string;
  canonicalPath: string | null;
  canonicalUrl: string | null;
  ogType: 'website' | 'article';
  jsonLd: Record<string, unknown> | null;
  bodyHtml: string;
}

export interface RenderedDocument {
  status: 200 | 404;
  indexable: boolean;
  robots: string;
  html: string;
}

const FREE_LINE = 'RandomKit tools are free to use in the browser.';

/**
 * Use an explicit absolute origin when one is configured and it is a real http(s) URL.
 * Otherwise keep the origin of the incoming request so preview hosts stay correct.
 * Do not assume a future canonical hostname is already serving the site.
 */
export function resolvePublicOrigin(requestOrigin: string, configured?: string | null): string {
  const raw = configured?.trim() ?? '';
  if (/^https?:\/\//i.test(raw)) {
    try {
      return new URL(raw).origin;
    } catch {
      // Ignore a configured value that is not a URL.
    }
  }
  try {
    return new URL(requestOrigin).origin;
  } catch {
    return requestOrigin.replace(/\/+$/, '');
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function jsonLdScript(data: Record<string, unknown>): string {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

function absolute(origin: string, path: string): string {
  return `${origin}${path}`;
}

function buildIndexableJsonLd(page: PublicPage, origin: string): Record<string, unknown> {
  const pageUrl = absolute(origin, page.path);
  const graph: Record<string, unknown>[] = [];

  if (page.path === '/') {
    graph.push({
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${origin}/`,
      description: page.summary,
      inLanguage: 'en',
    });
    graph.push({
      '@type': 'ItemList',
      name: 'Tools',
      numberOfItems: PUBLIC_TOOLS.length,
      itemListElement: PUBLIC_TOOLS.map((tool, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: tool.h1,
        url: absolute(origin, tool.path),
      })),
    });
  }

  if (page.kind === 'tool' || page.path === '/') {
    graph.push({
      '@type': 'WebApplication',
      name: page.path === '/' ? SITE_NAME : page.h1,
      url: pageUrl,
      description: page.summary,
      inLanguage: 'en',
    });
  } else {
    graph.push({
      '@type': page.path === '/about' ? 'AboutPage' : 'WebPage',
      name: page.h1,
      url: pageUrl,
      description: page.summary,
      inLanguage: 'en',
    });
  }

  if (page.path !== '/') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: page.h1, item: pageUrl },
      ],
    });
  }

  if (page.steps.length > 0) {
    graph.push({
      '@type': 'HowTo',
      name: page.stepsTitle,
      step: page.steps.map((text, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        text,
      })),
    });
  }

  if (page.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: page.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

function linkList(links: { href: string; label: string }[]): string {
  if (links.length === 0) return '';
  const items = links
    .map(
      (link) =>
        `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`,
    )
    .join('');
  return `<ul>${items}</ul>`;
}

function sectionList(title: string, items: string[]): string {
  if (items.length === 0) return '';
  const lis = items.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  return `<section><h2>${escapeHtml(title)}</h2><ol>${lis}</ol></section>`;
}

function faqSection(page: PublicPage): string {
  if (page.faqs.length === 0) return '';
  const blocks = page.faqs
    .map((faq) => {
      const links = faq.links && faq.links.length > 0 ? linkList(faq.links) : '';
      return `<section><h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p>${links}</section>`;
    })
    .join('');
  return `<section><h2>Questions</h2>${blocks}</section>`;
}

function notesSection(page: PublicPage): string {
  if (!page.notes || page.notes.length === 0) return '';
  return page.notes
    .map((note) => {
      const paragraphs = note.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('');
      return `<section><h2>${escapeHtml(note.title)}</h2>${paragraphs}</section>`;
    })
    .join('');
}

function relatedSection(page: PublicPage): string {
  if (page.related.length === 0) return '';
  return `<section><h2>Related pages</h2>${linkList(page.related)}</section>`;
}

function toolDirectory(): string {
  return publicToolGroups()
    .map((group) => {
      const cards = group.tools
        .map(
          (tool) =>
            `<li><h3><a href="${escapeHtml(tool.path)}">${escapeHtml(tool.h1)}</a></h3><p>${escapeHtml(tool.lead)}</p></li>`,
        )
        .join('');
      const note = group.note ? `<p>${escapeHtml(group.note)}</p>` : '';
      return `<section><h2>${escapeHtml(group.title)}</h2>${note}<ul>${cards}</ul></section>`;
    })
    .join('');
}

const STATIC_STYLE = `<style>
.rk-static{max-width:46rem;margin:0 auto;padding:1.5rem 1.25rem 4rem;line-height:1.6;color:#111827;font-family:Georgia,"Iowan Old Style",serif}
.rk-static a{color:#1d4ed8}
.rk-static h1{font-size:2rem;line-height:1.2;margin:0 0 .75rem}
.rk-static h2{font-size:1.25rem;margin:1.75rem 0 .5rem}
.rk-static h3{font-size:1.05rem;margin:0 0 .25rem}
.rk-static header,.rk-static footer{font-family:system-ui,sans-serif}
.rk-static nav{display:flex;flex-wrap:wrap;gap:.75rem 1rem;margin:.75rem 0 1.5rem}
.rk-static .skip{position:absolute;left:-999px;top:0}
.rk-static .skip:focus{left:1rem;top:1rem;background:#fff;padding:.5rem .75rem;z-index:2}
.rk-static li{margin:.35rem 0}
.rk-static footer{margin-top:2.5rem;padding-top:1rem;border-top:1px solid #e5e7eb;font-size:.9rem}
</style>`;

function chrome(currentPath: string, main: string): string {
  const nav = [
    { href: '/', label: 'Tools' },
    { href: '/generators/list-randomizer', label: 'List randomizer' },
    { href: '/generators/dice-roller', label: 'Dice' },
    { href: '/methods', label: 'Methods' },
    { href: '/about', label: 'About' },
  ];
  const navHtml = nav
    .map((item) => {
      const current = item.href === currentPath ? ' aria-current="page"' : '';
      return `<a href="${escapeHtml(item.href)}"${current}>${escapeHtml(item.label)}</a>`;
    })
    .join('');
  return `${STATIC_STYLE}<div class="rk-static"><a class="skip" href="#main">Skip to content</a><header><a href="/">${SITE_NAME}</a><nav aria-label="Primary">${navHtml}</nav></header><main id="main">${main}</main><footer><p>${escapeHtml(FREE_LINE)} Lists, passwords, and form-test data are not uploaded.</p><nav aria-label="Footer">${linkList([
    { href: '/methods', label: 'Methods' },
    { href: '/about', label: 'About' },
    { href: '/privacy', label: 'Privacy' },
    { href: '/terms', label: 'Terms' },
    { href: '/sitemap.xml', label: 'Sitemap' },
  ])}</nav></footer></div>`;
}

function renderPublicBody(page: PublicPage, preface = ''): string {
  const crumb =
    page.path === '/'
      ? ''
      : `<nav aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <span>${escapeHtml(page.h1)}</span></nav>`;
  const jsNote =
    page.kind === 'tool'
      ? '<p>The form on this page needs JavaScript. The steps below are the procedure that form runs.</p>'
      : page.path === '/'
        ? '<p>Opening a tool loads its controls, which need JavaScript. You can still read what each tool does and follow the links.</p>'
        : '';
  const tools = page.path === '/' ? toolDirectory() : '';
  const main = `${crumb}<h1>${escapeHtml(page.h1)}</h1><p>${escapeHtml(page.lead)}</p><p>${escapeHtml(page.summary)}</p>${preface}${jsNote}${tools}${sectionList(page.stepsTitle, page.steps)}${sectionList(page.limitsTitle, page.limits)}${notesSection(page)}${faqSection(page)}${relatedSection(page)}`;
  return chrome(page.path, main);
}

function renderUnlistedBody(slug: string): string {
  const meta = GENERATOR_MAP[slug];
  const main = `<nav aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <span>${escapeHtml(meta.h1)}</span></nav><h1>${escapeHtml(meta.h1)}</h1><p>${escapeHtml(meta.answerFirstSummary)}</p><p>This utility is not part of the public RandomKit index and is not listed in the sitemap.</p><p><a href="/">Back to the public tools</a></p>`;
  return chrome(`/generators/${slug}`, main);
}

function renderNotFoundBody(): string {
  const main = `<h1>${escapeHtml(NOT_FOUND_COPY.h1)}</h1><p>${escapeHtml(NOT_FOUND_COPY.summary)}</p><ul><li><a href="/">Homepage</a></li><li><a href="/methods">Methods</a></li><li><a href="/about">About</a></li></ul>`;
  return chrome('', main);
}

export function getDocumentModel(requestPath: string, origin: string): DocumentModel {
  if (isGiveawayProofDocument(requestPath)) {
    const page = INDEXABLE_PAGES.find((item) => item.path === '/generators/giveaway-draw');
    const canonicalPath = '/generators/giveaway-draw';
    const title = page?.title ?? 'Verifiable giveaway draw | RandomKit';
    const description = page?.lead ?? 'Replay a giveaway proof in the browser.';
    return {
      status: 200,
      indexable: false,
      robots: 'noindex, nofollow',
      title,
      description,
      canonicalPath,
      canonicalUrl: absolute(origin, canonicalPath),
      ogType: 'website',
      jsonLd: null,
      bodyHtml: page
        ? renderPublicBody(
            page,
            '<p>This address replays a giveaway proof. It is not a separate article, and it is not listed in the sitemap.</p>',
          )
        : renderNotFoundBody(),
    };
  }

  const path = normalizePath(requestPath);
  const route = classifyPath(path);

  if (route.type === 'not-found') {
    return {
      status: 404,
      indexable: false,
      robots: 'noindex, follow',
      title: NOT_FOUND_COPY.title,
      description: NOT_FOUND_COPY.description,
      canonicalPath: null,
      canonicalUrl: null,
      ogType: 'website',
      jsonLd: null,
      bodyHtml: renderNotFoundBody(),
    };
  }

  if (route.type === 'unlisted') {
    const meta = GENERATOR_MAP[route.slug];
    const canonicalPath = `/generators/${route.slug}`;
    return {
      status: 200,
      indexable: false,
      robots: 'noindex, follow',
      title: `${meta.h1} | ${SITE_NAME}`,
      description: meta.answerFirstSummary,
      canonicalPath,
      canonicalUrl: absolute(origin, canonicalPath),
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: meta.h1,
        description: meta.answerFirstSummary,
        url: absolute(origin, canonicalPath),
        inLanguage: 'en',
      },
      bodyHtml: renderUnlistedBody(route.slug),
    };
  }

  const page = route.page;
  const canonicalUrl = absolute(origin, page.path);
  return {
    status: 200,
    indexable: page.indexable,
    robots: page.indexable ? 'index, follow' : 'noindex, follow',
    title: page.title,
      description: page.lead,
    canonicalPath: page.path,
    canonicalUrl,
    ogType: page.ogType,
    jsonLd: page.indexable
      ? buildIndexableJsonLd(page, origin)
      : {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: page.h1,
          description: page.summary,
          url: canonicalUrl,
          inLanguage: 'en',
        },
    bodyHtml: renderPublicBody(page),
  };
}

function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(html)) return html;
  return html.replace(pattern, replacement);
}

export function renderHtmlDocument(
  template: string,
  requestPath: string,
  origin: string,
): RenderedDocument {
  const model = getDocumentModel(requestPath, origin);
  const safeTitle = escapeHtml(model.title);
  const safeDesc = escapeHtml(model.description);
  let out = template;
  out = replaceOnce(out, /<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`);
  out = replaceOnce(
    out,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${safeDesc}" />`,
  );
  out = replaceOnce(
    out,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
    `<meta name="robots" content="${model.robots}" />`,
  );
  out = replaceOnce(
    out,
    /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
  );
  out = replaceOnce(
    out,
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:type" content="${model.ogType}" />`,
  );
  out = replaceOnce(
    out,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${safeTitle}" />`,
  );
  out = replaceOnce(
    out,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${safeDesc}" />`,
  );
  out = replaceOnce(
    out,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${safeTitle}" />`,
  );
  out = replaceOnce(
    out,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  );

  const canonicalTags = model.canonicalUrl
    ? `<link rel="canonical" href="${escapeHtml(model.canonicalUrl)}" />\n    <meta property="og:url" content="${escapeHtml(model.canonicalUrl)}" />`
    : '';
  if (out.includes('<!--SSR_CANONICAL-->')) {
    out = out.replace('<!--SSR_CANONICAL-->', canonicalTags);
  } else if (canonicalTags) {
    out = out.replace('</head>', `    ${canonicalTags}\n  </head>`);
  }

  const jsonLd = model.jsonLd ? jsonLdScript(model.jsonLd) : '';
  if (out.includes('<!--SSR_JSONLD-->')) {
    out = out.replace('<!--SSR_JSONLD-->', jsonLd);
  } else if (jsonLd) {
    out = out.replace('</head>', `    ${jsonLd}\n  </head>`);
  }

  if (out.includes('<!--SSR_BODY-->')) {
    out = out.replace('<!--SSR_BODY-->', model.bodyHtml);
  } else if (out.includes('<div id="root"></div>')) {
    out = out.replace('<div id="root"></div>', `<div id="root">${model.bodyHtml}</div>`);
  } else if (out.includes('<div id="root">')) {
    out = out.replace('<div id="root">', `<div id="root">${model.bodyHtml}`);
  }

  return { status: model.status, indexable: model.indexable, robots: model.robots, html: out };
}

/** @deprecated Use renderHtmlDocument so callers can read the HTTP status. */
export function injectSeoIntoHtml(html: string, pathname: string, origin: string): string {
  return renderHtmlDocument(html, pathname, origin).html;
}

export function buildRobotsTxt(origin: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    `# Optional notes for non-Google systems: ${origin}/llms.txt`,
    '',
  ].join('\n');
}

export function buildSitemapXml(origin: string): string {
  const entries = INDEXABLE_PAGES.map(
    (page) => `  <url>
    <loc>${origin}${page.path}</loc>
    <lastmod>${CONTENT_REVISION}</lastmod>
  </url>`,
  ).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

export function buildLlmsTxt(origin: string): string {
  const lines = INDEXABLE_PAGES.map(
    (page) => `- [${page.h1}](${origin}${page.path}): ${page.summary}`,
  ).join('\n');
  return `# ${SITE_NAME}

> ${SITE_NAME} is an English-language set of browser tools for random draws you can replay with a seed, plus fictional form-test addresses. Fresh draws use Web Crypto. Lists, passwords, and form-test data stay in the browser.

The public pages are the homepage, eleven tools, a methods page, an about page, and a privacy policy. Canonical URLs use the host that served the page unless a public origin is configured for a host that is actually in use.

## Public pages
${lines}

## Algorithms
Fresh integers use rejection sampling over crypto.getRandomValues. Shuffles use Fisher-Yates. A ?seed= link replays a result with FNV-1a and Mulberry32. Seeded replay is deterministic. It is not a new cryptographic draw, and a seed chosen after seeing the result does not prove the draw was committed in advance.

A giveaway draw first locks a SHA-256 digest of a canonical JSON list, then draws with the same Fisher-Yates path. The proof link omits the full list. Mulberry32 has a 32-bit state and a short seed can be brute-forced. See the methods page. Verified against the implementation on ${CONTENT_REVISION}.

Form-test addresses (${origin}/generators/test-address) are fictional rows for forms and QA. They cover the United States, the United Kingdom, Canada, and Australia on one page. A country and seed query replays a row. The canonical URL is the path without a query. Streets and house numbers are invented. City and region names are administrative, and the postal code is chosen from a table so it matches that place. The rows are not real residences. Do not use them for mail, billing, KYC, or creating accounts on third-party services. The page does not output national IDs, payment cards, or a mailbox that receives mail. See the methods page. Verified against the implementation on ${CONTENT_REVISION}.

## Privacy
The application does not upload list text, passwords, or form-test data, does not set its own cookies, and does not use localStorage. See ${origin}/privacy.
`;
}
