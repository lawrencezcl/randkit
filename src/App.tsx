import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { NotFoundPage } from './components/NotFoundPage';
import { PublicProse } from './components/PublicProse';
import { GeneratorWorkspace } from './components/GeneratorWorkspace';
import { canonicalRedirectTarget, classifyPath } from './data/publicPages';
import { useDocumentSeo } from './utils/useDocumentSeo';

export default function App() {
  const [currentUrl, setCurrentUrl] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/',
  );

  const queryIndex = currentUrl.indexOf('?');
  const pathname = (queryIndex === -1 ? currentUrl : currentUrl.slice(0, queryIndex)).replace(/\/+$/, '') || '/';
  const search = queryIndex === -1 ? '' : currentUrl.slice(queryIndex);
  useDocumentSeo(currentUrl);

  useEffect(() => {
    const onPopState = () => {
      setCurrentUrl(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const target = canonicalRedirectTarget(currentUrl);
    if (!target || typeof window === 'undefined') return;
    window.history.replaceState({}, '', target);
    setCurrentUrl(target);
  }, [currentUrl]);

  const navigate = useCallback((targetPath: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', targetPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setCurrentUrl(targetPath);
  }, []);

  const route = classifyPath(pathname);

  let content: React.ReactNode;
  if (route.type === 'not-found') {
    content = <NotFoundPage onNavigate={navigate} />;
  } else if (route.type === 'unlisted') {
    content = <GeneratorWorkspace slug={route.slug} onNavigate={navigate} />;
  } else if (route.page.kind === 'home') {
    content = <HomePage onNavigate={navigate} />;
  } else if (route.page.kind === 'tool') {
    const slug = route.page.path.replace('/generators/', '');
    content = <GeneratorWorkspace slug={slug} page={route.page} search={search} onNavigate={navigate} />;
  } else {
    content = <PublicProse page={route.page} onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111827]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <Header currentPath={pathname} onNavigate={navigate} />
      <main id="main" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {content}
      </main>
      <Footer onNavigate={navigate} />
    </div>
  );
}
