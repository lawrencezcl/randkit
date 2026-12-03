import { PUBLIC_TOOLS, type PublicPage } from '../data/publicPages';
import { GENERATOR_MAP, type GeneratorMeta } from '../data/seoCatalog';
import { NotFoundPage } from './NotFoundPage';
import { PublicProse } from './PublicProse';
import { DatasetGenerator } from './tools/DatasetGenerator';
import { DevMockDataTools } from './tools/DevMockDataTools';
import { ListAndTeamTools } from './tools/ListAndTeamTools';
import { NumberAndGameTools } from './tools/NumberAndGameTools';
import { DataAndSecurityTools } from './tools/DataAndSecurityTools';
import { GiveawayDrawTool } from './tools/GiveawayDrawTool';
import { TestAddressTool } from './tools/TestAddressTool';

interface GeneratorWorkspaceProps {
  slug: string;
  page?: PublicPage;
  search?: string;
  onNavigate: (path: string) => void;
}

export function GeneratorWorkspace({ slug, page, search = '', onNavigate }: GeneratorWorkspaceProps) {
  const meta: GeneratorMeta | undefined = GENERATOR_MAP[slug];

  if (!meta) {
    return <NotFoundPage onNavigate={onNavigate} />;
  }

  const follow = (event: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <article className="space-y-12">
      {page ? (
        <div className="max-w-3xl space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs text-gray-500">
            <a href="/" onClick={(event) => follow(event, '/')} className="hover:text-gray-900 hover:underline">
              Home
            </a>
            <span aria-hidden="true"> / </span>
            <span className="text-gray-900">{page.h1}</span>
          </nav>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 [text-wrap:balance]">
            {page.h1}
          </h1>
          <p className="text-base text-gray-800 leading-relaxed">{page.lead}</p>
          <p className="text-base text-gray-600 leading-relaxed">{page.summary}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs text-gray-500">
            <a href="/" onClick={(event) => follow(event, '/')} className="hover:text-gray-900 hover:underline">
              Home
            </a>
            <span aria-hidden="true"> / </span>
            <span className="text-gray-900 font-medium">{meta.h1}</span>
          </nav>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 [text-wrap:balance]">
            {meta.h1}
          </h1>
          <p className="text-base text-gray-600 max-w-2xl">{meta.answerFirstSummary}</p>
          <p className="text-sm text-gray-500">
            This utility is not part of the public RandomKit index.
          </p>
        </div>
      )}

      <section aria-label={`${meta.name} interactive tool`}>
        {meta.kind === 'dataset' ? (
          <DatasetGenerator slug={meta.slug} onNavigate={onNavigate} />
        ) : meta.kind === 'devdata' ? (
          <DevMockDataTools slug={meta.slug} />
        ) : meta.kind === 'giveaway' ? (
          <GiveawayDrawTool search={search} onNavigate={onNavigate} />
        ) : meta.kind === 'form-test' ? (
          <TestAddressTool search={search} />
        ) : meta.kind === 'list' ? (
          <ListAndTeamTools slug={meta.slug} />
        ) : meta.kind === 'number-game' ? (
          <NumberAndGameTools slug={meta.slug} />
        ) : (
          <DataAndSecurityTools slug={meta.slug} onNavigate={onNavigate} />
        )}
      </section>

      {page ? (
        <PublicProse page={page} showIntro={false} onNavigate={onNavigate} />
      ) : (
        <nav aria-label="Public tools" className="pt-4 border-t border-gray-200">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Public RandomKit tools</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-700">
            {PUBLIC_TOOLS.map((tool) => (
              <li key={tool.path}>
                <a
                  href={tool.path}
                  onClick={(event) => follow(event, tool.path)}
                  className="hover:text-blue-800 hover:underline"
                >
                  {tool.h1}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </article>
  );
}
