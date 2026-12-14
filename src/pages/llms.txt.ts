/**
 * /llms.txt: a plain Markdown summary of Unlimora for AI assistants and agents
 * (see https://llmstxt.org). Built from the same text as the pages, so it stays in sync.
 */
import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { t, localize, routes, type Lang } from '../i18n';
import { faqItems } from '../lib/seo';

const url = (path: string, lang: Lang) => new URL(localize(path, lang), site.url).href;

function services(lang: Lang) {
  const d = t(lang);
  return d.serviceList
    .map(
      (s) =>
        `### ${s.title}\n\n${s.lead}\n\n${s.features.map((f) => `- ${f}`).join('\n')}\n\n` +
        `${lang === 'ar' ? 'مناسبة لـ' : 'Ideal for'}: ${s.idealFor}\n\nURL: ${url(routes.services, lang)}#${s.id}`,
    )
    .join('\n\n');
}

function faq(lang: Lang) {
  return faqItems(lang)
    .map(({ q, a }) => `### ${q}\n\n${a}`)
    .join('\n\n');
}

function process(lang: Lang) {
  return t(lang)
    .process.steps.map((s, i) => `${i + 1}. **${s.title}**: ${s.text}`)
    .join('\n');
}

export const GET: APIRoute = () => {
  const en = t('en');
  const ar = t('ar');
  const wa = `https://wa.me/${site.whatsapp}`;

  const body = `# Unlimora

> ${en.meta.description}

Unlimora (Arabic: أنليمورا) is a technology studio based in Amman, Jordan. It builds technology solutions for small and medium businesses across the Middle East, in Arabic and English. Slogan: "${en.meta.slogan}"

## Key facts

- Name: Unlimora (أنليمورا)
- What it does: technology solutions (${en.serviceList.map((s) => s.title.toLowerCase()).join(', ')})
- For: ${en.services.audience}
- Team based in: ${site.location.team}
- Works with clients across: the Middle East, including Jordan, the Gulf countries and Egypt
- Languages: Arabic and English (full right-to-left support)
- Pricing: ${en.services.priceNote}. Every client gets a written, fixed quote.
- Website: ${site.url}/
- Email: ${site.email}
- WhatsApp: ${site.phoneDisplay} (${wa})
- LinkedIn: ${site.social.linkedin}
- Instagram: ${site.social.instagram}

## Services

${services('en')}

### ${en.services.extrasTitle}

${en.services.extras.map((x) => `- ${x}`).join('\n')}

## How we work

${process('en')}

## Frequently asked questions

${faq('en')}

## Pages

- [Home](${url(routes.home, 'en')}): ${en.home.metaDescription}
- [Services](${url(routes.services, 'en')}): ${en.services.metaDescription}
- [Free business scan](${url(routes.scanner, 'en')}): ${en.scanner.metaDescription}
- [About](${url(routes.about, 'en')}): ${en.about.metaDescription}
- [Contact](${url(routes.contact, 'en')}): ${en.contact.metaDescription}

## بالعربية

> ${ar.meta.description}

- [الرئيسية](${url(routes.home, 'ar')}): ${ar.home.metaDescription}
- [خدماتنا](${url(routes.services, 'ar')}): ${ar.services.metaDescription}
- [فحص مجاني لأعمالك](${url(routes.scanner, 'ar')}): ${ar.scanner.metaDescription}
- [من نحن](${url(routes.about, 'ar')}): ${ar.about.metaDescription}
- [تواصل معنا](${url(routes.contact, 'ar')}): ${ar.contact.metaDescription}

### الخدمات

${services('ar').replaceAll(/^### /gm, '#### ')}

### أسئلة شائعة

${faq('ar').replaceAll(/^### /gm, '#### ')}
`;

  return new Response(body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
