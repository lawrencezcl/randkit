import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PASSPHRASE_WORDS } from '../data/datasets.ts';
import {
  INDEXABLE_PATHS,
  PASSPHRASE_WORD_COUNT,
  canonicalRedirectTarget,
} from '../data/publicPages.ts';
import {
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  getDocumentModel,
  renderHtmlDocument,
  resolvePublicOrigin,
} from './documentResponse.ts';
import worker from '../../worker.ts';

const template = `<!doctype html>
<html lang="en">
  <head>
    <title>Placeholder</title>
    <meta name="description" content="Placeholder" />
    <meta name="robots" content="index, follow" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Placeholder" />
    <meta property="og:title" content="Placeholder" />
    <meta property="og:description" content="Placeholder" />
    <meta name="twitter:title" content="Placeholder" />
    <meta name="twitter:description" content="Placeholder" />
    <!--SSR_CANONICAL-->
    <!--SSR_JSONLD-->
  </head>
  <body>
    <div id="root"><!--SSR_BODY--></div>
  </body>
</html>`;

const origin = 'https://preview.example.workers.dev';

function collectContentStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectContentStrings(item, out);
    return out;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (key === '@context' || key === '@type' || key === '@id') continue;
      collectContentStrings(child, out);
    }
  }
  return out;
}

test('public origin follows the request unless a real absolute origin is configured', () => {
  assert.equal(resolvePublicOrigin('https://preview.example.workers.dev', undefined), origin);
  assert.equal(resolvePublicOrigin('https://preview.example.workers.dev', 'not a url'), origin);
  assert.equal(resolvePublicOrigin('https://preview.example.workers.dev', 'randomkit.pro'), origin);
  assert.equal(
    resolvePublicOrigin('https://preview.example.workers.dev', 'https://configured.example/path'),
    'https://configured.example',
  );
});

test('aliases redirect to one methods URL and trailing slashes collapse', () => {
  assert.equal(canonicalRedirectTarget('/seo-geo'), '/methods');
  assert.equal(canonicalRedirectTarget('/fairness/'), '/methods');
  assert.equal(canonicalRedirectTarget('/about/?ref=1'), '/about?ref=1');
  assert.equal(canonicalRedirectTarget('/methods'), null);
  assert.equal(canonicalRedirectTarget('/'), null);
});

test('sitemap lists only the approved public URLs', () => {
  const sitemap = buildSitemapXml(origin);
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(
    locs,
    INDEXABLE_PATHS.map((path) => `${origin}${path}`),
  );
  assert.equal(sitemap.includes('test-credit-cards'), false);
  assert.equal(sitemap.includes('/seo-geo'), false);
  assert.equal(sitemap.includes('boggle'), false);
  assert.equal(sitemap.includes('randomkit.pro'), false);
  assert.equal(locs.length, 15);
  assert.equal(locs.filter((loc) => loc.includes('/generators/test-address')).length, 1);
  assert.equal(sitemap.includes('los-angeles'), false);
  assert.equal(sitemap.includes('/generators/test-address/'), false);
  assert.ok(locs.includes(`${origin}/generators/giveaway-draw`));
  assert.equal(sitemap.includes('/generators/giveaway-draw/proof'), false);
  assert.equal(sitemap.includes('proof=1'), false);
  assert.equal(sitemap.includes('/terms'), false);
});

