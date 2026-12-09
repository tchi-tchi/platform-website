# Unlimora website

Marketing site for Unlimora: bilingual (English + Arabic with full RTL), static, fast.

Built with [Astro](https://astro.build) + [Tailwind CSS v4](https://tailwindcss.com). The output is plain HTML/CSS with a few tiny scripts (mobile menu, work filter, contact form).

## Run it

Requires Node.js 22.23+.

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve the built site
npm run check     # type-check
```

## Where things live

| What | Where |
| --- | --- |
| **All text (English)** | `src/i18n/en.json` |
| **All text (Arabic)** | `src/i18n/ar.json` (same keys as en.json) |
| Domain, email, WhatsApp, socials, form endpoint | `src/config/site.ts` |
| Domain for sitemap/canonical URLs | `astro.config.mjs` (`SITE_URL`) |
| Colours, fonts, buttons, brand motif | `src/styles/global.css` |
| Pages (each built once per language) | `src/pages/[...lang]/*.astro` |
| Shared sections | `src/components/` |
| Logos, favicon, social share images | `public/` |

URLs: English at `/`, `/services/`, …; Arabic at `/ar/`, `/ar/services/`, …

Prices, packages, services, FAQ and sample projects are all in the JSON files: edit `plans`, `carePlans`, `serviceList`, `pricing.faq` and `work.cases`.

## Before launch: placeholders to confirm

- [ ] **Domain**: `src/config/site.ts` → `url` **and** `astro.config.mjs` → `SITE_URL` (currently `www.unlimora.com`)
- [ ] **Email**, **phone display**, **WhatsApp number** (digits only, e.g. `9715XXXXXXXX`): `src/config/site.ts`
- [ ] **LinkedIn / Instagram** URLs: `src/config/site.ts`
- [ ] **Contact form endpoint**: `formEndpoint` in `src/config/site.ts`. Create a free form at Formspree (or Getform/Basin) and paste the URL. Until then, "Send message" opens the visitor's email app with the message pre-filled, and the WhatsApp option always works.
- [ ] **Prices** ($990 / $2,400 / $3,500–5,500 / $49–199): `plans` and `carePlans` in both JSON files
- [ ] **Package details** I proposed: page counts, "typical delivery" times, 50 products included, care-plan contents, "reply within two business days", "milestone payments": both JSON files
- [ ] **Arabic brand name**: Arabic text uses «أنليمورا». Change it in `ar.json` if you prefer another spelling or Latin "Unlimora"
- [ ] **Sample projects** on the Work page are clearly labelled "Sample project". Replace them with real case studies when available.
- [ ] **Share images** (`public/og/og-en.png`, `og-ar.png`) show "unlimora.com". Regenerate them if the domain differs.

## Deploy

- **Netlify**: connect the repo; `netlify.toml` already sets `npm run build` → `dist`.
- **Vercel**: import the repo; Astro is auto-detected (output `dist`).
- Any static host: upload the contents of `dist/`.

## Accessibility & SEO notes

- Coral `#F0573A` is never used for small text on white. Coral buttons use navy text (5.3:1), and small coral labels on light backgrounds use `coral-ink #C2381E` (5.4:1).
- Each page has a title and description, canonical URL, `hreflang` (en/ar/x-default), Open Graph/Twitter tags and JSON-LD (Organization; FAQ on Pricing). `sitemap-index.xml` and `robots.txt` are generated at build time.
- Skip link, visible focus rings, labelled form fields, `prefers-reduced-motion` respected.
