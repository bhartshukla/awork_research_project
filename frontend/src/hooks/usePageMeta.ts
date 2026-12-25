import { useEffect } from 'react';

interface PageMetaOptions {
  title: string;
  description: string;
  path: string;
}

function ensureMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function ensureCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

export function usePageMeta({ title, description, path }: PageMetaOptions) {
  useEffect(() => {
    document.title = title;

    const configuredSiteUrl = (import.meta.env.VITE_SITE_URL || '').trim();
    const origin = (configuredSiteUrl || window.location.origin).replace(/\/+$/, '');
    const canonicalUrl = `${origin}${path}`;
    const socialImage = `${origin}/logo.png`;

    ensureMeta('name', 'description', description);
    ensureMeta('name', 'robots', 'index,follow');
    ensureMeta('property', 'og:title', title);
    ensureMeta('property', 'og:description', description);
    ensureMeta('property', 'og:url', canonicalUrl);
    ensureMeta('property', 'og:image', socialImage);
    ensureMeta('name', 'twitter:title', title);
    ensureMeta('name', 'twitter:description', description);
    ensureMeta('name', 'twitter:image', socialImage);
    ensureCanonical(canonicalUrl);
  }, [title, description, path]);
}
