/**
 * Business Scanner (/scanner/): website check + business questions -> score, matrix and next steps.
 * The website check calls /api/scan (worker/index.js). Answers never leave the browser unless
 * the visitor sends them on WhatsApp. If the visitor accepted analytics, anonymous step events
 * (business type, team size, scores, never the website address) go to Analytics.astro.
 */

// [id, group, weight]. Weight: 3 = critical, 2 = important, 1 = nice to have
const CHECKS = [
  ['https', 'seo', 3], ['title', 'seo', 3], ['meta', 'seo', 2], ['sitemap', 'seo', 2], ['h1', 'seo', 1], ['robots', 'seo', 1], ['canonical', 'seo', 1], ['alt', 'seo', 1],
  ['ai', 'geo', 3], ['schema', 'geo', 2], ['facts', 'geo', 2], ['llms', 'geo', 1], ['faq', 'geo', 1], ['social', 'geo', 1],
  ['mobile', 'exp', 3], ['speed', 'exp', 2], ['lang', 'exp', 2], ['cta', 'exp', 2],
];
const GROUPS = ['seo', 'geo', 'exp'];
const TYPES = ['retail', 'food', 'health', 'services', 'education', 'other'];
const SIZES = ['s1', 's2', 's3', 's4'];
const CHALLENGES = ['customers', 'orders', 'manual', 'numbers', 'website'];
const WEB = 0.4;
const BIZ = 0.6;
// Answer index that earns full marks, per question, by team size (1-5, 6-20, 21-50, 50+).
// Smaller teams aren't marked down for tools they don't need yet.
const EXPECT = {
  s1: [2, 1, 1, 3, 2, 1],
  s2: [3, 2, 2, 3, 2, 2],
  s3: [3, 3, 3, 3, 3, 3],
  s4: [3, 3, 3, 2, 3, 3],
};

const root = document.getElementById('scn');
const dataEl = document.getElementById('scn-data');

