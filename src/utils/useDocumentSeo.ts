import { useEffect } from 'react';
import { getDocumentModel } from './documentResponse';

export function useDocumentSeo(pathname: string) {
  useEffect(() => {
    const origin = window.location.origin;
    const model = getDocumentModel(pathname, origin);

    document.title = model.title;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', 'name', 'description', model.description);
    setMeta('meta[name="robots"]', 'name', 'robots', model.robots);
    setMeta('meta[property="og:title"]', 'property', 'og:title', model.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', model.description);
    setMeta('meta[property="og:type"]', 'property', 'og:type', model.ogType);
    setMeta('meta[property="og:site_name"]', 'property', 'og:site_name', 'RandomKit');
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', model.title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', model.description);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (model.canonicalUrl) {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', model.canonicalUrl);
      setMeta('meta[property="og:url"]', 'property', 'og:url', model.canonicalUrl);
    } else if (canonical) {
      canonical.remove();
    }

    let ldScript = document.querySelector('script[type="application/ld+json"]') as HTMLScriptElement | null;
    if (model.jsonLd) {
      if (!ldScript) {
        ldScript = document.createElement('script');
        ldScript.type = 'application/ld+json';
        document.head.appendChild(ldScript);
      }
      ldScript.textContent = JSON.stringify(model.jsonLd);
    } else if (ldScript) {
      ldScript.remove();
    }
  }, [pathname]);
}
