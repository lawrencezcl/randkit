import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { QuickSandbox } from './components/QuickSandbox';
import { GeneratorDirectory } from './components/GeneratorDirectory';
import { GeneratorWorkspace } from './components/GeneratorWorkspace';
import { SeoGeoPage } from './components/SeoGeoPage';
import { useDocumentSeo } from './utils/useDocumentSeo';

export default function App() {
  const [currentUrl, setCurrentUrl] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/',
  );

  const pathname = currentUrl.split('?')[0].replace(/\/+$/, '') || '/';
  useDocumentSeo(pathname);

  useEffect(() => {
    const onPopState = () => {
      setCurrentUrl(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((targetPath: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', targetPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setCurrentUrl(targetPath);
  }, []);

  const genMatch = pathname.match(/^\/generators\/([a-z0-9-]+)$/);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111827]">
      <Header currentPath={pathname} onNavigate={navigate} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {pathname === '/seo-geo' ? (
          <SeoGeoPage onNavigate={navigate} />
        ) : genMatch ? (
          <GeneratorWorkspace slug={genMatch[1]} onNavigate={navigate} />
        ) : (
          <div className="space-y-16">
            <section aria-labelledby="hero-heading" className="space-y-6">
              <div className="max-w-3xl space-y-3">
                <h1
                  id="hero-heading"
                  className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-gray-900 [text-wrap:balance]"
                >
                  Fair Random Lists, Teams, and Decisions Without the Clutter
                </h1>
                <p className="text-base sm:text-lg text-gray-600 leading-relaxed">
                  Shuffle custom lists, split balanced groups, roll tabletop dice, and generate numbers or passwords locally in your browser using Web Crypto randomness and verifiable seeds.
                </p>
              </div>

              <QuickSandbox onNavigate={navigate} />
            </section>

            <GeneratorDirectory onNavigate={navigate} />
          </div>
        )}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
