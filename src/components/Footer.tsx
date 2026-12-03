import { GENERATORS } from '../data/seoCatalog';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="border-t border-gray-200 bg-white mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-gray-200">
          <div className="md:col-span-1">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="font-display text-lg font-bold text-gray-900"
            >
              RandKit
            </a>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              Ad-free, client-side random generators powered by Web Crypto CSPRNG and Fisher-Yates shuffling.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Lists, Words & Games</h2>
            <ul className="space-y-2 text-sm text-gray-600">
              {[
                'list-randomizer',
                'team-generator',
                'secret-santa',
                'boggle-board',
                'pictionary-words',
                'random-words',
              ]
                .map((slug) => GENERATORS.find((g) => g.slug === slug))
                .filter((g): g is NonNullable<typeof g> => Boolean(g))
                .map((g) => (
                  <li key={g.slug}>
                    <a
                      href={`/generators/${g.slug}`}
                      onClick={(e) => handleLink(e, `/generators/${g.slug}`)}
                      className="hover:text-gray-900 hover:underline underline-offset-4"
                    >
                      {g.name}
                    </a>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Names, Numbers & Dev QA</h2>
            <ul className="space-y-2 text-sm text-gray-600">
              {[
                'random-names',
                'random-numbers',
                'dice-roller',
                'test-credit-cards',
                'random-ip-addresses',
                'random-emails',
              ]
                .map((slug) => GENERATORS.find((g) => g.slug === slug))
                .filter((g): g is NonNullable<typeof g> => Boolean(g))
                .map((g) => (
                  <li key={g.slug}>
                    <a
                      href={`/generators/${g.slug}`}
                      onClick={(e) => handleLink(e, `/generators/${g.slug}`)}
                      className="hover:text-gray-900 hover:underline underline-offset-4"
                    >
                      {g.shortName}
                    </a>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Search & AI Discovery</h2>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>
                <a
                  href="/seo-geo"
                  onClick={(e) => handleLink(e, '/seo-geo')}
                  className="hover:text-gray-900 hover:underline underline-offset-4"
                >
                  SEO, GEO & Economics
                </a>
              </li>
              <li>
                <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="hover:text-gray-900 hover:underline underline-offset-4">
                  sitemap.xml
                </a>
              </li>
              <li>
                <a href="/llms.txt" target="_blank" rel="noreferrer" className="hover:text-gray-900 hover:underline underline-offset-4">
                  llms.txt (AI Crawler Spec)
                </a>
              </li>
              <li>
                <a href="/robots.txt" target="_blank" rel="noreferrer" className="hover:text-gray-900 hover:underline underline-offset-4">
                  robots.txt
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-gray-500">
          <p>RandKit · Client-side Web Crypto execution · Zero user data uploaded</p>
          <p className="tabular-nums">{GENERATORS.length} Randomizer Tools · Schema.org JSON-LD Enabled</p>
        </div>
      </div>
    </footer>
  );
}
