import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import {
  buildLlmsTxt,
  GENERATORS,
  getSeoForRoute,
} from '../data/seoCatalog';
import { copyToClipboard } from '../utils/exportHelpers';

interface SeoGeoPageProps {
  onNavigate: (path: string) => void;
}

export function SeoGeoPage({ onNavigate }: SeoGeoPageProps) {
  const [inspectRoute, setInspectRoute] = useState('/generators/random-words');
  const [copiedSchema, setCopiedSchema] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://randkit.app';
  const seo = getSeoForRoute(inspectRoute, origin);
  const jsonLdString = JSON.stringify(seo.jsonLd, null, 2);
  const llmsPreview = buildLlmsTxt(origin);
  const totalCanonicalUrls = GENERATORS.length + 2;

  const handleCopySchema = async () => {
    if (await copyToClipboard(jsonLdString)) {
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 1800);
    }
  };

  return (
    <article className="space-y-12">
      <div className="space-y-3 max-w-3xl">
        <p className="text-xs font-mono text-blue-700">Search Architecture, GEO & Monetization Economics</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 [text-wrap:balance]">
          Why RandomLists Works, How It Monetizes, and How RandKit Upgrades It
        </h1>
        <p className="text-base text-gray-600 leading-relaxed">
          Legacy randomizer hubs generate millions of monthly visits from simple long-tail pages. RandKit preserves every high-retention UX loop—instant above-the-fold draws, one-click Rerun, and contextual sibling links—while adding cryptographic fairness, 40 Schema.org JSON-LD routes, high-RPM Dev/QA tooling, and zero layout-shift GEO architecture.
        </p>
      </div>

      <section aria-labelledby="economics-heading" className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="max-w-3xl">
          <h2 id="economics-heading" className="font-display text-2xl font-bold tracking-tight text-gray-900">
            Business Model & Traffic Economics Breakdown
          </h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">
            RandomLists.com succeeds with near-zero marginal serving cost because client-side JavaScript computes every draw inside the user’s browser while four compounding mechanics maximize organic search reach and session depth:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-gray-200">
          <div className="space-y-2">
            <h3 className="font-display text-base font-semibold text-gray-900">
              01. Programmatic Long-Tail Keyword Matrix
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Instead of forcing users to configure one generic list tool, every distinct search query—such as Pictionary words, Spanish flashcards, Secret Santa, 5×5 Boggle, or Luhn test cards—maps to an exact-match canonical URL with tailored H1, meta description, and curated dataset.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-base font-semibold text-gray-900">
              02. Zero-Click Instant Output Above the Fold
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Every dataset and QA generator renders 8–12 randomized entries immediately at initial load without setup wizards. Users get answers in under 200ms, slashing bounce rates on Google SERPs and keeping Core Web Vitals crisp.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-base font-semibold text-gray-900">
              03. High-Frequency Rerun & Sibling Cluster Loops
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Prominent Rerun and Edit Settings controls drive 3–10 interactions per visit, while contextual sibling bars (linking Words → Nouns → Verbs → Pictionary → Boggle) double or triple pages-per-session—compounding both programmatic ad impressions and affiliate/SaaS conversion funnels.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-base font-semibold text-gray-900">
              04. High-RPM Dev/QA & B2B Export Expansion
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Consumer word/game pages attract massive classroom and party volume, while developer utilities (IPv4/IPv6, MAC-48, RFC-2606 emails, North American addresses, Luhn-10 test cards) command higher B2B CPMs and direct workflow adoption via one-click JSON, CSV, and deterministic ?seed= permalinks.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Core SEO and GEO pillars" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-2">
          <h2 className="font-display text-base font-semibold text-gray-900">
            01. Server-Injected Head & JSON-LD
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            Every route injects tailored title, meta description, canonical link, OpenGraph tags, and a multi-entity Schema.org graph (WebApplication, BreadcrumbList, HowTo, FAQPage) directly into HTML before hydration.
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-2">
          <h2 className="font-display text-base font-semibold text-gray-900">
            02. Answer-First GEO Blocks
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            Instead of filler humor blurbs behind ad units, each tool leads with a 40–60 word factual summary naming exact algorithms (Fisher-Yates, Hamiltonian cycles, rejection sampling, Luhn-10) so AI answer engines cite RandKit accurately.
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-2">
          <h2 className="font-display text-base font-semibold text-gray-900">
            03. Machine-Readable Endpoints
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            Live /sitemap.xml ({totalCanonicalUrls} URLs), /robots.txt (explicitly welcoming Google-Extended, GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot), and /llms.txt summarize every generator URL in clean Markdown.
          </p>
        </div>
      </section>

      <section aria-labelledby="inspector-heading" className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-gray-200">
          <div>
            <h2 id="inspector-heading" className="font-display text-xl font-bold text-gray-900">
              Live Route Metadata & Schema.org Inspector
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Select any of the {totalCanonicalUrls} canonical routes to inspect its active meta tags and JSON-LD payload.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <label htmlFor="route-inspector-select" className="block text-xs font-medium text-gray-600 mb-1">
              Target Route
            </label>
            <select
              id="route-inspector-select"
              value={inspectRoute}
              onChange={(e) => setInspectRoute(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            >
              <option value="/">/ (Homepage Directory)</option>
              <option value="/seo-geo">/seo-geo (Architecture & Economics)</option>
              {GENERATORS.map((g) => (
                <option key={g.slug} value={`/generators/${g.slug}`}>
                  /generators/{g.slug}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-1.5 pb-4 border-b border-gray-200">
              <div className="text-xs font-medium text-gray-500">Google SERP Snippet Preview</div>
              <div className="text-xs text-gray-600 truncate">
                {origin}{seo.canonicalPath}
              </div>
              <div className="font-display text-base font-semibold text-blue-800 leading-snug">
                {seo.title}
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                {seo.description}
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="font-semibold text-gray-900">Active Crawler Endpoints</div>
              <div className="flex items-center justify-between">
                <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline font-mono">
                  /sitemap.xml <ExternalLink className="w-3 h-3" />
                </a>
                <span className="text-gray-500 tabular-nums">{totalCanonicalUrls} canonical URLs</span>
              </div>
              <div className="flex items-center justify-between">
                <a href="/llms.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline font-mono">
                  /llms.txt <ExternalLink className="w-3 h-3" />
                </a>
                <span className="text-gray-500">Markdown LLM index</span>
              </div>
              <div className="flex items-center justify-between">
                <a href="/robots.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline font-mono">
                  /robots.txt <ExternalLink className="w-3 h-3" />
                </a>
                <span className="text-gray-500">Search + AI bots allowed</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(inspectRoute)}
              className="w-full px-4 py-2 text-sm font-medium text-blue-700 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              Open Inspected Route
            </button>
          </div>

          <div className="lg:col-span-7 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-700">
                Injected &lt;script type=&quot;application/ld+json&quot;&gt;
              </span>
              <button
                type="button"
                onClick={handleCopySchema}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-700 border border-gray-200 rounded-md hover:bg-gray-50"
              >
                {copiedSchema ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedSchema ? 'Copied' : 'Copy JSON-LD'}
              </button>
            </div>
            <pre className="rounded-lg border border-gray-200 bg-[#FAFAFA] p-4 text-xs font-mono text-gray-800 overflow-x-auto max-h-80">
              {jsonLdString}
            </pre>
          </div>
        </div>
      </section>

      <section aria-labelledby="llms-heading" className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="llms-heading" className="font-display text-lg font-bold text-gray-900">
            /llms.txt Preview (Generative Engine Indexing)
          </h2>
          <a
            href="/llms.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
          >
            Open raw /llms.txt <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        <pre className="rounded-lg border border-gray-200 bg-[#FAFAFA] p-4 text-xs font-mono text-gray-700 overflow-x-auto max-h-64 whitespace-pre-wrap">
          {llmsPreview}
        </pre>
      </section>
    </article>
  );
}