test('robots and llms.txt match the public pages', () => {
  const robots = buildRobotsTxt(origin);
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Allow: \//);
  assert.match(robots, new RegExp(`Sitemap: ${origin}/sitemap.xml`));

  const llms = buildLlmsTxt(origin);
  assert.match(llms, /^# RandomKit/m);
  assert.equal(/randomlists/i.test(llms), false);
  assert.equal(llms.includes('test-credit-cards'), false);
  assert.equal(llms.includes('All 40'), false);
  assert.ok(llms.includes(`${origin}/methods`));
  assert.ok(llms.includes(`${origin}/privacy`));
  assert.ok(llms.includes(`${origin}/generators/test-address`));
  assert.match(llms, /not real residences/i);
  assert.match(llms, /third-party services/);
  assert.match(llms, /eleven tools/);
  assert.equal(llms.includes('randomkit.pro'), false);
});

test('every indexable URL has unique crawlable copy and matching JSON-LD', () => {
  const h1s = new Set<string>();
  for (const path of INDEXABLE_PATHS) {
    const rendered = renderHtmlDocument(template, path, origin);
    const model = getDocumentModel(path, origin);
    assert.equal(rendered.status, 200, path);
    assert.equal(model.indexable, true, path);
    assert.equal(model.canonicalUrl, `${origin}${path}`, path);
    const h1 = rendered.html.match(/<h1>([^<]+)<\/h1>/)?.[1];
    assert.ok(h1, path);
    assert.equal(h1s.has(h1), false, h1);
    h1s.add(h1);
    assert.ok(rendered.html.includes(model.description), path);
    assert.match(rendered.html, /rel="canonical"/);
    assert.equal(rendered.html.includes('SearchAction'), false);
    assert.equal(rendered.html.includes('AggregateRating'), false);
    assert.equal(/randomlists/i.test(rendered.html), false, path);
    assert.equal(/engineered for google/i.test(rendered.html), false, path);

    const json = JSON.stringify(model.jsonLd);
    assert.equal(json.includes('SearchAction'), false);
    assert.equal(json.includes('AggregateRating'), false);
    for (const text of collectContentStrings(model.jsonLd)) {
      if (text.startsWith(origin)) {
        const urlPath = text.slice(origin.length) || '/';
        assert.ok(
          rendered.html.includes(`href="${urlPath}"`) || urlPath === path,
          `${path} json-ld url ${text} is not visible`,
        );
        continue;
      }
      if (text === 'en' || text === 'Web') continue;
      assert.ok(rendered.html.includes(text), `${path} json-ld text is not in the HTML: ${text}`);
    }
  }
  assert.equal(h1s.size, INDEXABLE_PATHS.length);
});

test('password copy cites the real original word-list length', () => {
  assert.equal(PASSPHRASE_WORDS.length, PASSPHRASE_WORD_COUNT);
  assert.equal(new Set(PASSPHRASE_WORDS).size, PASSPHRASE_WORDS.length);
  const rendered = renderHtmlDocument(template, '/generators/password-generator', origin);
  assert.ok(rendered.html.includes(String(PASSPHRASE_WORD_COUNT)));
  assert.match(rendered.html, /not the EFF Diceware wordlist/i);
});

test('unknown routes are 404 and do not canonicalize to the homepage', () => {
  for (const path of ['/not-a-page', '/generators/not-a-real-tool', '/seo-geo-old']) {
    const rendered = renderHtmlDocument(template, path, origin);
    const model = getDocumentModel(path, origin);
    assert.equal(rendered.status, 404, path);
    assert.equal(model.canonicalUrl, null, path);
    assert.equal(rendered.html.includes('rel="canonical"'), false, path);
    assert.match(rendered.html, /<h1>Page not found<\/h1>/);
    assert.match(rendered.html, /noindex/);
    assert.equal(rendered.html.includes('Fair random draws you can replay'), false);
  }
});

test('the giveaway page is indexable and proof documents are not', () => {
  const page = renderHtmlDocument(template, '/generators/giveaway-draw', origin);
  const model = getDocumentModel('/generators/giveaway-draw', origin);
  assert.equal(page.status, 200);
  assert.equal(model.indexable, true);
  assert.equal(model.robots, 'index, follow');
  assert.equal(model.canonicalUrl, `${origin}/generators/giveaway-draw`);
  assert.match(page.html, /<h1>Verifiable giveaway draw<\/h1>/);
  assert.match(page.html, /can be brute-forced/);
  assert.equal(/wheel of names/i.test(page.html), false);
  assert.equal(/cloudflareinsights|googletagmanager|google-analytics|gtag\(/i.test(page.html), false);
  assert.match(page.html, /href="\/generators\/list-randomizer"/);
  assert.match(page.html, /href="\/methods"/);

  const home = renderHtmlDocument(template, '/', origin);
  assert.match(home.html, /href="\/generators\/giveaway-draw"/);

  const list = renderHtmlDocument(template, '/generators/list-randomizer', origin);
  assert.match(list.html, /Can I replay a giveaway/);
  assert.match(list.html, /href="\/generators\/giveaway-draw"/);

  const methods = renderHtmlDocument(template, '/methods', origin);
  assert.match(methods.html, /giveaway-draw-v1/);
  assert.match(methods.html, /can be brute-forced/);
  assert.match(methods.html, /Verified against the implementation on 2026-12-03/);
  assert.match(methods.html, /href="\/generators\/giveaway-draw"/);
  assert.equal(/wheel of names/i.test(methods.html), false);

  const privacy = renderHtmlDocument(template, '/privacy', origin);
  assert.match(privacy.html, /still not uploaded/);
  assert.match(privacy.html, /omits the full list by default/);

  for (const proofPath of [
    '/generators/giveaway-draw/proof',
    '/generators/giveaway-draw?proof=1&digest=abc&v=giveaway-draw-v1',
  ]) {
    const proof = renderHtmlDocument(template, proofPath, origin);
    const proofModel = getDocumentModel(proofPath, origin);
    assert.equal(proof.status, 200, proofPath);
    assert.equal(proofModel.indexable, false, proofPath);
    assert.equal(proofModel.robots, 'noindex, nofollow', proofPath);
    assert.equal(proofModel.canonicalUrl, `${origin}/generators/giveaway-draw`, proofPath);
    assert.match(proof.html, /noindex, nofollow/);
    assert.match(proof.html, /rel="canonical" href="https:\/\/preview\.example\.workers\.dev\/generators\/giveaway-draw"/);
    assert.equal(proof.html.includes('/generators/giveaway-draw/proof'), false, proofPath);
    assert.equal(proof.html.includes('rel="canonical" href="https://preview.example.workers.dev/generators/giveaway-draw/proof"'), false);
    assert.equal(buildSitemapXml(origin).includes(proofPath), false);
  }
});

test('the test-address page is one indexable URL and city paths stay 404', () => {
  const rendered = renderHtmlDocument(template, '/generators/test-address', origin);
  const model = getDocumentModel('/generators/test-address', origin);
  assert.equal(rendered.status, 200);
  assert.equal(model.indexable, true);
  assert.equal(model.robots, 'index, follow');
  assert.match(rendered.html, /<title>Test Address Generator for Forms and QA \| RandomKit<\/title>/);
  assert.match(rendered.html, /<h1>Synthetic test addresses for forms and QA<\/h1>/);
  assert.match(rendered.html, /Fictional synthetic test data/);
  assert.match(rendered.html, /Not a real residence/);
  assert.match(rendered.html, /href="\/methods"/);
  assert.match(rendered.html, /href="\/generators\/password-generator"/);
  assert.equal(rendered.html.includes('test-credit-cards'), false);
  assert.equal(rendered.html.includes('randomkit.pro'), false);

  const queried = renderHtmlDocument(template, '/generators/test-address?country=UK&seed=abc', origin);
  const queriedModel = getDocumentModel('/generators/test-address?country=UK&seed=abc', origin);
  assert.equal(queried.status, 200);
  assert.equal(queriedModel.canonicalUrl, `${origin}/generators/test-address`);
  assert.match(queried.html, /rel="canonical" href="https:\/\/preview\.example\.workers\.dev\/generators\/test-address"/);
  assert.equal(queried.html.includes('rel="canonical" href="https://preview.example.workers.dev/generators/test-address?'), false);

  for (const path of ['/generators/test-address/los-angeles', '/generators/test-address/london', '/generators/test-address-houston']) {
    const missing = renderHtmlDocument(template, path, origin);
    assert.equal(missing.status, 404, path);
    assert.match(missing.html, /<h1>Page not found<\/h1>/);
  }

  const home = renderHtmlDocument(template, '/', origin);
  assert.match(home.html, /Form test data/);
  assert.match(home.html, /Are these real addresses\?/);
  assert.match(home.html, /href="\/generators\/test-address"/);
  assert.match(home.html, /href="\/methods"/);
  assert.match(home.html, /form-test data/);

  const methods = renderHtmlDocument(template, '/methods', origin);
  assert.match(methods.html, /Form-test addresses/);
  assert.match(methods.html, /555-0100/);
  assert.match(methods.html, /example\.com/);
  assert.match(methods.html, /Verified against the implementation on 2026-12-03/);
  assert.equal(methods.html.includes('test-credit-cards'), false);

  const password = renderHtmlDocument(template, '/generators/password-generator', origin);
  assert.match(password.html, /href="\/generators\/test-address"/);

  const about = renderHtmlDocument(template, '/about', origin);
  assert.match(about.html, /eleven tools/);
  assert.match(about.html, /does not output real resident PII/);

  const privacy = renderHtmlDocument(template, '/privacy', origin);
  assert.match(privacy.html, /form-test data/);
  assert.match(privacy.html, /does not output real resident PII/);
});

test('unlisted utilities stay out of the sitemap and are not indexed', () => {
  const rendered = renderHtmlDocument(template, '/generators/test-credit-cards', origin);
  const model = getDocumentModel('/generators/test-credit-cards', origin);
  assert.equal(rendered.status, 200);
  assert.equal(model.indexable, false);
  assert.match(rendered.html, /noindex/);
  assert.match(rendered.html, /<h1>/);
  assert.equal(buildSitemapXml(origin).includes('test-credit-cards'), false);
  const terms = renderHtmlDocument(template, '/terms', origin);
  assert.equal(terms.status, 200);
  assert.match(terms.html, /<h1>Terms<\/h1>/);
  assert.match(terms.html, /noindex/);
});

test('worker serves origin-based HTML, redirects aliases, and 404s unknown paths', async () => {
  const indexHtml = fs.readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../index.html'),
    'utf8',
  );
  const env = {
    ASSETS: {
      async fetch(request: Request | string) {
        const url = typeof request === 'string' ? request : request.url;
        if (url.endsWith('/index.html')) {
          return new Response(indexHtml, { status: 200, headers: { 'Content-Type': 'text/html' } });
        }
        return new Response('missing asset', { status: 404 });
      },
    },
  };

  const about = await worker.fetch(new Request('https://preview.example.workers.dev/about'), env);
  assert.equal(about.status, 200);
  const aboutHtml = await about.text();
  assert.match(aboutHtml, /<h1>About RandomKit<\/h1>/);
  assert.match(aboutHtml, /rel="canonical" href="https:\/\/preview\.example\.workers\.dev\/about"/);
  assert.equal(aboutHtml.includes('randomkit.pro'), false);

  const missing = await worker.fetch(new Request('https://preview.example.workers.dev/nope'), env);
  assert.equal(missing.status, 404);
  const missingHtml = await missing.text();
  assert.match(missingHtml, /<h1>Page not found<\/h1>/);
  assert.equal(missingHtml.includes('rel="canonical"'), false);

  const cards = await worker.fetch(
    new Request('https://preview.example.workers.dev/generators/test-credit-cards'),
    env,
  );
  assert.equal(cards.status, 200);
  assert.match(cards.headers.get('X-Robots-Tag') ?? '', /noindex/);

  const proof = await worker.fetch(
    new Request('https://preview.example.workers.dev/generators/giveaway-draw/proof'),
    env,
  );
  assert.equal(proof.status, 200);
  assert.match(proof.headers.get('X-Robots-Tag') ?? '', /noindex, nofollow/);
  const proofHtml = await proof.text();
  assert.match(proofHtml, /rel="canonical" href="https:\/\/preview\.example\.workers\.dev\/generators\/giveaway-draw"/);
  assert.equal(proofHtml.includes('giveaway-draw/proof'), false);

  const alias = await worker.fetch(new Request('https://preview.example.workers.dev/seo-geo'), env);
  assert.equal(alias.status, 301);
  assert.equal(alias.headers.get('location'), 'https://preview.example.workers.dev/methods');

  const address = await worker.fetch(
    new Request('https://preview.example.workers.dev/generators/test-address?country=US&seed=abc'),
    env,
  );
  assert.equal(address.status, 200);
  assert.equal(address.headers.get('X-Robots-Tag'), null);
  const addressHtml = await address.text();
  assert.match(addressHtml, /<title>Test Address Generator for Forms and QA \| RandomKit<\/title>/);
  assert.match(addressHtml, /<h1>Synthetic test addresses for forms and QA<\/h1>/);
  assert.match(addressHtml, /rel="canonical" href="https:\/\/preview\.example\.workers\.dev\/generators\/test-address"/);
  assert.equal(addressHtml.includes('randomkit.pro'), false);

  const city = await worker.fetch(
    new Request('https://preview.example.workers.dev/generators/test-address/los-angeles'),
    env,
  );
  assert.equal(city.status, 404);

  const sitemap = await worker.fetch(new Request('https://preview.example.workers.dev/sitemap.xml'), env);
  assert.equal(sitemap.status, 200);
  const xml = await sitemap.text();
  assert.equal(xml.includes('https://preview.example.workers.dev/methods'), true);
  assert.equal(xml.includes('https://preview.example.workers.dev/generators/test-address'), true);
  assert.equal(xml.split('/generators/test-address').length - 1, 1);
  assert.equal(xml.includes('test-credit-cards'), false);
  assert.equal(xml.includes('los-angeles'), false);

  const asset = await worker.fetch(new Request('https://preview.example.workers.dev/assets/app.js'), env);
  assert.equal(asset.status, 404);
});
