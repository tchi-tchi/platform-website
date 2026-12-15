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
| Domain, email, WhatsApp, socials, form endpoint, analytics IDs | `src/config/site.ts` |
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

## Analytics

Google Analytics 4 (visitors, sources, time on site, clicks, conversions) and Microsoft Clarity (heatmaps and session recordings). Both are off until you paste their IDs into `analytics` in `src/config/site.ts`. Code: `src/components/Analytics.astro`.

- Nothing loads until the visitor accepts the cookie banner. "Cookie settings" in the footer changes the choice.
- Trackers only run on the live domain. Anywhere else (localhost, dev and staging), events are written to the browser console (`[analytics] ...`) so you can check them.
- Names, emails, phone numbers, messages and scanned website addresses are never sent. Clarity recordings hide the contact form and the scanner's address field.

Setup:

1. **Google Analytics**: analytics.google.com → create a property → Web data stream for `www.unlimora.com` → copy the Measurement ID (`G-…`) into `ga4`.
   - Admin → Data collection: turn on **Google signals** for age, gender and interests. Google hides these until a site has enough visitors.
   - Admin → Events: mark `generate_lead` and `contact_click` as **key events**.
   - Admin → Custom definitions: add event-scoped dimensions for the parameters you want in reports: `area`, `method`, `label`, `network`, `business_type`, `team_size`, `has_website`, `result`, `scanner_level`, `quadrant`, `challenge`, `lead_service`, `lead_budget`, `lead_country`, and custom metrics for `score`, `online_score`, `operations_score`.
2. **Microsoft Clarity**: clarity.microsoft.com → new project → copy the Project ID into `clarity`. Optional: link it to Google Analytics in Clarity's settings.
3. **Google Search Console** (the Google searches that bring visitors): search.google.com/search-console → Domain property `unlimora.com` → verify with the DNS record in Cloudflare (or use the HTML tag option and paste its code into `googleSiteVerification`). Then submit `https://www.unlimora.com/sitemap-index.xml` and link Search Console to Google Analytics (GA Admin → Product links).
4. Optional: **Bing Webmaster Tools** (also used by ChatGPT search) can import the site from Search Console.

| Event | When | Parameters |
| --- | --- | --- |
| `contact_click` | WhatsApp, phone or email link clicked | `method`, `area` (header, footer, floating_button, cta_band, contact_form, scanner, page) |
| `cta_click` | Any button clicked (outside the scanner) | `label`, `area`, `link_url` |
| `social_click` | LinkedIn or Instagram link | `network`, `area` |
| `language_switch` | English/Arabic switch | `to_language` |
| `generate_lead` | Contact form sent (form, email app or WhatsApp) | `method`, `lead_service`, `lead_budget`, `lead_country` |
| `scanner_start` | Scanner: first step done | `business_type`, `team_size`, `has_website` |
| `scanner_scan` | Scanner: website check finished | `result`, `online_score` + the above |
| `scanner_complete` | Scanner: report shown | `score`, `scanner_level`, `quadrant`, `challenge`, `online_score`, `operations_score` + the above |
| `scanner_copy`, `scanner_restart` | Scanner: copy results / start again | business profile |

Page views, time on site, scrolling, outbound links and traffic sources (including AI assistants such as chatgpt.com) are collected by Google Analytics automatically. Each page view also carries a content group (`home`, `services`, `scanner`, `about`, `contact`).

## Deploy

Cloudflare Workers, configured in `wrangler.jsonc`. GitHub Actions builds and deploys on push to `develop`, `staging` and `main` (see `.github/workflows/ci-cd.yml`). The Worker (`worker/index.js`) handles only `/api/*`; every other request is served straight from the static files in `dist/`.

The site no longer works on a static-only host (Netlify, Vercel or plain file hosting), because the business scanner needs the Worker.

## Accessibility & SEO notes

- Coral `#F0573A` is never used for small text on white. Coral buttons use navy text (5.3:1), and small coral labels on light backgrounds use `coral-ink #C2381E` (5.4:1).
- Each page has a title and description, canonical URL, `hreflang` (en/ar/x-default), Open Graph/Twitter tags and JSON-LD (Organization). `sitemap-index.xml` and `robots.txt` are generated at build time.
- Skip link, visible focus rings, labelled form fields, `prefers-reduced-motion` respected.
