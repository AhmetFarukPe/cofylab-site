{
  const $ = (id) => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const APP = 'https://apps.apple.com/app/cofylab/id6844527074';

  // ----- Brand -----
  const { cofy, lab } = COFY.glyphs, letters = (g) => g.map((d) => `<path d="${d}"/>`).join('');
  document.querySelector('[data-wordmark]').innerHTML = `<svg viewBox="24.5 20.6 412.8 97.2" aria-hidden="true"><g fill="#f6efe6">${letters(cofy)}</g><g fill="url(#gold)">${letters(lab)}</g></svg>`;
  const wavy = (y, a) => { let d = `M-130 ${y}`; for (let x = -130; x < 600; x += 60) d += `q15 ${-a} 30 0t30 0`; return `${d}V240H-130Z`; };
  document.querySelector('[data-endmark]').innerHTML = `<svg viewBox="22 14 418 110"><defs><clipPath id="word"><path d="${[...cofy, ...lab].join('')}"/></clipPath>
    <linearGradient id="brewed" gradientUnits="userSpaceOnUse" x1="0" y1="16" x2="0" y2="120"><stop stop-color="#f3d3a0"/><stop offset=".42" stop-color="#c8883f"/><stop offset="1" stop-color="#5a2e12"/></linearGradient></defs>
    <g clip-path="url(#word)"><g class="fillup"><path class="wave two" d="${wavy(16, 9)}" fill="#a9682f"/><path class="wave" d="${wavy(20, 7)}" fill="url(#brewed)"/></g></g>
    <g class="out">${[...cofy, ...lab].map((d) => `<path pathLength="1" d="${d}"/>`).join('')}</g></svg>`;
  $('brewer-defs').innerHTML = COFY.defs;
  document.querySelector('.fallback').innerHTML = vessel(COFY.drinks.find((d) => d.id === 'cortado'));

  // ----- Menu on small screens -----
  const burger = document.querySelector('.burger'), head = document.querySelector('.bar');
  const menu = (on) => { head.classList.toggle('menu', on); burger.setAttribute('aria-expanded', String(on)); };
  burger.addEventListener('click', () => menu(!head.classList.contains('menu')));
  $('nav').addEventListener('click', () => menu(false));
  document.addEventListener('click', (e) => { if (!head.contains(e.target)) menu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && head.classList.contains('menu')) { menu(false); burger.focus(); } });

  // ----- Dialogs -----
  const sheet = $('sheet'), sheetIn = $('sheet-in');
  let onClose = null;
  const open = (d) => { d.showModal(); d.scrollTop = 0; };
  all('dialog').forEach((d) => {
    d.querySelector('.x').addEventListener('click', () => d.close());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { onClose?.(); onClose = null; });
  });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-android]')) open($('android')); });

  const secs = (s) => s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s} s`;
  const fillLater = (el) => { const v = el.querySelector('.dry'); if (v) requestAnimationFrame(() => requestAnimationFrame(() => v.classList.remove('dry'))); };
  const ofLayers = (d) => [...d.layers].reverse();
  const legend = (d) => `<div class="legend">${ofLayers(d).map((l) => `<span style="--k:${l.c}">${esc(l.n)}${l.note ? ` ${esc(l.note)}` : ''}</span>`).join('')}</div>`;

  const openDrink = (d) => {
    sheetIn.innerHTML = `
      <div class="s-top"><div class="stand dry">${vessel(d)}</div>
        <div><h2 id="sheet-h">${esc(d.name)}</h2>${d.sub ? `<p class="sub">${esc(d.sub)}</p>` : '<br>'}${legend(d)}</div></div>
      ${d.story ? `<p class="story-t">${esc(d.story)}</p>` : ''}
      ${d.params.length ? `<div class="nums">${d.params.map(([k, v]) => `<div><span>${esc(k.toLowerCase())}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
      ${d.steps.length ? `<div><h3>Steps</h3><ol class="steps">${d.steps.map((s) => `<li><b>${esc(s.t)}</b>${s.d ? `<p>${esc(s.d)}</p>` : ''}${s.s ? `<time>${secs(s.s)}</time>` : ''}</li>`).join('')}</ol></div>` : ''}
      ${d.mistake ? `<p class="note">${esc(d.mistake)}</p>` : ''}
      <div class="acts"><a class="btn gold" href="${APP}">Make it in the app</a></div>
      ${String(d.id).startsWith('community-') ? `<p class="report"><a href="mailto:ahmetfarukpe@gmail.com?subject=${encodeURIComponent(`Report a Community recipe: ${d.name} (${d.id})`)}">Report this recipe</a></p>` : ''}`;
    open(sheet); fillLater(sheetIn);
  };

  // ----- Recipe shelf -----
  const shelf = $('shelf');
  const first = ['cortado', 'iced_latte', 'cappuccino', 'cold_brew', 'latte_macchiato', 'espresso', 'mocha', 'flat_white', 'greek_frappe', 'irish_coffee'];
  const rank = (d) => { const i = first.indexOf(d.id); return i < 0 ? 99 : i; };
  const drinks = COFY.drinks.map((d) => ({ ...d, sub: [d.origin, d.root].filter(Boolean).join(', '), mistake: d.mistake })).sort((a, b) => rank(a) - rank(b));
  shelf.innerHTML = drinks.map((d, i) => `<button class="drink" type="button" data-i="${i}" style="--c:${mixTone(d)}"><span class="stand dry">${vessel(d)}</span><span><b>${esc(d.name)}</b><small>${esc(d.tagline)}</small></span></button>`).join('');
  let dragged = false, coast = 0;
  shelf.addEventListener('click', (e) => { const b = e.target.closest('.drink'); if (b && !dragged) openDrink(drinks[b.dataset.i]); });
  shelf.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button) return;
    cancelAnimationFrame(coast);
    const x0 = e.clientX, s0 = shelf.scrollLeft; let v = 0, last = x0; dragged = false;
    const move = (m) => { const dx = m.clientX - x0; if (Math.abs(dx) > 6) { dragged = true; shelf.classList.add('drag'); } if (dragged) shelf.scrollLeft = s0 - dx; v = v * .5 + clamp(m.clientX - last, -45, 45) * .5; last = m.clientX; };
    const end = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', end);
      const glide = () => { if (Math.abs(v) < .5 || still) { shelf.classList.remove('drag'); return; } shelf.scrollLeft -= v; v *= .94; coast = requestAnimationFrame(glide); };
      if (dragged) { glide(); setTimeout(() => { dragged = false; }, 60); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end);
  });

  shelf.addEventListener('dragstart', (e) => e.preventDefault());

  // ----- Community, live -----
  // The same public address and publishable key the app ships with. The
  // server's row rules decide what may be read; hidden recipes never arrive.
  // Names are left out on purpose: the page shows recipes, not people.
  const API = 'https://rrmcylmjkddpmrxdxmgj.supabase.co/rest/v1/', KEY = 'sb_publishable_zV7RODedW2tlHHO0ZaSUNA_YijlzjFS';
  const get = async (path) => {
    const r = await fetch(API + path, { headers: { apikey: KEY }, signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  };
  const feed = $('feed'), live = $('live'), more = $('more');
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
      id: row.coffee_id, at: Date.parse(row.created_at) || 0, likes: 0, name, layers, glass, ice: grams ? Math.max(1, Math.round(grams / 20)) : 0,
      sub: text(r.byline, 40), story: [text(r.story, 1500), text(r.recipeText, 4000)].filter(Boolean).join('\n\n'), mistake: text(r.mistake, 400),
      meta: [grams ? 'Iced' : '', brewer, vol ? `${vol} ml` : ''].filter(Boolean).join(', '), bean: text(row.bean_name ?? r.beanName, 80),
      params: list(r.params).slice(0, 14).map((p) => [text(p?.label, 24), text(p?.value, 60)]).filter(([k, v]) => k && v),
      steps: list(r.steps).slice(0, 30).map((s) => ({ t: text(s?.title, 120), d: text(s?.detail, 600), s: Math.round(clamp(Number(s?.seconds) || 0, 0, 86400)) })).filter((s) => s.t),
    };
  };
  const ago = (t) => {
    const d = Math.floor((Date.now() - t) / 864e5), f = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    return !t ? '' : d < 1 ? 'today' : d < 14 ? f.format(-d, 'day') : d < 60 ? f.format(-Math.round(d / 7), 'week') : f.format(-Math.round(d / 30), 'month');
  };
  let recipes = [], shown = 6, loaded = 0, busy = false;
  const invite = `<a class="rcard glasspane invite" href="${APP}"><svg class="ghost" viewBox="-3 -1 62 76" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path stroke-dasharray="4 4" d="M0 2L56 2L49.84 69Q49.84 72 46.84 72L9.16 72Q6.16 72 6.16 69Z"/><path d="M28 28V46M19 37H37"/></svg><b>Yours could be next</b><p>Build a drink layer by layer in the app, then share it.</p></a>`;
  const card = (d, i) => `<button class="rcard glasspane" type="button" data-r="${i}" style="--c:${mixTone(d)}"><span class="stand dry">${vessel(d)}</span><span class="txt"><b>${esc(d.name)}</b><span class="meta">${esc(d.meta)}</span><span class="parts" aria-hidden="true">${d.layers.map((l) => `<i style="--f:${l.f};--k:${l.c}"></i>`).join('')}</span>${legend(d)}<span class="meta">${[d.bean && `With ${esc(d.bean)}`, d.likes ? `${d.likes} ${d.likes === 1 ? 'like' : 'likes'}` : '', d.at ? `shared ${ago(d.at)}` : ''].filter(Boolean).join(', ').replace(/^s/, 'S')}</span></span></button>`;
  const paint = () => {
    feed.innerHTML = recipes.slice(0, shown).map(card).join('') + invite;
    more.hidden = recipes.length <= shown;
    all('.dry', feed).forEach((el) => pourIn.observe(el));
  };
  const load = async () => {
    if (busy) return; busy = true;
    if (!recipes.length) feed.innerHTML = '<div class="skel"></div>'.repeat(3);
    try {
      const rows = await get('recipes?select=coffee_id,coffee,bean_name,created_at&order=created_at.desc,coffee_id&limit=60');
      const next = rows.map((r) => { try { return recipe(r); } catch { return null; } }).filter(Boolean);
      if (next.length) {
        try { const likes = new Map((await get(`like_counts?select=target_id,likes&target_id=in.(${next.map((r) => r.id).join(',')})`)).map((l) => [l.target_id, Number(l.likes) || 0])); next.forEach((r) => { r.likes = likes.get(r.id) ?? 0; }); } catch { /* recipes matter, counts do not */ }
      }
      const same = loaded && next.map((r) => r.id + r.likes + r.name).join() === recipes.map((r) => r.id + r.likes + r.name).join();
      recipes = next; loaded = Date.now(); live.className = 'live ok';
      live.lastElementChild.textContent = next.length ? next.length === 60 ? 'Live, the newest 60 recipes' : next.length < 10 ? 'Live from the app' : `Live, ${next.length} recipes so far` : 'Live, and waiting for its first recipe';
      if (!same) paint();
    } catch {
      if (!recipes.length) {
        live.className = 'live off'; live.lastElementChild.innerHTML = 'The recipes did not load. <button class="link" type="button" id="retry">Try again</button>';
        $('retry').addEventListener('click', () => { live.className = 'live'; live.lastElementChild.textContent = 'Loading recipes'; load(); });
        feed.innerHTML = invite;
      }
    } finally { busy = false; }
  };
  feed.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) openDrink(recipes[b.dataset.r]); });
  more.addEventListener('click', () => { shown += 6; paint(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && loaded && Date.now() - loaded > 60000) load(); });

  // ----- Brewers -----
  const bsvg = (b) => `<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">${b.svg}</svg>`;
  $('bgrid').innerHTML = COFY.brewers.map((b, i) => `<button class="brewer" type="button" data-b="${i}" style="--i:${i % 6}">${bsvg(b)}<b>${esc(b.name)}</b><small${b.free ? ' class="free"' : ''}>${b.free ? 'Free guide' : esc(b.ratio)}</small></button>`).join('');
  all('.brewer svg [stroke]:not([stroke="none"])').forEach((p) => { p.setAttribute('pathLength', '1'); p.classList.add('st'); });
  $('bgrid').addEventListener('click', (e) => { const b = e.target.closest('.brewer'); if (b) openBrewer(COFY.brewers[b.dataset.b]); });

  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const openBrewer = (b) => {
    sheetIn.innerHTML = `
      <div class="s-top"><div class="stand">${bsvg(b)}</div><div><h2 id="sheet-h">${esc(b.name)}</h2><p class="sub">${esc(b.origin)}</p>
        <div class="nums"><div><span>Grind</span><b>${esc(b.grind)}</b></div><div><span>Ratio</span><b>${esc(b.ratio)}</b></div><div><span>Time</span><b>${esc(b.time)}</b></div></div></div></div>
      <p>${esc(b.story)}</p>
      ${b.guide ? '<div class="guide" id="g"></div>' : `<p>The animated step-by-step guide for the ${esc(b.name)} is part of CofyLab Plus.</p>`}
      <p class="note">${esc(b.mistake)}</p>
      <div class="acts"><a class="btn gold" href="${APP}">Brew it in the app</a></div>`;
    if (b.guide) runGuide($('g'), b.guide);
    open(sheet);
  };
  const runGuide = (el, steps) => {
    const len = steps.map((s) => { const m = s.m.find((x) => x[1] === 's'); return m ? m[3] - m[2] : 0; });
    let i = 0, left = len[0], end = 0, tick = 0;
    const metric = ([label, unit, a, z]) => `<div><span>${esc(label.toLowerCase())}</span><b>${a !== z && a ? `${a} to ` : ''}${unit === 's' ? clock(z) : `${z} ${esc(unit === 'x' ? '×' : unit)}`}</b></div>`;
    const stop = () => { clearInterval(tick); tick = 0; };
    const time = () => { const t = el.querySelector('.g-time'); if (t) t.textContent = len[i] ? clock(Math.ceil(left)) : ''; const w = el.querySelectorAll('.g-bar i')[i]; w?.style.setProperty('--w', `${len[i] ? (1 - left / len[i]) * 100 : 0}%`); };
    const show = () => {
      const s = steps[i];
      el.innerHTML = `<div class="g-bar" aria-hidden="true">${steps.map((_, j) => `<i style="--w:${j < i ? 100 : 0}%"></i>`).join('')}</div>
        <div class="g-now" aria-live="polite"><div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div><div class="g-time" aria-hidden="true"></div></div>
        <div class="nums">${s.m.filter((m) => m[3]).map(metric).join('')}</div>
        <div class="acts">${len[i] ? '<button class="btn glass" type="button" data-g="run">Start timer</button>' : ''}<button class="btn glass" type="button" data-g="back"${i ? '' : ' disabled hidden'}>Back</button><button class="btn gold" type="button" data-g="next">${i < steps.length - 1 ? 'Next step' : 'Start again'}</button></div>`;
      time();
    };
    const go = (n) => { stop(); i = n; left = len[i]; show(); };
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-g]')?.dataset.g; if (!a) return;
      if (a === 'next') { go((i + 1) % steps.length); el.querySelector('[data-g=next]').focus(); }
      else if (a === 'back') { go(i - 1); (el.querySelector('[data-g=back]:not([hidden])') ?? el.querySelector('[data-g=next]')).focus(); }
      else if (tick) { stop(); e.target.textContent = 'Resume'; }
      else {
        if (left <= 0) left = len[i];
        end = performance.now() + left * 1000; e.target.textContent = 'Pause';
        tick = setInterval(() => { left = Math.max(0, (end - performance.now()) / 1000); time(); if (!left) { stop(); const r = el.querySelector('[data-g=run]'); if (r) r.textContent = 'Run it again'; } }, 100);
      }
    });
    onClose = stop; show();
  };

  // ----- Taste -----
  const taste = $('taste'), range = $('taste-range'), word = document.querySelector('.taste-word span'), dots = $('dots'), pen = dots.getContext('2d');
  const ZONES = [
    [18, 'Sour.', 'sour', 'Under-extracted. Grind finer, and change nothing else.'],
    [40, 'A bit sharp.', 'sour', 'Nearly there. Go one step finer, or let the shot run a little longer.'],
    [60, 'Balanced.', 'balanced', 'Keep this one. Same grind, same dose.'],
    [82, 'A bit harsh.', 'bitter', 'Nearly there. Go one step coarser, or stop the shot a little sooner.'],
    [101, 'Bitter.', 'bitter', 'Over-extracted. Grind coarser, and change nothing else.'],
  ];
  const HEX = { sour: [216, 194, 122], balanced: [143, 191, 147], bitter: [229, 87, 77] };
  let at = 50, aim = 50, tone = [...HEX.balanced], zone = null, traf = 0, idle = !still, seenTaste = false, t0 = 0;
  const drawTaste = () => {
    const w = dots.width, h = dots.height, n = Math.max(33, Math.min(75, Math.round(w / (devicePixelRatio || 1) / 13))), p = at / 100;
    pen.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1), near = Math.exp(-((x - p) ** 2) / .0035), c = x < .5 ? HEX.sour : HEX.bitter, k = clamp(Math.abs(x - .5) * 2.6 - .12);
      const px = h * .5 + x * (w - h), rgb = c.map((v, j) => Math.round(v * k + [214, 208, 200][j] * (1 - k)));
      pen.fillStyle = `rgba(${rgb},${.42 + near * .58})`;
      pen.beginPath(); pen.arc(px, h / 2 - near * h * .05, h * (.035 + near * .055), 0, 7); pen.fill();
    }
    const x = h * .5 + p * (w - h); pen.fillStyle = '#fff'; pen.shadowColor = `rgb(${tone.map(Math.round)})`; pen.shadowBlur = h * .5;
    pen.beginPath(); pen.roundRect(x - h * .06, h * .16, h * .12, h * .68, h * .06); pen.fill(); pen.shadowBlur = 0;
  };
  const tasteFrame = (now) => {
    traf = 0;
    // Drifts slowly along the scale until someone takes hold of it.
    if (idle && seenTaste) { t0 ||= now; aim = 50 + 46 * Math.sin((now - t0) / 2600); range.value = aim; }
    at += (aim - at) * (still ? 1 : .14);
    const z = ZONES.find(([to]) => at < to) ?? ZONES[4];
    tone = tone.map((v, i) => v + (HEX[z[2]][i] - v) * (still ? 1 : .1));
    taste.style.setProperty('--tone', `rgb(${tone.map(Math.round)})`); taste.style.setProperty('--t', (at / 100).toFixed(3));
    const k = Math.abs(at - 50) / 50; word.style.transform = `skewX(${((50 - at) * .16).toFixed(2)}deg) scaleX(${(1 - k * .05).toFixed(3)})`;
    if (z !== zone) { zone = z; word.textContent = z[1]; if (!idle || still) $('taste-fix').textContent = z[3]; else { $('taste-fix').setAttribute('aria-live', 'off'); $('taste-fix').textContent = z[3]; } range.setAttribute('aria-valuetext', z[1]); }
    drawTaste();
    if ((idle && seenTaste) || Math.abs(aim - at) > .05) traf = requestAnimationFrame(tasteFrame);
  };
  const tasteWake = () => { traf ||= requestAnimationFrame(tasteFrame); };
  range.addEventListener('input', () => { idle = false; $('taste-fix').setAttribute('aria-live', 'polite'); aim = +range.value; tasteWake(); });
  range.addEventListener('pointerdown', () => { idle = false; });
  new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); dots.width = dots.clientWidth * d; dots.height = dots.clientHeight * d; tasteWake(); }).observe(dots);
  new IntersectionObserver(([e]) => { seenTaste = e.isIntersecting; if (seenTaste) tasteWake(); }, { threshold: .3 }).observe(taste);

  // ----- Lessons -----
  const lessons = COFY.science, lesson = $('lesson'), tabs = $('lessons');
  const order = ['FUNDAMENTALS', 'ESPRESSO', 'POUR-OVER', 'COFFEE & WATER', 'MILK'];
  lessons.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  tabs.innerHTML = lessons.map((l, i) => `<button type="button" data-l="${i}" aria-pressed="false">${esc(l.title)}<small>${l.min} min</small></button>`).join('');
  const teach = (i) => {
    const l = lessons[i], q = l.check;
    all('button', tabs).forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    lesson.innerHTML = `<h3>${esc(l.title)}</h3><ol class="chain">${l.chain.split('→').map((c, j) => `<li style="--i:${j}">${esc(c.trim().replace(/^./, (x) => x.toUpperCase()))}</li>`).join('')}</ol><p class="why">${esc(l.mechanism[0])}</p>
      ${q ? `<div class="check"><b>${esc(q.q)}</b><div class="opts">${q.o.map((o, j) => `<button type="button" data-o="${j}">${esc(o)}</button>`).join('')}</div><p class="said"></p></div>` : ''}`;
    lesson.dataset.l = i;
  };
  tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { teach(+b.dataset.l); if (innerWidth < 761) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } });
  lesson.addEventListener('click', (e) => {
    const b = e.target.closest('[data-o]'); if (!b) return;
    const q = lessons[lesson.dataset.l].check, ok = +b.dataset.o === q.a;
    all('.opts button', lesson).forEach((x) => x.classList.remove('yes', 'nope')); void b.offsetWidth;
    b.classList.add(ok ? 'yes' : 'nope'); lesson.querySelector('.said').textContent = `${ok ? 'Right.' : 'Not quite.'} ${q.f}`;
  });
  teach(lessons.findIndex((l) => l.id === 'extraction'));

  // ----- Coming into view -----
  const once = (fn, o) => new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), o);
  const rise = once((el) => el.classList.add('seen'), { threshold: .12 }); all('.rise').forEach((el) => rise.observe(el));
  const pourIn = once((el) => el.classList.remove('dry'), { threshold: .3 }); all('.dry', shelf).forEach((el) => pourIn.observe(el));
  const line = once((el) => { el.classList.add('drawn'); setTimeout(() => el.classList.add('solid'), 2400); }, { threshold: .2 }); all('.brewer').forEach((el) => line.observe(el));
  once(load, { rootMargin: '900px' }).observe($('community'));

  // Cards lean toward the pointer.
  if (!still && matchMedia('(hover:hover)').matches) feed.addEventListener('pointermove', (e) => {
    const c = e.target.closest('.rcard'); if (!c) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`); c.style.setProperty('--ty', `${(x - .5) * 7}deg`); c.style.setProperty('--tx', `${(.5 - y) * 5}deg`);
  });
  feed.addEventListener('pointerout', (e) => { const c = e.target.closest('.rcard'); if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--tx', '0deg'); c.style.setProperty('--ty', '0deg'); } });

  // ----- Scrolling -----
  const bar = document.querySelector('.bar');
  const beans = all('.bean'), endMark = document.querySelector('[data-endmark]'), links = all('.bar nav a'), spots = links.map((a) => document.querySelector(a.hash));
  let lastY = scrollY, queued = false;
  const smooth = (x) => x * x * (3 - 2 * x);
  const onScroll = () => {
    queued = false;
    const y = scrollY, vh = innerHeight;
    bar.classList.toggle('on', y > 40);
    if (Math.abs(y - lastY) > 6) { bar.classList.toggle('away', y > lastY && y > vh * .8 && !bar.classList.contains('menu')); lastY = y; }
    if (y < vh * 1.2 && !still) beans.forEach((b) => b.style.setProperty('--drift', (-y * b.dataset.drift).toFixed(1)));

    const e = endMark.getBoundingClientRect(), k = still ? 1 : clamp((vh - e.top) / (vh * .62));
    if (e.top < vh) { endMark.style.setProperty('--draw', clamp(k * 1.6).toFixed(3)); endMark.style.setProperty('--fill', smooth(clamp(k * 1.35 - .35)).toFixed(3)); }
    const here = spots.findLastIndex((s) => s.getBoundingClientRect().top < vh * .4);
    links.forEach((a, j) => { const now = j === here && spots[j].getBoundingClientRect().bottom > vh * .2; a.classList.toggle('now', now); });
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); onScroll();
  window.cofyReady = true;
}
