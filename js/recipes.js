/* Community recipes and the page of a single drink. The site's front page,
 * /r/ and the generator of the /d/ pages (tools/build-drinks.mjs) share it. */
{
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const secs = (s) => s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s} s`;

  // The same public address and publishable key the app ships with. The
  // server's row rules decide what may be read; hidden recipes never arrive.
  // Names are left out on purpose: the page shows recipes, not people.
  const API = 'https://rrmcylmjkddpmrxdxmgj.supabase.co/rest/v1/', KEY = 'sb_publishable_zV7RODedW2tlHHO0ZaSUNA_YijlzjFS';
  const get = async (path) => {
    const r = await fetch(API + path, { headers: { apikey: KEY }, signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  };
  const FILLER = new Set(['', 'custom', 'custom recipe', 'community recipe', '-', '–', '—', 'n/a', 'unknown', 'a community recipe built in cofylab.', 'tune one variable at a time.']);
  const text = (v, max) => { const t = typeof v === 'string' ? v.trim().slice(0, max) : ''; return FILLER.has(t.toLowerCase()) ? '' : t; };
  const list = (v) => Array.isArray(v) ? v : [];
  const recipe = (row) => {
    const r = row?.coffee; if (!r || !/^community-\d{1,20}$/.test(row.coffee_id)) return null;
    const notes = r.layerNotes ?? {};
    const layers = list(r.layers).slice(0, 10).map((l) => {
      const k = Object.hasOwn(COFY.colors, l?.kind) ? l.kind : 'custom', tint = Number.isInteger(l?.color) ? `#${(l.color & 0xffffff).toString(16).padStart(6, '0')}` : null;
      const ml = Number.isFinite(l?.amount) ? `${Math.round(clamp(l.amount, 0, 5000))} ml` : text(notes[k], 48);
      return { k, f: clamp(Number(l?.fraction) || 0), c: tint ?? COFY.colors[k], n: text(l?.name, 18) || (k === 'custom' ? 'other' : k), note: ml };
    }).filter((l) => l.f > 0);
    const name = text(r.name, 60); if (!name || !layers.length) return null;
    const cats = list(r.categories), grams = clamp(Number(r.iceGrams) || 0, 0, 2000), brewer = text(r.origin, 40);
    const glass = r.glass === 'hario' ? 'hario02' : Object.hasOwn(COFY.glasses, r.glass ?? '') ? r.glass : cats.includes('brew') ? 'hario02' : 'classicTall';
    const vol = Math.round(clamp(Number(r.volumeMl) || 0, 0, 9999));
    return {
      id: row.coffee_id, at: Date.parse(row.created_at) || 0, likes: 0, name, layers, glass, cold: grams > 0 || r.servedCold === true, ml: vol, ice: grams ? Math.max(1, Math.round(grams / 20)) : 0,
      sub: text(r.byline, 40), story: [text(r.story, 1500), text(r.recipeText, 4000)].filter(Boolean).join('\n\n'), mistake: text(r.mistake, 400),
      meta: [grams ? 'Iced' : '', brewer, vol ? `${vol} ml` : ''].filter(Boolean).join(', '), bean: text(row.bean_name ?? r.beanName, 80),
      params: list(r.params).slice(0, 14).map((p) => [text(p?.label, 24), text(p?.value, 60)]).filter(([k, v]) => k && v),
      steps: list(r.steps).slice(0, 30).map((s) => ({ t: text(s?.title, 120), d: text(s?.detail, 600), s: Math.round(clamp(Number(s?.seconds) || 0, 0, 86400)) })).filter((s) => s.t),
    };
  };

  // The colour behind the glass, by the app's own rule (drinkTone): the most
  // colourful layer, weighed by how much of the glass it fills.
  const hsl = (c) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
    return [d ? 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0];
  };
  const tone = (layers) => {
    let best = '#8a5a2b', most = -1;
    for (const l of layers) { const s = hsl(l.c)[1] * l.f * (l.k === 'custom' ? 2.2 : 1); if (s > most) { most = s; best = l.c; } }
    const [h, s] = hsl(best);
    return `${h.toFixed(1)} ${(clamp(s, .34, .56) * 100).toFixed(1)}%`;
  };

  /* d: { name, line, cold, ml, inside: [[name, colour]], numbers: [[k, v]],
   * story, bold, steps: [{ t, d, s }], mistake, glass, layers, ice }. Every
   * word is escaped here; people write some of them. */
  const page = (d, app, foot = '') => {
    const words = (t) => { const e = esc(t); return d.bold ? e.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') : e; };
    const inside = [...d.inside, ...(d.ice > 0 ? [['ice', '#cfe3ea']] : [])];
    return `<article class="one" style="--hs:${tone(d.layers)}">
  <div class="cover"><div class="pour-in">${vessel(d)}</div></div>
  <div class="card">
    <h1>${esc(d.name)}</h1>
    ${d.line ? `<p class="line">${esc(d.line)}</p>` : ''}
    <p class="facts">${[d.cold ? 'Cold' : 'Hot', d.ml ? `${d.ml} ml` : ''].filter(Boolean).join(' · ')}</p>
    <ul class="chips-in" aria-label="What is inside">${inside.map(([n, c]) => `<li style="--k:${c}">${esc(n)}</li>`).join('')}</ul>
    <div class="acts"><a class="btn gold ios" href="${app}">Get it on the App Store</a><a class="btn glass play" href="https://play.google.com/store/apps/details?id=com.cofylab.app">Get it on Google Play</a></div>
  </div>
</article>
<div class="rest">
  ${d.numbers.length ? `<section><h2>Numbers</h2><div class="nums">${d.numbers.map(([k, v]) => `<div><span>${esc(k.toLowerCase())}</span><b>${esc(v)}</b></div>`).join('')}</div></section>` : ''}
  ${d.story ? `<section><h2>Story</h2><p class="tale">${words(d.story)}</p></section>` : ''}
  ${d.steps.length ? `<section><h2>Steps</h2><ol class="steps">${d.steps.map((s) => `<li><b>${esc(s.t)}</b>${s.d ? `<p>${esc(s.d)}</p>` : ''}${s.s ? `<time>${secs(s.s)}</time>` : ''}</li>`).join('')}</ol></section>` : ''}
  ${d.mistake ? `<p class="note">${esc(d.mistake)}</p>` : ''}
  ${foot}
</div>`;
  };

  const { cofy, lab } = COFY.glyphs, draw = (g) => g.map((x) => `<path d="${x}"/>`).join('');
  const logo = `<svg viewBox="24.5 20.6 412.8 97.2" aria-hidden="true"><defs><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#f6d6a6"/><stop offset="1" stop-color="#d08a3e"/></linearGradient></defs><g fill="#f6efe6">${draw(cofy)}</g><g fill="url(#gold)">${draw(lab)}</g></svg>`;
  window.cofyRecipes = { get, recipe, tone, secs, page, logo, esc };
}
