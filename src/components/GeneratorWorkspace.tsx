import { ArrowRight, ChevronRight } from 'lucide-react';
import { GENERATOR_MAP, GENERATORS, type GeneratorMeta } from '../data/seoCatalog';
import { DatasetGenerator } from './tools/DatasetGenerator';
import { DevMockDataTools } from './tools/DevMockDataTools';
import { ListAndTeamTools } from './tools/ListAndTeamTools';
import { NumberAndGameTools } from './tools/NumberAndGameTools';
import { DataAndSecurityTools } from './tools/DataAndSecurityTools';

interface GeneratorWorkspaceProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function GeneratorWorkspace({ slug, onNavigate }: GeneratorWorkspaceProps) {
  const meta: GeneratorMeta | undefined = GENERATOR_MAP[slug];

  if (!meta) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-gray-900">Generator Not Found</h1>
        <p className="text-sm text-gray-600">
          The requested tool path does not exist. Explore all {GENERATORS.length} randomizers in the directory.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
        >
          Back to Directory
        </button>
      </div>
    );
  }

  const related = meta.relatedSlugs
    .map((s) => GENERATOR_MAP[s])
    .filter((item): item is GeneratorMeta => Boolean(item));

  return (
    <article className="space-y-12">
      <div className="space-y-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-500">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:text-gray-900 hover:underline"
          >
            Home
          </a>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{meta.categoryLabel}</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="text-gray-900 font-medium">{meta.shortName}</span>
        </nav>

        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 [text-wrap:balance]">
          {meta.h1}
        </h1>
        <p className="text-base text-gray-600 max-w-2xl">
          {meta.tagline}
        </p>
        <p className="text-xs font-mono text-gray-500">
          {meta.algorithmNote} · Client-side execution · Zero ads
        </p>

        {related.length > 0 && (
          <nav
            aria-label="Sibling tools in this cluster"
            className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-gray-200 text-xs sm:text-sm"
          >
            <span className="font-medium text-gray-500 whitespace-nowrap">Related generators:</span>
            {related.map((item) => (
              <a
                key={item.slug}
                href={`/generators/${item.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/generators/${item.slug}`);
                }}
                className="font-medium text-gray-700 hover:text-blue-700 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                {item.shortName}
              </a>
            ))}
          </nav>
        )}
      </div>

      <section aria-label={`${meta.name} interactive tool`}>
        {meta.kind === 'dataset' ? (
          <DatasetGenerator slug={meta.slug} onNavigate={onNavigate} />
        ) : meta.kind === 'devdata' ? (
          <DevMockDataTools slug={meta.slug} />
        ) : meta.kind === 'list' ? (
          <ListAndTeamTools slug={meta.slug} />
        ) : meta.kind === 'number-game' ? (
          <NumberAndGameTools slug={meta.slug} />
        ) : (
          <DataAndSecurityTools slug={meta.slug} onNavigate={onNavigate} />
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
        <section aria-labelledby="geo-summary-heading" className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-6 space-y-4">
          <h2 id="geo-summary-heading" className="font-display text-xl font-bold text-gray-900">
            How {meta.shortName} Works
          </h2>
          <p className="text-sm sm:text-base text-gray-700 leading-relaxed">
            {meta.answerFirstSummary}
          </p>

          <div className="pt-3 border-t border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900 mb-2.5">Step-by-Step Guide</h3>
            <ol className="space-y-2 text-sm text-gray-600">
              {meta.howToSteps.map((step, idx) => (
                <li key={idx} className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-gray-900 mb-3">
              Common Use Cases
            </h2>
            <ul className="space-y-2 text-sm text-gray-600">
              {meta.useCases.map((u) => (
                <li key={u} className="flex items-baseline gap-2">
                  <span aria-hidden="true" className="text-gray-400">—</span>
                  <span>{u}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-gray-900 mb-3">
              Related Tools
            </h2>
            <div className="divide-y divide-gray-100">
              {related.map((item) => (
                <a
                  key={item.slug}
                  href={`/generators/${item.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/generators/${item.slug}`);
                  }}
                  className="flex items-center justify-between py-2.5 text-sm font-medium text-gray-800 hover:text-blue-700"
                >
                  <span>{item.name}</span>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </a>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <section aria-labelledby="tool-faq-heading" className="max-w-3xl space-y-4">
        <h2 id="tool-faq-heading" className="font-display text-xl font-bold text-gray-900">
          {meta.shortName} FAQ
        </h2>
        <div className="divide-y divide-gray-200 bg-white border border-gray-200 rounded-xl">
          {meta.faqs.map((faq, idx) => (
            <details key={faq.question} className="group p-5" open={idx === 0}>
              <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium text-gray-900 list-none">
                <span>{faq.question}</span>
                <span className="text-gray-400 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
              </summary>
              <p className="mt-3 text-sm text-gray-600 leading-relaxed">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-label="Quick tool switcher" className="pt-4 border-t border-gray-200">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">
          Browse All {GENERATORS.length} Generators
        </h2>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
          {GENERATORS.map((g) => (
            <a
              key={g.slug}
              href={`/generators/${g.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/generators/${g.slug}`);
              }}
              className={`hover:text-blue-700 hover:underline ${
                g.slug === meta.slug ? 'font-semibold text-blue-700' : ''
              }`}
            >
              {g.shortName}
            </a>
          ))}
        </div>
      </section>
    </article>
  );
}
