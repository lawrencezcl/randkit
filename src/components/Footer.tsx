import { PUBLIC_TOOLS } from '../data/publicPages';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const handleLink = (event: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (path.startsWith('/sitemap') || path.startsWith('/robots') || path.startsWith('/llms')) return;
    event.preventDefault();
    onNavigate(path);
  };

  const policyLinks = [
    { href: '/methods', label: 'Methods' },
    { href: '/about', label: 'About' },
    { href: '/privacy', label: 'Privacy' },
    { href: '/terms', label: 'Terms' },
  ];

  return (
    <footer className="border-t border-gray-200 bg-white mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-gray-200">
          <div>
            <a href="/" onClick={(event) => handleLink(event, '/')} className="font-display text-lg font-bold text-gray-900">
              RandomKit
            </a>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              RandomKit tools are free to use in the browser. Lists, passwords, and form-test data are not uploaded.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Tools</h2>
            <ul className="space-y-2 text-sm text-gray-600">
              {PUBLIC_TOOLS.map((tool) => (
                <li key={tool.path}>
                  <a
                    href={tool.path}
                    onClick={(event) => handleLink(event, tool.path)}
                    className="hover:text-gray-900 hover:underline underline-offset-4"
                  >
                    {tool.h1}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-3">About this site</h2>
            <ul className="space-y-2 text-sm text-gray-600">
              {policyLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(event) => handleLink(event, link.href)}
                    className="hover:text-gray-900 hover:underline underline-offset-4"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a href="/sitemap.xml" className="hover:text-gray-900 hover:underline underline-offset-4">
                  Sitemap
                </a>
              </li>
            </ul>
          </div>
        </div>
        <p className="pt-6 text-xs text-gray-500">
          RandomKit · Draws run in the browser · No account
        </p>
      </div>
    </footer>
  );
}
