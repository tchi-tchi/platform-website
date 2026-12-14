/**
 * Cloudflare Worker for www.unlimora.com
 *
 * Only /api/* reaches this code (see run_worker_first in wrangler.jsonc); every other
 * request is served straight from the static site in ./dist.
 *
 * GET /api/scan?url=example.com
 *   Checks a public website for the Business Scanner (/scanner/): Google search (SEO),
 *   AI assistant visibility (GEO) and visitor experience. It reads the homepage,
 *   robots.txt, llms.txt and the sitemap, and returns pass/fail results only,
 *   never the page content.
 */

const UA = 'Mozilla/5.0 (compatible; UnlimoraScanner/1.0; +https://www.unlimora.com/scanner/)';
const TIMEOUT_MS = 8000;
const MAX_BYTES = 1_500_000;
const CACHE_SECONDS = 3600;
const AI_BOTS = ['gptbot', 'oai-searchbot', 'chatgpt-user', 'claudebot', 'claude-searchbot', 'perplexitybot', 'google-extended'];
const BUSINESS_TYPES = /organization|business|store|shop|restaurant|cafe|service|clinic|physician|dentist|medical|school|hotel|corporation|agency/i;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/scan') return handleScan(request, ctx);
    if (url.pathname.startsWith('/api/')) return json({ ok: false, error: 'not_found' }, 404);
    return env.ASSETS.fetch(request);
  },
};

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...extra },
  });
}

/** Accepts "example.com", "www.example.com/page" or a full URL; only public domain names. */
function normalizeTarget(raw) {
  if (!raw) return null;
  let value = raw.trim();
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  let u;
  try {
    u = new URL(value);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  if (!['http:', 'https:'].includes(u.protocol) || u.port || u.username || u.password) return null;
  if (!host.includes('.') || host.length > 253) return null;
  if (/^[\d.]+$/.test(host) || host.includes(':') || host.startsWith('[')) return null; // IP addresses
  if (/(^|\.)(localhost|local|internal|lan|home|test|invalid|example)$/.test(host)) return null;
  return host;
}

async function fetchText(target) {
  const started = Date.now();
  try {
    const res = await fetch(target, {
      headers: { 'User-Agent': UA, Accept: 'text/html,text/plain,application/xml;q=0.9,*/*;q=0.5' },
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const reader = res.body?.getReader();
    const chunks = [];
    let size = 0;
    if (reader) {
      while (size < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.byteLength;
      }
      reader.cancel().catch(() => {});
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const c of chunks) {
      bytes.set(c.subarray(0, Math.min(c.byteLength, size - offset)), offset);
      offset += c.byteLength;
      if (offset >= size) break;
    }
    return {
      ok: res.ok,
      status: res.status,
      url: res.url || target,
      type: res.headers.get('content-type') || '',
      text: new TextDecoder().decode(bytes),
      ms: Date.now() - started,
    };
  } catch {
    return { ok: false, status: 0, url: target, type: '', text: '', ms: Date.now() - started };
  }
}

const isHtml = (r) => /html/i.test(r.type) || /^\s*<(!doctype|html)/i.test(r.text);

/** Tags like <meta ...> or <link ...> as attribute maps. */
function tags(html, name) {
  const out = [];
  for (const m of html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'gi'))) {
    const attrs = {};
    for (const a of m[1].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
      attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
    }
    out.push(attrs);
  }
  return out;
}

/** All JSON-LD objects on the page, flattened (including @graph). */
function jsonLd(html) {
  const nodes = [];
  const walk = (v) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      nodes.push(v);
      if (v['@graph']) walk(v['@graph']);
    }
  };
  for (const m of html.matchAll(/<script[^>]+type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      walk(JSON.parse(m[1].trim()));
    } catch {
      /* invalid JSON-LD counts as missing */
    }
  }
  return nodes;
}

/** Is "/" disallowed for this bot in robots.txt? */
function robotsBlocks(robots, bot) {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === 'user-agent') {
      if (!lastWasAgent) groups.push((current = { agents: [], rules: [] }));
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (current && (key === 'disallow' || key === 'allow')) current.rules.push([key, value]);
    }
  }
  const group = groups.find((g) => g.agents.includes(bot)) || groups.find((g) => g.agents.includes('*'));
  if (!group) return false;
  const disallowAll = group.rules.some(([k, v]) => k === 'disallow' && v === '/');
  const allowAll = group.rules.some(([k, v]) => k === 'allow' && v === '/');
  return disallowAll && !allowAll;
}