if (root && dataEl) {
  const { t: r, wa: WA, phone: PHONE } = JSON.parse(dataEl.textContent || '{}');
  const N = CHECKS.length;
  const fresh = () => ({ step: 0, type: null, size: null, url: '', noSite: false, ans: [null, null, null, null, null, null, null], q: 0, scan: null });
  let S = fresh();
  let timer = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  const iso = (s) => '⁦' + s + '⁩'; // keeps ranges like 6–20 in order inside Arabic text
  const hostOf = (u) => u.trim().replace(/^https?:\/\//i, '').replace(/[/?#].*$/, '').toLowerCase();
  const okIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const noIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
  const scanned = () => S.scan && S.scan.status === 'done';

  /* ---------- analytics (see src/components/Analytics.astro) ---------- */
  const SIZE_NAMES = { s1: '1-5', s2: '6-20', s3: '21-50', s4: '50+' };
  const LEVEL_NAMES = ['starting_out', 'developing', 'advanced', 'digitally_ready'];
  const track = (name, params = {}) => window.dispatchEvent(new CustomEvent('unl:track', { detail: { name, params } }));
  const profile = () => ({ business_type: S.type, team_size: SIZE_NAMES[S.size], has_website: !S.noSite });

  /* ---------- scoring ---------- */
  function scores() {
    const d = {};
    for (const g of GROUPS) {
      if (S.noSite || !scanned()) { d[g] = 0; continue; }
      const cs = CHECKS.filter((c) => c[1] === g);
      const total = cs.reduce((n, c) => n + c[2], 0);
      d[g] = Math.round((100 * cs.filter((c) => S.scan.res[c[0]]).reduce((n, c) => n + c[2], 0)) / total);
    }
    const exp = EXPECT[S.size] || EXPECT.s3;
    const a = (i) => (S.ans[i] == null ? 0 : Math.min(100, Math.round((100 * S.ans[i]) / exp[i])));
    d.sales = Math.round((a(0) + a(1)) / 2);
    d.cust = a(2);
    d.ops = Math.round((a(3) + a(4)) / 2);
    d.data = a(5);
    const vis = Math.round((d.seo + d.geo + d.exp) / 3);
    const run = Math.round((d.sales + d.cust + d.ops + d.data) / 4);
    return { d, a, vis, run, all: Math.round(WEB * vis + BIZ * run) };
  }
  const levelOf = (n) => (n < 40 ? 0 : n < 60 ? 1 : n < 80 ? 2 : 3);

  function recs(sc) {
    const map = { customers: ['site', 'seo', 'geo', 'cust'], orders: ['orders', 'central'], manual: ['ops', 'central'], numbers: ['data'], website: ['site', 'seo', 'geo', 'exp'] };
    const hits = map[CHALLENGES[S.ans[6]]] || [];
    const out = [];
    const add = (id, score, list) => out.push({ id, score, list, hit: hits.includes(id), p: 100 - score + (hits.includes(id) ? 30 : 0) });
    if (S.noSite) add('site', 0);
    else
      for (const g of GROUPS)
        if (sc.d[g] < 75)
          add(g, sc.d[g], CHECKS.filter((c) => c[1] === g && !S.scan.res[c[0]]).sort((x, y) => y[2] - x[2]).slice(0, 3).map((c) => r.checks[c[0]][0]));
    if (sc.a(0) < 67) add('orders', sc.a(0));
    if (sc.a(1) < 67) add('central', sc.a(1));
    if (sc.d.cust < 67) add('cust', sc.d.cust);
    if (sc.d.ops < 67) add('ops', sc.d.ops);
    if (sc.d.data < 67) add('data', sc.d.data);
    out.sort((x, y) => y.p - x.p);
    const top = out.slice(0, 3);
    if (!top.length) top.push({ id: 'care', score: sc.all, hit: false });
    return top;
  }

  function summary(sc, rs) {
    return [
      r.sumIntro,
      `${r.sumBiz}: ${r.types[S.type]} (${fill(r.people, { n: iso(r.sizes[S.size]) })})`,
      `${r.sumSite}: ${S.noSite ? r.noSite : S.scan.host}`,
      `${r.sumScore}: ${sc.all}/100 (${r.levels[levelOf(sc.all)]})`,
      ...Object.keys(r.dims).map((k) => `- ${r.dims[k]}: ${sc.d[k]}`),
      `${r.sumSteps}:`,
      ...rs.map((x, i) => `${i + 1}. ${r.recs[x.id][0]}`),
    ].join('\n');
  }

  /* ---------- views ---------- */
  function vBusiness() {
    const chips = (list, key, labels) =>
      list.map((k) => `<button type="button" class="chip" data-act="${key}" data-v="${k}" aria-pressed="${S[key] === k}"><bdi>${esc(labels[k])}</bdi></button>`).join('');
    return `<h2>${esc(r.steps[0])}</h2>
    <div class="q"><span class="qh" id="scn-tq">${esc(r.typeQ)}</span><div class="chips" role="group" aria-labelledby="scn-tq">${chips(TYPES, 'type', r.types)}</div></div>
    <div class="q"><span class="qh" id="scn-sq">${esc(r.sizeQ)}</span><div class="chips" role="group" aria-labelledby="scn-sq">${chips(SIZES, 'size', r.sizes)}</div></div>
    <div class="q"><label class="qh" for="scn-url">${esc(r.urlQ)}</label>
      <input type="text" id="scn-url" data-clarity-mask="true" inputmode="url" autocomplete="url" spellcheck="false" placeholder="www.yourbusiness.com" value="${esc(S.url)}" ${S.noSite ? 'disabled' : ''}>
      <label class="tick"><input type="checkbox" id="scn-nosite" ${S.noSite ? 'checked' : ''}> ${esc(r.noSite)}</label>
      <p class="err" id="scn-err" hidden></p></div>
    <div class="nav"><span></span><button type="button" class="btn btn-primary" data-act="go1">${esc(S.noSite ? r.next : r.scan)}</button></div>`;
  }

  function rowState(i) {
    const sc = S.scan;
    if (sc.status === 'loading') return i === sc.tick % N ? 's-run' : 's-wait';
    if (i < sc.shown) return sc.res[CHECKS[i][0]] ? 's-ok' : 's-no';
    return i === sc.shown ? 's-run' : 's-wait';
  }

  function vScan() {
    const nav = (ready) =>
      `<div class="nav"><button type="button" class="btn btn-outline" data-act="to0">${esc(r.back)}</button><button type="button" class="btn btn-primary" data-act="go2" ${ready ? '' : 'disabled'}>${esc(r.next)}</button></div>`;
    if (S.noSite) return `<h2>${esc(r.noSiteTitle)}</h2><p class="lede">${esc(r.noSiteText)}</p>` + nav(true);
    const sc0 = S.scan;
    if (sc0.status === 'error') {
      return `<h2>${esc(fill(r.failTitle, { host: sc0.host }))}</h2><p class="lede">${esc(sc0.error === 'invalid' ? r.invalid : r.failText)}</p>
      <div class="nav"><button type="button" class="btn btn-outline" data-act="to0">${esc(r.change)}</button>${sc0.error === 'invalid' ? '' : `<button type="button" class="btn btn-primary" data-act="retry">${esc(r.retry)}</button>`}</div>`;
    }
    const done = sc0.status === 'done' && sc0.shown >= N;
    const sc = scores();
    return `<h2>${esc(fill(done ? r.scanDone : r.scanTitle, { host: sc0.host }))}</h2>
      ${done ? '' : `<p class="wait">${esc(r.scanWait)}</p>`}` +
      GROUPS.map(
        (g) =>
          `<div class="grp"><div class="gh"><b>${esc(r.groups[g])}</b><span>${done ? sc.d[g] + '/100' : ''}</span></div><ul class="rows">` +
          CHECKS.map((c, i) =>
            c[1] !== g
              ? ''
              : `<li class="row ${rowState(i)}" id="scn-c${i}"><span class="ic">${sc0.res ? (sc0.res[c[0]] ? okIcon : noIcon) : ''}</span><span><b>${esc(r.checks[c[0]][0])}${c[2] === 3 ? ` <em class="crit">${esc(r.crit)}</em>` : ''}</b><small>${esc(r.checks[c[0]][1])}</small></span></li>`,
          ).join('') +
          `</ul></div>`,
      ).join('') +
      nav(done);
  }

  function vQuestions() {
    const total = r.qs.length + 1;
    const q = S.q < r.qs.length ? r.qs[S.q] : { q: r.challengeQ, o: CHALLENGES.map((k) => r.challenges[k]) };
    const answered = S.ans.filter((x) => x != null).length;
    const last = S.q === total - 1;
    return `<div class="prog" aria-hidden="true"><i style="width:${Math.round((100 * answered) / total)}%"></i></div>
    <p class="qc">${esc(fill(r.qCount, { n: S.q + 1, t: total }))}</p>
    <h2 id="scn-qh">${esc(q.q)}</h2>
    <div class="opts" role="group" aria-labelledby="scn-qh">${q.o.map((o, i) => `<button type="button" class="opt" data-act="ans" data-v="${i}" aria-pressed="${S.ans[S.q] === i}"><span class="dot"></span>${esc(o)}</button>`).join('')}</div>
    <div class="nav"><button type="button" class="btn btn-outline" data-act="qback">${esc(r.back)}</button><button type="button" class="btn btn-primary" data-act="qnext" ${S.ans[S.q] == null ? 'disabled' : ''}>${esc(last ? r.seeReport : r.next)}</button></div>`;
  }

  function vReport() {
    const sc = scores();
    const lv = levelOf(sc.all);
    const rs = recs(sc);
    const dimRow = (k) =>
      `<div class="dr"><span class="nm">${esc(r.dims[k])}</span><span class="v">${sc.d[k]}</span><span class="b"><i class="${sc.d[k] < 50 ? 'lo' : ''}" style="width:${Math.max(sc.d[k], 2)}%"></i></span></div>`;
    const recCard = (x, i) => {
      const [title, text, svc] = r.recs[x.id];
      const extra = x.list && x.list.length ? ' ' + fill(r.missing, { list: x.list.join(r.join) }) : '';
      return `<li class="rec"><div class="tags">${i === 0 ? `<span class="hot">${esc(r.startHere)}</span>` : ''}${x.id !== 'care' ? `<span>${esc(fill(r.why, { s: x.score }))}</span>` : ''}${x.hit ? `<span>${esc(r.hit)}</span>` : ''}</div>
        <h4>${esc(title)}</h4><p>${esc(text + extra)}</p><p class="svc"><small>${esc(r.helps)}</small>${esc(svc)}</p></li>`;
    };
    const text = summary(sc, rs);
    const quad = (k) => `<div>${esc(r.quads[k])}</div>`;
    const ranges = ['0–39', '40–59', '60–79', '80–100'];
    return `<h2 class="sr-only">${esc(r.steps[3])}</h2>
    <div class="top">
      <div>
        <p class="lab">${esc(r.scoreLabel)}</p>
        <p class="big"><b>${sc.all}</b><span>/100</span></p>
        <span class="lvl">${esc(r.levels[lv])}</span>
        <p class="lede">${esc(r.levelText[lv])}</p>
        <p class="who">${esc(r.types[S.type])} · ${esc(fill(r.people, { n: iso(r.sizes[S.size]) }))} · <bdi>${esc(S.noSite ? r.noSite : S.scan.host)}</bdi></p>
      </div>
      <div class="mxw">
        <h3>${esc(r.matrixTitle)}</h3>
        <p class="ax">${esc(r.arrowY + ' ' + r.yAxis)}</p>
        <div class="mx">${quad('he')}${quad('ready')}${quad('hm')}${quad('vm')}
          <span class="you" style="inset-inline-start:${Math.min(Math.max(sc.vis, 4), 96)}%;bottom:${Math.min(Math.max(sc.run, 4), 96)}%"><span>${esc(r.you)}</span></span></div>
        <p class="ax end">${esc(r.xAxis + ' ' + r.arrowX)}</p>
      </div>
    </div>
    <div class="dims">
      <div class="dg"><h3><span>${esc(r.xAxis)}</span><span>${sc.vis}</span></h3>${GROUPS.map(dimRow).join('')}</div>
      <div class="dg"><h3><span>${esc(r.yAxis)}</span><span>${sc.run}</span></h3>${['sales', 'cust', 'ops', 'data'].map(dimRow).join('')}</div>
    </div>
    <details class="how"><summary>${esc(r.howTitle)}</summary>
      <ul>
        <li>${esc(r.howWeb)}</li>
        <li>${esc(r.howBiz)}</li>
        <li>${esc(r.howLevels + ' ' + r.levels.map((l, i) => `${ranges[i]} ${l}`).join(r.join) + '.')}</li>
      </ul>
      <p class="eq">${esc(fill(r.howYou, { v: sc.vis, b: sc.run, all: sc.all }))}</p>
    </details>
    <h2>${esc(r.recTitle)}</h2>
    <ol class="recs">${rs.map(recCard).join('')}</ol>
    <div class="cta">
      <h3>${esc(r.ctaTitle)}</h3>
      <p>${esc(r.ctaText)}</p>
      <div class="acts">
        <a class="btn btn-whatsapp" href="https://wa.me/${WA}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">${esc(r.wa)}</a>
        <button type="button" class="btn btn-outline-light" data-act="copy">${esc(r.copy)}</button>
      </div>
      <p class="ph">${esc(r.phone)} <bdi dir="ltr">${esc(PHONE)}</bdi></p>
      <p class="ph" id="scn-cfail" hidden>${esc(r.copyFail)}</p>
      <textarea id="scn-sum" readonly hidden>${esc(text)}</textarea>
    </div>
    <button type="button" class="btn btn-outline again" data-act="restart">${esc(r.restart)}</button>`;
  }

  /* ---------- render ---------- */
  function render(focus) {
    const steps = `<ol class="steps">${r.steps
      .map(
        (s, i) =>
          `<li class="${i === S.step ? 'on' : i < S.step ? 'done' : ''}" ${i === S.step ? 'aria-current="step"' : ''}><span class="n">${i < S.step ? okIcon : i + 1}</span><span class="lb">${esc(s)}</span></li>`,
      )
      .join('')}</ol>`;
    root.innerHTML = steps + [vBusiness, vScan, vQuestions, vReport][S.step]();
    if (focus) {
      const h = root.querySelector('h2');
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      root.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  const paintRows = () => {
    for (let i = 0; i < N; i++) {
      const el = document.getElementById('scn-c' + i);
      if (el) el.className = 'row ' + rowState(i);
    }
  };

  function animate() {
    clearInterval(timer);
    timer = setInterval(() => {
      const sc = S.scan;
      if (S.step !== 1 || !sc || sc.status === 'error') { clearInterval(timer); return; }
      if (sc.status === 'loading') { sc.tick++; paintRows(); return; }
      sc.shown++;
      if (sc.shown >= N) { clearInterval(timer); render(); return; }
      paintRows();
    }, 140);
  }

  async function runScan() {
    const host = hostOf(S.url);
    if (S.scan && S.scan.host === host && S.scan.status === 'done') { S.step = 1; render(true); return; }
    const scan = { host, status: 'loading', res: null, shown: 0, tick: 0, error: null };
    S.scan = scan;
    S.step = 1;
    render(true);
    animate();
    let data;
    try {
      const ctl = new AbortController();
      const stop = setTimeout(() => ctl.abort(), 30000);
      const res = await fetch('/api/scan?url=' + encodeURIComponent(S.url.trim()), { signal: ctl.signal, headers: { Accept: 'application/json' } });
      clearTimeout(stop);
      data = await res.json();
    } catch {
      data = { ok: false, error: 'unreachable' };
    }
    if (S.scan !== scan) return; // the visitor went back and changed something
    if (!data || !data.ok || !data.checks) {
      scan.status = 'error';
      scan.error = data && data.error === 'invalid' ? 'invalid' : 'unreachable';
      track('scanner_scan', { ...profile(), result: scan.error });
      clearInterval(timer);
      if (S.step === 1) render();
      return;
    }
    scan.res = data.checks;
    scan.status = 'done';
    track('scanner_scan', { ...profile(), result: 'ok', online_score: scores().vis });
    scan.shown = reduced ? N : 0;
    if (S.step !== 1) return;
    render();
    if (!reduced) animate();
  }

  root.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('[data-act]') : null;
    if (!b) return;
    const act = b.getAttribute('data-act');
    const v = b.getAttribute('data-v');
    if (act === 'type' || act === 'size') { S[act] = v; render(); return; }
    if (act === 'go1') {
      const err = document.getElementById('scn-err');
      const show = (msg) => { err.textContent = msg; err.hidden = false; };
      if (!S.type || !S.size) return show(r.chooseErr);
      if (!S.noSite && !hostOf(S.url).includes('.')) { show(r.urlErr); document.getElementById('scn-url')?.focus(); return; }
      track('scanner_start', profile());
      if (S.noSite) { S.step = 1; render(true); } else runScan();
      return;
    }
    if (act === 'retry') { S.scan = null; runScan(); return; }
    if (act === 'to0') { clearInterval(timer); if (S.scan && S.scan.status !== 'done') S.scan = null; S.step = 0; render(true); return; }
    if (act === 'go2') { S.step = 2; render(true); return; }
    if (act === 'ans') {
      S.ans[S.q] = Number(v);
      render();
      if (S.q < r.qs.length) setTimeout(() => { if (S.step === 2 && S.ans[S.q] != null) { S.q++; render(true); } }, 260);
      return;
    }
    if (act === 'qnext') {
      if (S.q < r.qs.length) S.q++;
      else {
        S.step = 3;
        const sc = scores();
        const quadrant = sc.run >= 50 ? (sc.vis >= 50 ? 'digitally_ready' : 'efficient_hard_to_find') : sc.vis >= 50 ? 'visible_but_manual' : 'hidden_and_manual';
        track('scanner_complete', { ...profile(), score: sc.all, scanner_level: LEVEL_NAMES[levelOf(sc.all)], quadrant, challenge: CHALLENGES[S.ans[6]], online_score: sc.vis, operations_score: sc.run });
      }
      render(true);
      return;
    }
    if (act === 'qback') { if (S.q > 0) S.q--; else S.step = 1; render(true); return; }
    if (act === 'copy') {
      track('scanner_copy', profile());
      const txt = document.getElementById('scn-sum');
      const fail = () => { document.getElementById('scn-cfail').hidden = false; txt.hidden = false; txt.select(); };
      try { navigator.clipboard.writeText(txt.value).then(() => { b.textContent = r.copied; }, fail); } catch { fail(); }
      return;
    }
    if (act === 'restart') { track('scanner_restart', profile()); clearInterval(timer); S = fresh(); render(true); }
  });

  root.addEventListener('input', (e) => {
    if (e.target.id === 'scn-url') { S.url = e.target.value; document.getElementById('scn-err').hidden = true; }
  });
  root.addEventListener('change', (e) => {
    if (e.target.id === 'scn-nosite') { S.noSite = e.target.checked; render(); }
  });

  render();
}
