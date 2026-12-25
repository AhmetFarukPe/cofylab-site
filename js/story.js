/* The phone in "The app". One shot goes from bitter to balanced, and the scroll
 * plays it: each screen gets its own 0 to 1, and everything on it follows from
 * that number, so it runs backwards just as well.
 * The words and figures are the app's: diagnosis_engine.dart for this shot,
 * brew_plan.dart for the V60, the catalog for the cortado. */
{
  const story = document.getElementById('app'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = (q, el = story) => [...el.querySelectorAll(q)], one = (q) => story.querySelector(q);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
  const part = (k, a, b) => clamp((k - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x);
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const pick = (name) => Object.fromEntries(all(`[data-${name}]`).map((e) => [e.dataset[name], e]));
  const put = (el, v) => { v = String(v); if (el.textContent !== v) el.textContent = v; };
  const set = (el, k, v) => el.style.setProperty(k, v);
  const RGB = { bitter: [229, 87, 77], plain: [240, 226, 208], balanced: [143, 191, 147], gold: [240, 190, 124], milk: [226, 200, 168] };
  const blend = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));

  const D = pick('d'), H = pick('h'), B = pick('b');
  const screens = all('.scr'), articles = all('.chapters article'), steps = all('.story-steps i'), segs = all('.seg i');
  const roll = one('.roll'), finger = one('.finger'), taps = all('[data-tap]'), diag = screens[0];
  const big = one('[data-big]'), unit = one('[data-big-unit]'), shelf = one('.beans');

  // The cortado fills from below: the surface climbs and each layer shows up to it.
  const cup = one('[data-cup]'); cup.innerHTML = vessel(COFY.drinks.find((d) => d.id === 'cortado'));
  const layers = all('.ly', cup).map((g) => all('rect', g).map((r) => ({ r, y: +r.getAttribute('y'), h: +r.getAttribute('height') })));
  const floor = Math.max(...layers.map((l) => l[0].y + l[0].h)), top = Math.min(...layers.map((l) => l[0].y));
  const rows = all('.build li').reverse(), tiles = all('.six .card');
  const NS = 'http://www.w3.org/2000/svg', jet = document.createElementNS(NS, 'rect');
  const box = cup.querySelector('.vessel>svg'), mid = 150; jet.setAttribute('x', mid - 2); jet.setAttribute('width', 4); jet.setAttribute('y', 60); jet.setAttribute('rx', 2);
  box.insertBefore(jet, box.querySelector('g')); cup.querySelector('.vessel').style.overflow = 'visible';

  // Where the finger goes, in the screen's own 320 wide space.
  const place = (el) => { let x = el.offsetWidth * .5, y = el.offsetHeight * .5; for (let e = el; e && e !== diag; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; };
  let spots = [], reach = 0;
  const measure = () => { spots = taps.map(place); reach = place(one('.result'))[1] - one('.result').offsetHeight / 2 - 190; };

  const TAP = [.16, .28, .40];
  const play = [
    // The shot runs while the phone comes up; you say what you noticed, and the cause comes up.
    (k) => {
      const run = still ? 1 : part(1 - enter, .4, .98), sec = Math.round(41 * run), late = sec > 32;
      put(D.sec, sec); put(D.yield, Math.round(36 * run ** 1.15)); D.time.classList.toggle('off', late);
      set(D.tbar, '--m', `${42 * sec / 41}%`); set(D.ybar, '--m', `${37 * run}%`);
      taps.forEach((el, i) => { el.classList.toggle('sel', k >= TAP[i]); el.style.transform = Math.abs(k - TAP[i]) < .018 ? 'scale(.95)' : ''; });
      const i = k < (TAP[0] + TAP[1]) / 2 ? 0 : k < (TAP[1] + TAP[2]) / 2 ? 1 : 2, go = (a, b) => soft(part(k, TAP[a] + .025, TAP[b] - .025));
      const from = k < TAP[0] ? [260, 600] : spots[k < TAP[1] ? 0 : 1], to = k < TAP[0] ? spots[0] : spots[k < TAP[1] ? 1 : 2];
      const t = k < TAP[0] ? soft(part(k, .05, TAP[0] - .02)) : k < TAP[1] ? go(0, 1) : go(1, 2);
      const up = soft(part(k, .47, .64)), press = Math.max(0, 1 - Math.abs(k - TAP[i]) / .022);
      const x = lerp(from[0], to[0], t), y = lerp(from[1], to[1], t) - up * reach * .55;
      finger.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(1 - press * .3).toFixed(3)})`;
      finger.style.opacity = (still ? 0 : part(k, .05, .09) * (1 - part(k, .55, .6))).toFixed(3);
      roll.style.transform = `translateY(${(-up * reach).toFixed(1)}px)`;
      set(diag, '--under', up.toFixed(3));
      const res = part(k, .64, .86);
      put(D.pct, Math.round(83 * soft(res))); set(D.dscale, '--m', `${lerp(50, 89.3, soft(res))}%`);
      D.c1.style.opacity = part(res, .1, .4); D.c2.style.opacity = part(res, .35, .65);
      const a = soft(part(res, .6, 1)); D.act.style.opacity = a; D.act.style.transform = `translateY(${(1 - a) * 14}px)`;
      return [sec, 's', blend(RGB.plain, RGB.bitter, part(sec, 28, 35))];
    },
    // One step coarser: the same card, and the mark walks back to the middle.
    (k) => {
      const m = soft(part(k, .16, .62)), sec = Math.round(lerp(41, 28, m)), done = sec <= 32, today = m > .02;
      put(H.sec, sec); put(H.yield, lerp(36, 36.5, m).toFixed(1).replace('.0', '')); set(H.scale, '--m', `${lerp(89.3, 50, m)}%`);
      put(H.verdict, done ? 'Balanced' : 'Bitter'); put(H.when, today ? 'Today · 07:00 · Light roast' : 'Yesterday · 07:10 · Light roast');
      put(H.say, done ? 'Keep this one. Same grind, same dose.' : NEXT);
      const s = soft(part(k, .58, .9)); set(shelf, '--shelf', s);
      const c = blend(RGB.bitter, RGB.balanced, m); H.tcol.style.color = `rgb(${blend(c, [255, 255, 255], m > .97 ? 1 : .15)})`;
      return [sec, 's', c];
    },
    // The first 1:45 of the V60 plan.
    (k) => {
      const t = part(k, .04, .94) * 105, i = t < 45 ? 0 : t < 75 ? 1 : 2, p = PLAN[i], q = PLAN[i + 1];
      const g = i === 0 ? 45 * clamp(t / 10) : lerp(PLAN[i - 1].g, p.g, (t - p.from) / (p.to - p.from));
      put(B.step, `STEP ${i + 1} / 5`); put(B.span, `${clock(p.from)} → ${clock(p.to)}`); put(B.name, p.name); put(B.how, p.how);
      put(B.g, Math.round(g)); put(B.left, 250 - Math.round(g)); put(B.reach, `Reach ${p.g} g by ${clock(p.by)}`); put(B.aim, `Aim ${p.aim} g/s`);
      put(B.nextat, `UP NEXT · ${clock(p.to)}`); put(B.next, q.name); put(B.in, `${Math.ceil(p.to - t)}s`); put(B.ts, clock(t - p.from)); put(B.tt, clock(t));
      B.tarc.setAttribute('stroke-dasharray', `${(t / 180).toFixed(4)} 2`); B.garc.setAttribute('stroke-dasharray', `${(g / 250).toFixed(4)} 2`); B.garc.style.opacity = g > .5 ? 1 : 0;
      B.knob.setAttribute('transform', `rotate(${(t / 180 * 360).toFixed(2)} 100 100)`);
      segs.forEach((s, j) => set(s, '--v', j < i ? 1 : j === i ? ((t - p.from) / (p.to - p.from)).toFixed(3) : 0));
      return [Math.round(g), 'g', RGB.gold];
    },
    // Espresso, then milk, then foam.
    (k) => {
      const f = part(k, .06, .66), y = lerp(floor, top, f);
      let now = 0;
      layers.forEach((l, i) => {
        if (y < l[0].y + l[0].h - .6) now = i;
        l.forEach(({ r, y: y0, h }, j) => { const y1 = Math.max(y0, y), seen = y < l[0].y + l[0].h - .6; r.setAttribute('y', (j ? Math.max(l[0].y, y) : y1).toFixed(2)); r.setAttribute('height', j ? (seen ? h : 0) : Math.max(0, y0 + h - y1).toFixed(2)); });
        set(rows[i], '--l', soft(clamp((l[0].y + l[0].h - y) / Math.min(14, l[0].h))).toFixed(3));
      });
      jet.setAttribute('height', f > 0 && f < 1 ? Math.max(0, y - 60).toFixed(1) : 0); jet.setAttribute('fill', ['#5a3520', '#e9d8c0', '#f3ece0'][now]);
      tiles.forEach((c, i) => set(c, '--l', soft(part(k, .62 + i * .035, .76 + i * .035)).toFixed(3)));
      return [Math.round(90 * f), 'ml', RGB.milk];
    },
  ];
  const NEXT = 'Next shot: grind a little coarser.';
  const PLAN = [
    { name: 'Bloom', how: 'Pour just enough to wet all the coffee, then wait while it degasses. Stop at 45 g.', from: 0, to: 45, by: 10, g: 45, aim: '4.5' },
    { name: 'First pour', how: 'Slow circles from the center out. Stop at 150 g.', from: 45, to: 75, by: 75, g: 150, aim: '3.5' },
    { name: 'Second pour', how: 'Slow circles from the center out, to the full weight.', from: 75, to: 105, by: 105, g: 250, aim: '3.3' },
    { name: 'Swirl' },
  ];

  const N = play.length, HAND = .86;
  let pos = -1, want = 0, enter = 1, wantIn = 1, chapter = -1, raf = 0, near = false;
  const render = () => {
    const i = Math.min(N - 1, Math.floor(pos)), f = pos - i;
    // The last stretch of a chapter hands over to the next screen, the way the app pushes a page.
    const go = i < N - 1 ? (still ? 0 : soft(part(f, HAND, 1))) : 0, at = i + (go > .5 ? 1 : 0);
    screens.forEach((s, j) => {
      const x = j < i ? -.3 : j === i ? -.3 * go : j === i + 1 ? 1 - go : 1;
      s.style.visibility = (j === i || (j === i + 1 && go > 0)) ? 'visible' : 'hidden';
      set(s, '--x', x.toFixed(4)); set(s, '--dim', j === i ? go.toFixed(3) : 0);
    });
    const inside = (j) => still ? 1 : j < i ? 1 : j > i ? 0 : clamp(f / (i < N - 1 ? HAND : .94));
    const out = play[i](inside(i)); let show = out;
    if (i < N - 1) { const next = play[i + 1](inside(i + 1)); if (go > .5) show = next; set(story, '--tone', `rgb(${blend(out[2], next[2], go)})`); } else set(story, '--tone', `rgb(${out[2]})`);
    put(big, show[0]); put(unit, show[1]);
    set(story, '--in', still ? 1 : (1 - soft(enter)).toFixed(3));
    steps.forEach((s, j) => set(s, '--v', (still ? +(j <= i) : clamp(pos - j)).toFixed(3)));
    if (at !== chapter) { chapter = at; articles.forEach((a, j) => { a.classList.toggle('on', j === at); a.classList.toggle('was', j < at); }); }
  };
  const read = () => {
    const r = story.getBoundingClientRect(), vh = innerHeight;
    near = r.top < vh * 1.2 && r.bottom > -vh * .2;
    want = clamp(-r.top / (r.height - vh)) * N; wantIn = clamp(r.top / vh);
  };
  // A short follow-through: wheel steps become one movement.
  const frame = () => {
    raf = 0; read();
    const a = still || pos < 0 || Math.abs(want - pos) > 1.2 ? 1 : .16;
    pos += (want - pos) * a; enter += (wantIn - enter) * a;
    if (Math.abs(want - pos) < .0006) pos = want;
    render();
    if (near && (pos !== want || Math.abs(wantIn - enter) > .001)) raf = requestAnimationFrame(frame);
  };
  const ask = () => { if (!raf) { read(); if (near || pos < 0) raf = requestAnimationFrame(frame); } };
  measure(); frame();
  document.fonts?.ready.then(() => { measure(); ask(); });
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { measure(); ask(); });
}