async function scan(host) {
  let page = await fetchText(`https://${host}/`);
  if (!page.ok && page.status === 0) page = await fetchText(`http://${host}/`);
  if (!page.ok || !isHtml(page)) return null;

  const origin = new URL(page.url).origin;
  const [robotsRes, llmsRes, sitemapRes] = await Promise.all([
    fetchText(`${origin}/robots.txt`),
    fetchText(`${origin}/llms.txt`),
    fetchText(`${origin}/sitemap.xml`),
  ]);
  const robots = robotsRes.ok && !isHtml(robotsRes) ? robotsRes.text : '';
  let sitemapOk = sitemapRes.ok && /<(urlset|sitemapindex)\b/i.test(sitemapRes.text);
  if (!sitemapOk) {
    const listed = robots.match(/^\s*sitemap\s*:\s*(\S+)/im);
    if (listed) {
      const s = await fetchText(listed[1]);
      sitemapOk = s.ok && /<(urlset|sitemapindex)\b/i.test(s.text);
    }
  }

  const html = page.text;
  const metas = tags(html, 'meta');
  const links = tags(html, 'link');
  const anchors = tags(html, 'a').map((a) => a.href || '');
  const imgs = tags(html, 'img');
  const ld = jsonLd(html);
  const ldTypes = ld.flatMap((n) => [].concat(n['@type'] || [])).map(String);
  const meta = (name) => metas.find((m) => (m.name || '').toLowerCase() === name)?.content?.trim() || '';
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  const contactLink = anchors.some((h) => /^(tel:|https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\/?)/i.test(h));
  const hreflangs = links.filter((l) => (l.rel || '').toLowerCase() === 'alternate' && l.hreflang).map((l) => l.hreflang.toLowerCase());
  const questionHeadings = (html.match(/<h[2-4][^>]*>[^<]{5,}[?؟]\s*<\/h[2-4]>/gi) || []).length;

  const checks = {
    // Google search (SEO)
    https: new URL(page.url).protocol === 'https:',
    title: /<title[^>]*>\s*[^<\s][^<]{2,}<\/title>/i.test(html),
    meta: meta('description').length >= 30,
    sitemap: sitemapOk,
    h1: /<h1[\s>]/i.test(html),
    robots: robots.trim().length > 0,
    canonical: links.some((l) => (l.rel || '').toLowerCase() === 'canonical' && l.href),
    alt: imgs.length === 0 || imgs.filter((i) => 'alt' in i).length / imgs.length >= 0.8,
    // AI assistants (GEO)
    ai: !AI_BOTS.some((bot) => robotsBlocks(robots, bot)),
    schema: ldTypes.some((t) => BUSINESS_TYPES.test(t)),
    facts:
      ld.some((n) => n.telephone || n.address || n.email) ||
      anchors.some((h) => /^mailto:/i.test(h)) ||
      contactLink ||
      /(\+|00)\d{1,3}[\s-]?\d[\d\s-]{6,}\d/.test(text),
    llms: llmsRes.ok && !isHtml(llmsRes) && llmsRes.text.trim().length > 50,
    faq: ldTypes.some((t) => /faqpage/i.test(t)) || (html.match(/<details\b/gi) || []).length >= 3 || questionHeadings >= 3,
    social:
      anchors.some((h) => /(linkedin\.com|instagram\.com|facebook\.com|x\.com\/|twitter\.com|tiktok\.com|youtube\.com|snapchat\.com)/i.test(h)) ||
      ld.some((n) => n.sameAs),
    // Visitor experience
    mobile: /width\s*=\s*device-width/i.test(meta('viewport')),
    speed: page.ms < 1500,
    lang:
      (hreflangs.some((l) => l.startsWith('ar')) && hreflangs.some((l) => !l.startsWith('ar') && l !== 'x-default')) ||
      anchors.some((h) => /(^|[\/.])(ar|en)(\/|$|[?#])/i.test(h) || /[?&]lang=(ar|en)\b/i.test(h)),
    cta: contactLink,
  };

  return { ok: true, host, url: page.url, ms: page.ms, checks, scannedAt: new Date().toISOString() };
}

async function handleScan(request, ctx) {
  if (request.method !== 'GET') return json({ ok: false, error: 'method' }, 405, { Allow: 'GET' });
  const host = normalizeTarget(new URL(request.url).searchParams.get('url'));
  if (!host) return json({ ok: false, error: 'invalid' }, 400);

  // The same site is scanned at most once an hour (Cloudflare only: `npm run dev` has no cache)
  const cache = globalThis.caches?.default;
  const key = new Request(`https://scan-cache.unlimora.com/${host}`);
  const hit = cache ? await cache.match(key) : undefined;
  if (hit) return json(await hit.json());

  const result = await scan(host);
  if (!result) return json({ ok: false, error: 'unreachable', host }, 502);
  if (cache) {
    ctx.waitUntil(
      cache.put(key, new Response(JSON.stringify(result), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${CACHE_SECONDS}` } })),
    );
  }
  return json(result);
}
