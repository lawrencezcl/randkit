import type { PublicPage } from '../data/publicPages';

interface PublicProseProps {
  page: PublicPage;
  showIntro?: boolean;
  onNavigate: (path: string) => void;
}

export function PublicProse({ page, showIntro = true, onNavigate }: PublicProseProps) {
  const follow = (event: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="space-y-8">
      {showIntro && (
        <div className="max-w-3xl space-y-3">
          {page.path !== '/' && (
            <nav aria-label="Breadcrumb" className="text-xs text-gray-500">
              <a href="/" onClick={(event) => follow(event, '/')} className="hover:text-gray-900 hover:underline">
                Home
              </a>
              <span aria-hidden="true"> / </span>
              <span className="text-gray-900">{page.h1}</span>
            </nav>
          )}
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 [text-wrap:balance]">
            {page.h1}
          </h1>
          <p className="text-base sm:text-lg text-gray-800 leading-relaxed">{page.lead}</p>
          <p className="text-base text-gray-600 leading-relaxed">{page.summary}</p>
        </div>
      )}

      {page.steps.length > 0 && (
        <section aria-labelledby={`${page.path}-steps`} className="max-w-3xl">
          <h2 id={`${page.path}-steps`} className="font-display text-xl font-bold text-gray-900">
            {page.stepsTitle}
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm sm:text-base text-gray-700">
            {page.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      {page.limits.length > 0 && (
        <section aria-labelledby={`${page.path}-limits`} className="max-w-3xl">
          <h2 id={`${page.path}-limits`} className="font-display text-xl font-bold text-gray-900">
            {page.limitsTitle}
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm sm:text-base text-gray-700">
            {page.limits.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
        </section>
      )}

      {page.notes?.map((note) => (
        <section key={note.title} aria-labelledby={`${page.path}-${note.title}`} className="max-w-3xl space-y-3">
          <h2 id={`${page.path}-${note.title}`} className="font-display text-xl font-bold text-gray-900">
            {note.title}
          </h2>
          {note.paragraphs.map((paragraph) => (
            <p key={paragraph} className="text-sm sm:text-base text-gray-700 leading-relaxed">
              {paragraph}
            </p>
          ))}
        </section>
      ))}

      {page.faqs.length > 0 && (
        <section aria-labelledby={`${page.path}-questions`} className="max-w-3xl space-y-4">
          <h2 id={`${page.path}-questions`} className="font-display text-xl font-bold text-gray-900">
            Questions
          </h2>
          <div className="divide-y divide-gray-200 bg-white border border-gray-200 rounded-xl">
            {page.faqs.map((faq) => (
              <details key={faq.question} className="group p-5" open>
                <summary className="cursor-pointer font-medium text-gray-900">{faq.question}</summary>
                <p className="mt-3 text-sm text-gray-600 leading-relaxed">{faq.answer}</p>
                {faq.links && faq.links.length > 0 && (
                  <ul className="mt-3 space-y-1 text-sm">
                    {faq.links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          onClick={(event) => follow(event, link.href)}
                          className="font-medium text-blue-800 hover:underline underline-offset-4"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            ))}
          </div>
        </section>
      )}

      {page.related.length > 0 && (
        <nav aria-label="Related pages" className="max-w-3xl">
          <h2 className="font-display text-xl font-bold text-gray-900">Related pages</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {page.related.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={(event) => follow(event, link.href)}
                  className="font-medium text-blue-800 hover:underline underline-offset-4"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
