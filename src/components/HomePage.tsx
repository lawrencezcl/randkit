import { getPublicPage, publicToolGroups } from '../data/publicPages';
import { PublicProse } from './PublicProse';
import { QuickSandbox } from './QuickSandbox';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const page = getPublicPage('/');
  if (!page) return null;

  const follow = (event: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="space-y-16">
      <section aria-labelledby="hero-heading" className="space-y-6">
        <div className="max-w-3xl space-y-3">
          <h1
            id="hero-heading"
            className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-gray-900 [text-wrap:balance]"
          >
            {page.h1}
          </h1>
          <p className="text-base sm:text-lg text-gray-800 leading-relaxed">{page.lead}</p>
          <p className="text-base text-gray-600 leading-relaxed">{page.summary}</p>
        </div>
        <QuickSandbox onNavigate={onNavigate} />
      </section>

      {publicToolGroups().map((group) => (
        <section key={group.title} aria-labelledby={`${group.title.toLowerCase().replace(/\s+/g, '-')}-heading`} className="space-y-4">
          <h2 id={`${group.title.toLowerCase().replace(/\s+/g, '-')}-heading`} className="font-display text-2xl font-bold tracking-tight text-gray-900">
            {group.title}
          </h2>
          {group.note && <p className="max-w-3xl text-sm text-gray-600 leading-relaxed">{group.note}</p>}
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {group.tools.map((tool) => (
              <li key={tool.path}>
                <a
                  href={tool.path}
                  onClick={(event) => follow(event, tool.path)}
                  className="flex h-full flex-col gap-2 rounded-xl border border-gray-200 bg-white p-5 hover:border-gray-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <h3 className="font-display text-base font-semibold text-gray-900">{tool.h1}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{tool.lead}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <PublicProse page={page} showIntro={false} onNavigate={onNavigate} />
    </div>
  );
}
