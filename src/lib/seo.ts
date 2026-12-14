/**
 * Structured data (schema.org JSON-LD) and machine-readable helpers.
 * Search engines and AI assistants (ChatGPT, Claude, Perplexity, Gemini…) read these
 * to understand who Unlimora is, what it offers and how to contact it.
 */
import { site } from '../config/site';
import { t, localize, routes, type Lang } from '../i18n';

const origin = site.url;
const abs = (path: string) => new URL(path, origin).href;

export const ids = {
  organization: `${origin}/#organization`,
  website: `${origin}/#website`,
};

/** Countries we work with (ISO 3166-1), plus the region as a whole. */
const areaServed = [
  { '@type': 'Place', name: 'Middle East' },
  ...['Jordan', 'United Arab Emirates', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Bahrain', 'Oman', 'Egypt'].map((name) => ({
    '@type': 'Country',
    name,
  })),
];

/** FAQ items with contact placeholders filled in. */
export function faqItems(lang: Lang) {
  return t(lang).faq.items.map(({ q, a }) => ({
    q,
    a: a.replaceAll('{phone}', site.phoneDisplay).replaceAll('{email}', site.email),
  }));
}

function serviceNodes(lang: Lang) {
  const d = t(lang);
  return d.serviceList.map((s) => ({
    '@type': 'Service',
    '@id': `${abs(localize(routes.services, lang))}#${s.id}`,
    name: s.title,
    description: s.lead,
    serviceType: s.title,
    url: `${abs(localize(routes.services, lang))}#${s.id}`,
    provider: { '@id': ids.organization },
    areaServed,
    availableLanguage: ['en', 'ar'],
    audience: { '@type': 'BusinessAudience', name: d.services.audience },
  }));
}

function organization(lang: Lang) {
  const d = t(lang);
  return {
    '@type': ['Organization', 'ProfessionalService'],
    '@id': ids.organization,
    name: 'Unlimora',
    alternateName: ['أنليمورا', 'Unlimora Tech'],
    url: `${origin}/`,
    logo: { '@type': 'ImageObject', url: abs('/brand/unlimora-app-icon.png'), width: 512, height: 512 },
    image: abs(lang === 'ar' ? '/og/og-ar.png' : '/og/og-en.png'),
    slogan: d.meta.slogan,
    description: d.meta.description,
    email: site.email,
    telephone: `+${site.whatsapp}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Amman', addressCountry: 'JO' },
    areaServed,
    knowsLanguage: ['en', 'ar'],
    knowsAbout: d.services.knowsAbout,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      telephone: `+${site.whatsapp}`,
      email: site.email,
      url: abs(localize(routes.contact, lang)),
      availableLanguage: ['English', 'Arabic'],
      areaServed,
    },
    sameAs: [site.social.linkedin, site.social.instagram],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: d.services.eyebrow,
      itemListElement: d.serviceList.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@id': `${abs(localize(routes.services, lang))}#${s.id}` },
      })),
    },
  };
}

export type PageType = 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';

interface PageInfo {
  lang: Lang;
  url: string;
  title: string;
  description: string;
  type?: PageType;
  /** Adds the FAQ (FAQPage) to this page's data. */
  faq?: boolean;
}

/** One JSON-LD graph per page: organization, website, the page itself and the services it offers. */
export function pageGraph({ lang, url, title, description, type = 'WebPage', faq = false }: PageInfo) {
  const inLanguage = lang === 'ar' ? 'ar' : 'en';
  const pageId = `${url}#webpage`;
  const graph: Record<string, unknown>[] = [
    organization(lang),
    {
      '@type': 'WebSite',
      '@id': ids.website,
      name: 'Unlimora',
      alternateName: 'أنليمورا',
      url: `${origin}/`,
      inLanguage: ['en', 'ar'],
      publisher: { '@id': ids.organization },
    },
    {
      '@type': faq ? 'FAQPage' : type,
      '@id': pageId,
      url,
      name: title,
      description,
      inLanguage,
      isPartOf: { '@id': ids.website },
      about: { '@id': ids.organization },
      publisher: { '@id': ids.organization },
      ...(faq && {
        mainEntity: faqItems(lang).map(({ q, a }) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      }),
    },
  ];
  graph.push(...serviceNodes(lang));
  return { '@context': 'https://schema.org', '@graph': graph };
}
