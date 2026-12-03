import { useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  GENERATORS,
  type GeneratorCategory,
} from '../data/seoCatalog';

interface GeneratorDirectoryProps {
  onNavigate: (path: string) => void;
}

const CATEGORIES: Array<GeneratorCategory | 'all'> = [
  'all',
  'lists',
  'words',
  'names',
  'numbers',
  'devdata',
  'choices',
];

export function GeneratorDirectory({ onNavigate }: GeneratorDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<GeneratorCategory | 'all'>('all');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = GENERATORS.filter((g) => {
    const matchesCategory = activeCategory === 'all' || g.category === activeCategory;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      g.name.toLowerCase().includes(normalizedQuery) ||
      g.shortName.toLowerCase().includes(normalizedQuery) ||
      g.tagline.toLowerCase().includes(normalizedQuery) ||
      g.categoryLabel.toLowerCase().includes(normalizedQuery) ||
      g.useCases.some((u) => u.toLowerCase().includes(normalizedQuery))
    );
  });

  return (
    <div className="space-y-16">
      <section aria-labelledby="directory-heading" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 id="directory-heading" className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              All Random Generators
            </h2>
            <p className="mt-1.5 text-sm text-gray-600">
              {GENERATORS.length} client-side utilities · Zero ads · Verifiable seed permalinks
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <label htmlFor="directory-search" className="sr-only">
              Search generators
            </label>
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="directory-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools (e.g. team, dice)"
              className="w-full rounded-lg border border-gray-200 bg-white pl-9 pr-9 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-700 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div role="tablist" aria-label="Filter generators by category" className="flex flex-wrap items-center gap-1.5 p-1 bg-gray-100 rounded-lg w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors duration-150 ${
                activeCategory === cat
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
            <p className="text-sm font-medium text-gray-900">
              No generators matched “{searchQuery}”.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('all');
              }}
              className="mt-3 px-4 py-2 text-xs font-medium text-blue-700 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div data-testid="generator-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((gen) => (
              <a
                key={gen.slug}
                href={`/generators/${gen.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/generators/${gen.slug}`);
                }}
                className="group flex flex-col justify-between bg-white border border-gray-200 rounded-xl p-5 hover:border-gray-400 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-blue-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-semibold text-gray-900 group-hover:text-blue-700 transition-colors">
                      {gen.name}
                    </h3>
                    <ArrowUpRight className="w-4 h-4 text-gray-400 group-hover:text-blue-700 shrink-0 mt-0.5" />
                  </div>
                  <p className="mt-2 text-sm text-gray-600 leading-relaxed">
                    {gen.tagline}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-500">
                  <span>{gen.categoryLabel}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{gen.useCases[0]}</span>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="geo-comparison-heading" className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8">
        <div className="max-w-3xl">
          <h2 id="geo-comparison-heading" className="font-display text-2xl font-bold tracking-tight text-gray-900">
            Engineered for Fairness, Google SEO, and AI Search (GEO)
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-gray-600 leading-relaxed">
            Legacy randomizer directories rely on ad-heavy templates, thin humor blurbs, and unverified Math.random() calls. RandKit delivers an answer-first knowledge structure and cryptographic fairness on every URL.
          </p>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm border-t border-gray-200">
            <thead>
              <tr className="border-b border-gray-200 text-xs text-gray-500">
                <th className="py-3 pr-4 font-semibold">Capability</th>
                <th className="py-3 px-4 font-semibold text-gray-900">RandKit</th>
                <th className="py-3 pl-4 font-semibold">Legacy Ad-Supported Lists</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="py-3 pr-4 font-medium text-gray-900">Randomness Source</td>
                <td className="py-3 px-4 text-gray-700">Web Crypto CSPRNG with rejection sampling</td>
                <td className="py-3 pl-4 text-gray-500">Unseeded Math.random()</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-gray-900">Auditability</td>
                <td className="py-3 px-4 text-gray-700">Deterministic verification seed permalinks (?seed=)</td>
                <td className="py-3 pl-4 text-gray-500">None (ephemeral client state)</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-gray-900">Google Structured Data</td>
                <td className="py-3 px-4 text-gray-700">Server-injected WebApplication, HowTo, BreadcrumbList & FAQPage JSON-LD</td>
                <td className="py-3 pl-4 text-gray-500">Missing or minimal</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-gray-900">GEO / AI Citations</td>
                <td className="py-3 px-4 text-gray-700">Answer-first factual summaries, comparison tables & /llms.txt</td>
                <td className="py-3 pl-4 text-gray-500">Thin two-sentence blurbs behind ad blocks</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-gray-900">Data Export</td>
                <td className="py-3 px-4 text-gray-700">One-click Clipboard, JSON &amp; RFC-4180 CSV downloads</td>
                <td className="py-3 pl-4 text-gray-500">Manual text selection only</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="home-faq-heading" className="max-w-3xl space-y-4">
        <h2 id="home-faq-heading" className="font-display text-2xl font-bold tracking-tight text-gray-900">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-gray-200 bg-white border border-gray-200 rounded-xl">
          <details className="group p-5" open>
            <summary className="flex cursor-pointer items-center justify-between font-medium text-gray-900 list-none">
              <span>How is RandKit better for Google SEO and GEO than RandomLists.com?</span>
              <span className="text-gray-400 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
            </summary>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              Every generator page serves unique canonical metadata, server-injected Schema.org JSON-LD graphs (WebApplication, HowTo, FAQPage, BreadcrumbList), a concise answer-first factual summary designed for AI search citations, zero layout-shifting ad slots, and a machine-readable /llms.txt index.
            </p>
          </details>
          <details className="group p-5">
            <summary className="flex cursor-pointer items-center justify-between font-medium text-gray-900 list-none">
              <span>Are my custom lists, rosters, or passwords uploaded anywhere?</span>
              <span className="text-gray-400 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
            </summary>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              No. All randomization, Fisher-Yates shuffling, team splitting, and password entropy generation run strictly inside your browser using window.crypto.getRandomValues. Nothing is transmitted to any backend server.
            </p>
          </details>
          <details className="group p-5">
            <summary className="flex cursor-pointer items-center justify-between font-medium text-gray-900 list-none">
              <span>How do I prove a giveaway, raffle, or draft order was fair?</span>
              <span className="text-gray-400 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
            </summary>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              Click Share Seed URL in the List Randomizer, Team Generator, Pair Generator, or Draft Order tool. Anyone opening the ?seed= permalink with the same participant list reproduces the exact sequence deterministically.
            </p>
          </details>
        </div>
      </section>
    </div>
  );
}
