# Unlimora website

Marketing site for Unlimora: bilingual (English + Arabic with full RTL), static, fast.

Built with [Astro](https://astro.build) + [Tailwind CSS v4](https://tailwindcss.com). The output is plain HTML/CSS with a few tiny scripts (mobile menu, contact form).

## Run it

Requires Node.js 22.23+.

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve the built site
npm run check     # type-check
```

The free business scan (`/scanner/`) calls `/api/scan`, which runs in a Cloudflare Worker (`worker/index.js`). `npm run dev` runs the same code for you (see `worker/dev-plugin.mjs`), so the scan works locally too. After changing `astro.config.mjs` or `worker/dev-plugin.mjs`, restart `npm run dev`. To try the built site exactly as Cloudflare runs it:

```bash
npm run build
npx wrangler dev  # http://localhost:8787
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
| Business scanner: questions, scoring, report | `src/components/scanner/scanner.js` (text in the `scanner` section of the JSON files) |
| Website scan API (`/api/scan`) | `worker/index.js` |

URLs: English at `/`, `/services/`, …; Arabic at `/ar/`, `/ar/services/`, …

Services are in the JSON files: edit `serviceList`.

## Before launch: placeholders to confirm

- [ ] **Domain**: `src/config/site.ts` → `url` **and** `astro.config.mjs` → `SITE_URL` (currently `www.unlimora.com`)
- [ ] **Email**, **phone display**, **WhatsApp number** (digits only, e.g. `9715XXXXXXXX`): `src/config/site.ts`
- [ ] **LinkedIn / Instagram** URLs: `src/config/site.ts`
- [ ] **Contact form endpoint**: `formEndpoint` in `src/config/site.ts`. Create a free form at Formspree (or Getform/Basin) and paste the URL. Until then, "Send message" opens the visitor's email app with the message pre-filled, and the WhatsApp option always works.
- [ ] **Details** I proposed: care service contents, "reply within two business days": both JSON files
- [ ] **Arabic brand name**: Arabic text uses «أنليمورا». Change it in `ar.json` if you prefer another spelling or Latin "Unlimora"
- [ ] **Work page**: removed until there are real projects to show. To bring it back, restore `src/pages/[...lang]/work.astro` and `src/components/work/CaseThumb.astro` from git history.
- [ ] **Share images** (`public/og/og-en.png`, `og-ar.png`) show "unlimora.com". Regenerate them if the domain differs.

## Deploy

Cloudflare Workers, configured in `wrangler.jsonc`. GitHub Actions builds and deploys on push to `develop`, `staging` and `main` (see `.github/workflows/ci-cd.yml`). The Worker (`worker/index.js`) handles only `/api/*`; every other request is served straight from the static files in `dist/`.

The site no longer works on a static-only host (Netlify, Vercel or plain file hosting), because the business scanner needs the Worker.

## Accessibility & SEO notes

- Coral `#F0573A` is never used for small text on white. Coral buttons use navy text (5.3:1), and small coral labels on light backgrounds use `coral-ink #C2381E` (5.4:1).
- Each page has a title and description, canonical URL, `hreflang` (en/ar/x-default), Open Graph/Twitter tags and JSON-LD (Organization). `sitemap-index.xml` and `robots.txt` are generated at build time.
- Skip link, visible focus rings, labelled form fields, `prefers-reduced-motion` respected.
