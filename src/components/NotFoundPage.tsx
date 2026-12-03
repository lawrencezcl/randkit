import { NOT_FOUND_COPY } from '../data/publicPages';

interface NotFoundPageProps {
  onNavigate: (path: string) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  const follow = (event: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <article className="max-w-2xl space-y-4 py-8">
      <h1 className="font-display text-3xl font-bold tracking-tight text-gray-900">{NOT_FOUND_COPY.h1}</h1>
      <p className="text-base text-gray-600 leading-relaxed">{NOT_FOUND_COPY.summary}</p>
      <ul className="space-y-2 text-sm">
        <li>
          <a href="/" onClick={(event) => follow(event, '/')} className="font-medium text-blue-800 hover:underline">
            Homepage
          </a>
        </li>
        <li>
          <a
            href="/methods"
            onClick={(event) => follow(event, '/methods')}
            className="font-medium text-blue-800 hover:underline"
          >
            Methods
          </a>
        </li>
        <li>
          <a href="/about" onClick={(event) => follow(event, '/about')} className="font-medium text-blue-800 hover:underline">
            About
          </a>
        </li>
      </ul>
    </article>
  );
}
