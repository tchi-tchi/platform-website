/**
 * Browser side of src/components/Analytics.astro: consent banner, loading Google Analytics 4
 * and Microsoft Clarity after consent, automatic click tracking, and the `unl:track` event.
 */
type Params = Record<string, string | number | boolean | undefined>;
type Fn = (...args: unknown[]) => void;
type Win = Window & { dataLayer?: unknown[]; gtag?: Fn; clarity?: Fn & { q?: unknown[] } };

const w = window as Win;
const cfgEl = document.getElementById('unl-analytics');
const banner = document.getElementById('unl-consent');

if (cfgEl && banner) {
  const cfg = JSON.parse(cfgEl.textContent || '{}') as { ga4: string; clarity: string; host: string };
  const KEY = 'unl-consent';
  const live = location.hostname === cfg.host;
  const lang = document.documentElement.lang;
  let loaded = false;

  const stored = () => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  };
  const store = (v: string) => {
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* private mode: the choice lasts for this page only */
    }
  };

  // "home", "services", "scanner"... used as the GA4 content group
  const section = () => location.pathname.replace(/^\/ar(?=\/|$)/, '').split('/').filter(Boolean)[0] || 'home';

  const addScript = (src: string) => {
    const s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  };

  function load() {
    if (loaded) return;
    loaded = true;
    if (!live) {
      console.info(`[analytics] Consent given. Trackers only load on ${cfg.host}; events are logged here instead.`);
      return;
    }
    if (cfg.ga4) {
      w.dataLayer = w.dataLayer || [];
      // gtag.js reads `arguments` objects from the dataLayer, not arrays
      w.gtag = function () {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
      };
      w.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      w.gtag('js', new Date());
      w.gtag('config', cfg.ga4, { content_group: section() });
      addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.ga4)}`);
    }
    if (cfg.clarity) {
      const q: unknown[] = [];
      w.clarity =
        w.clarity ||
        Object.assign(
          function () {
            // eslint-disable-next-line prefer-rest-params
            q.push(arguments);
          },
          { q },
        );
      addScript(`https://www.clarity.ms/tag/${encodeURIComponent(cfg.clarity)}`);
      w.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      w.clarity('set', 'site_language', lang);
    }
  }

  // Clarity tags make recordings filterable (e.g. "show me clinics that finished the scanner")
  const CLARITY_TAGS = ['business_type', 'team_size', 'scanner_level', 'lead_service'];

  function track(name: string, params: Params = {}) {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));
    if (!live) {
      console.debug('[analytics]', name, clean, loaded ? '' : '(not sent: no consent yet)');
      return;
    }
    if (!loaded) return;
    w.gtag?.('event', name, clean);
    if (w.clarity) {
      w.clarity('event', name);
      for (const k of CLARITY_TAGS) if (k in clean) w.clarity('set', k, String(clean[k]));
    }
  }

  window.addEventListener('unl:track', (e) => {
    const { name, params } = (e as CustomEvent<{ name: string; params?: Params }>).detail || {};
    if (name) track(name, params);
  });

  /* ---------- automatic click tracking ---------- */
  const areaOf = (el: Element) =>
    el.closest('[data-area]')?.getAttribute('data-area') ||
    (el.closest('header') ? 'header' : el.closest('footer') ? 'footer' : el.closest('#scn') ? 'scanner' : el.closest('form') ? 'contact_form' : 'page');

  document.addEventListener(
    'click',
    (e) => {
      const el = e.target instanceof Element ? e.target.closest('a, button') : null;
      if (!el || el.closest('#unl-consent')) return;
      const href = el.getAttribute('href') || '';
      const area = areaOf(el);
      if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href) || el.hasAttribute('data-whatsapp-send')) return track('contact_click', { method: 'whatsapp', area });
      if (href.startsWith('tel:')) return track('contact_click', { method: 'phone', area });
      if (href.startsWith('mailto:')) return track('contact_click', { method: 'email', area });
      if (el.hasAttribute('data-lang-switch')) return track('language_switch', { to_language: el.getAttribute('hreflang') || '' });
      const social = href.match(/(linkedin|instagram)\.com/);
      if (social) return track('social_click', { network: social[1], area });
      // Buttons and button-style links; the scanner reports its own steps
      if (el.classList.contains('btn') && !el.closest('#scn')) {
        const label = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        return track('cta_click', { label, area, link_url: href || undefined });
      }
    },
    { capture: true },
  );

  /* ---------- consent banner ---------- */
  const show = (focus = false) => {
    banner.hidden = false;
    if (focus) banner.focus();
  };
  const hide = () => {
    banner.hidden = true;
  };
  const clearCookies = () => {
    const root = location.hostname.split('.').slice(-2).join('.');
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_clck|_clsk)/.test(name)) continue;
      for (const domain of ['', `; domain=${location.hostname}`, `; domain=.${root}`]) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
      }
    }
  };

  banner.querySelector('[data-consent="accept"]')?.addEventListener('click', () => {
    store('granted');
    hide();
    load();
  });
  banner.querySelector('[data-consent="decline"]')?.addEventListener('click', () => {
    const wasLoaded = loaded;
    store('denied');
    hide();
    if (wasLoaded) {
      // Trackers can't be unloaded from a running page: remove their cookies and start fresh
      clearCookies();
      location.reload();
    }
  });
  document.querySelectorAll('[data-consent-open]').forEach((b) => b.addEventListener('click', () => show(true)));

  const choice = stored();
  if (choice === 'granted') load();
  else if (choice !== 'denied') show();
}

export {};
