import en from './en.json';
import ar from './ar.json';

export const languages = { en: 'English', ar: 'العربية' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'en';

export type Dictionary = typeof en;

// ar.json must have the same shape as en.json (checked by `astro check` / your editor).
const dictionaries: Record<Lang, Dictionary> = { en, ar };

export function t(lang: Lang): Dictionary {
  return dictionaries[lang];
}

export function dir(lang: Lang): 'ltr' | 'rtl' {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

/** The `lang` param for routes under src/pages/[...lang]/ : undefined = English (no prefix). */
export function langFromParam(param: string | undefined): Lang {
  return param === 'ar' ? 'ar' : 'en';
}

/** getStaticPaths helper: builds every page once per language. */
export function langPaths() {
  return [{ params: { lang: undefined } }, { params: { lang: 'ar' } }];
}

/** Page routes (without language prefix). */
export const routes = {
  home: '/',
  services: '/services/',
  pricing: '/pricing/',
  work: '/work/',
  about: '/about/',
  contact: '/contact/',
} as const;
export type RouteKey = keyof typeof routes;

/** Prefixes a path with the language segment: ("/services/", "ar") -> "/ar/services/". */
export function localize(path: string, lang: Lang): string {
  if (lang === defaultLang) return path;
  return path === '/' ? `/${lang}/` : `/${lang}${path}`;
}

/** Removes a language prefix: "/ar/services/" -> "/services/". */
export function stripLang(pathname: string): string {
  const m = pathname.match(/^\/(ar)(\/.*)?$/);
  if (!m) return pathname;
  return m[2] || '/';
}
