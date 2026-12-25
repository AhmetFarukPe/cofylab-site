/* The Pour Lab. The water model is lib/features/science/domain/pour_model.dart
 * with its default bed; only the clock runs faster here. */
{
  const DT = .05, TOTAL = 250, KEEP = 30, OUT60 = 2.2, SPEED = 5;
  const canvas = document.getElementById('v60'), c = canvas.getContext('2d'), rig = canvas.closest('.lab-rig');
  const $ = (id) => document.getElementById(id);
  const hold = $('hold'), rate = $('rate'), say = $('lab-say');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const advance = (s, q) => {
    if (s.done) return;
    const left = TOTAL - s.poured, add = left < 1e-8 ? 0 : Math.min(left, q * DT), kept = Math.min(KEEP - s.kept, add);
    const before = s.free + add - kept, out = Math.min(before, DT * OUT60 * Math.sqrt(Math.max(0, before) / 60));
    s.step++; s.poured += add; s.kept += kept; s.free = before - out; s.got += out;
    if (add > 0) s.last = s.step;
    s.inflow = add / DT; s.outflow = out / DT;
    s.done = s.poured >= TOTAL - 1e-8 && s.free <= .5;
  };
  // The bloom is the app's: 45 g at 5 g/s, then a wait until 0:45.
  const bloomed = () => {
    const s = { step: 0, poured: 0, kept: 0, free: 0, got: 0, last: 0, inflow: 0, outflow: 0, done: false };
    while (s.step < 900) advance(s, s.step < 180 ? 5 : 0);
    s.inflow = 0; return s;
  };

  let s = bloomed(), pouring = false, auto = false, touched = false, told = false, seen = false, raf = 0, prev = 0, bank = 0, stir = 0, clock = 0;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grains = Array.from({ length: 190 }, () => ({ u: rnd() * 1.88 - .94, v: rnd() ** 1.45 * .95 + .02, r: 1.3 + rnd() * 1.9, p: rnd() * 6.28, k: rnd() }));

  // The scene is drawn 340 units wide.
  const W = 340, HH = 300, cx = 170, rim = 100, apex = 206, rimH = 104, tip = 10, sTop = 222, sBot = 292;
  const bed = apex - (apex - rim) * .46;
  const half = (y) => tip + (rimH - tip) * (apex - y) / (apex - rim);
  const level = (free) => bed - Math.min(1, free / 220) * (bed - rim) * .9;
  const lerp = (a, b, t) => a + (b - a) * t;
  const cone = (top) => { c.beginPath(); c.moveTo(cx - half(top), top); c.lineTo(cx + half(top), top); c.lineTo(cx + tip, apex); c.lineTo(cx - tip, apex); c.closePath(); };
  const grad = (y0, y1, ...stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((x, i) => g.addColorStop(i / (stops.length - 1), x)); return g; };

  const draw = () => {
    const k = canvas.width / W, t = clock;
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, HH); c.lineCap = c.lineJoin = 'round';
    const sway = s.inflow > 0 && !still ? Math.sin(t * 1.9) * .2 : 0, jx = cx + sway * half(bed), y = level(s.free), wet = s.kept / KEEP;

    // Server.
    const sh = rimH * .82, lv = sBot - 3 - s.got / TOTAL * (sBot - sTop - 8);
    c.beginPath(); c.roundRect(cx - sh, sTop, sh * 2, sBot - sTop, [7, 7, 18, 18]); c.fillStyle = 'rgba(255,255,255,.06)'; c.fill();
    c.save(); c.clip();
    c.beginPath(); c.moveTo(cx - sh, sBot);
    for (let x = -sh; x <= sh; x += 4) c.lineTo(cx + x, lv + (still ? 0 : Math.sin(x * .09 + t * 4) * Math.min(1.5, s.outflow * .6)));
    c.lineTo(cx + sh, sBot); c.closePath(); c.fillStyle = grad(lv, sBot, '#8a4c22', '#3d1f0e'); c.fill();
    c.strokeStyle = '#c98f5c'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(cx - sh + 9, sTop + 7, 6, sBot - sTop - 24);
    c.restore();
    c.beginPath(); c.roundRect(cx - sh, sTop, sh * 2, sBot - sTop, [7, 7, 18, 18]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.stroke();

    // Water over the bed.
    c.save(); cone(rim); c.clip();
    if (s.free > .05) {
      c.fillStyle = grad(y, bed + 6, 'rgba(150,192,232,.82)', 'rgba(116,92,68,.92)');
      c.beginPath(); c.moveTo(cx - rimH, bed + 8); c.lineTo(cx - rimH, y);
      for (let x = -rimH; x <= rimH; x += 4) c.lineTo(cx + x, y + (still ? 0 : Math.sin(x * .12 - t * 6) * stir * 1.3));
      c.lineTo(cx + rimH, bed + 8); c.fill();
      c.strokeStyle = '#b6d4f2'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - half(y), y); c.lineTo(cx + half(y), y); c.stroke();
      if (stir > .05 && !still) for (let i = 0; i < 3; i++) {
        const p = (t * 1.7 + i / 3) % 1; c.globalAlpha = (1 - p) * stir * .8;
        c.beginPath(); c.ellipse(jx, y, 5 + p * half(y) * .62, 1 + p * 3, 0, 0, 7); c.lineWidth = 1; c.stroke();
      }
      c.globalAlpha = 1;
    }
    // The bed darkens as it takes up water; grains lift under the stream.
    cone(bed); c.fillStyle = grad(bed, apex, '#4a2f1d', '#2a180d'); c.fill(); c.clip();
    for (const g of grains) {
      const y0 = bed + g.v * (apex - bed), d = g.u - sway, near = Math.exp(-d * d / .4), under = Math.exp(-d * d / .05), deep = Math.exp(-g.v * 2.4), w = t * 3.4 + g.p;
      const dx = stir * near * deep * 8 * Math.cos(w), dy = stir * deep * (under * 10 + near * 5 * Math.sin(w));
      const k2 = lerp(.55, 1, g.k) * lerp(1.15, .95, wet);
      c.fillStyle = `rgb(${156 * k2 | 0},${112 * k2 | 0},${78 * k2 | 0})`;
      c.beginPath(); c.arc(cx + g.u * half(y0) + dx, y0 + dy, g.r, 0, 7); c.fill();
    }
    c.restore();

    // The stream.
    const spout = 40;
    if (s.inflow > 0) {
      const w = 1.3 + Math.sqrt(s.inflow) * 1.05, g = c.createLinearGradient(jx - w, 0, jx + w, 0);
      g.addColorStop(0, 'rgba(120,160,205,.9)'); g.addColorStop(.4, '#e8f3ff'); g.addColorStop(1, 'rgba(120,160,205,.85)');
      c.fillStyle = g; c.beginPath(); c.moveTo(jx - w, spout);
      for (let yy = spout; yy <= y; yy += 6) c.lineTo(jx - w * lerp(1, .62, (yy - spout) / (y - spout)) + (still ? 0 : Math.sin(yy * .3 - t * 26) * .35), yy);
      c.lineTo(jx - w * .6, y + 2); c.lineTo(jx + w * .6, y + 2); c.lineTo(jx + w, spout); c.fill();
    }
    // Drops leave every half gram, so their rhythm is the outflow itself.
    if (!still && s.outflow > .02 && !s.done) for (let i = Math.floor(s.got / .5); i > 0; i--) {
      const age = (s.got - i * .5) / s.outflow / SPEED * 2.1, p = age / .2; if (p > 1) break;
      c.fillStyle = '#b87440'; c.beginPath(); c.ellipse(cx, lerp(apex + 6, lv, p * p), 2, 3.2, 0, 0, 7); c.fill();
    }

    // Paper and dripper.
    c.strokeStyle = '#efe5d5'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(cx - half(rim - 8), rim - 8); c.lineTo(cx - tip, apex); c.lineTo(cx + tip, apex); c.lineTo(cx + half(rim - 8), rim - 8); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2;
    for (const m of [-1, 1]) { c.beginPath(); c.moveTo(cx + m * (rimH + 9), rim); c.lineTo(cx + m * (tip + 9), apex + 3); c.stroke(); c.beginPath(); c.moveTo(cx + m * (tip + 3), apex + 7); c.lineTo(cx + m * rimH * .62, apex + 7); c.stroke(); }

    // Kettle neck, tipped a little while it pours.
    const lift = pouring || auto ? 0 : -9;
    c.save(); c.translate(0, lift);
    const neck = () => { c.beginPath(); c.moveTo(jx, spout - 1); c.bezierCurveTo(jx + 1, spout - 24, jx + 26, spout - 28, jx + 42, spout - 9); c.bezierCurveTo(jx + 58, spout + 12, jx + 78, spout + 17, W + 30, spout + 15); };
    neck(); c.strokeStyle = '#4b5056'; c.lineWidth = 13; c.stroke(); neck(); c.strokeStyle = '#aeb4bb'; c.lineWidth = 8.5; c.stroke();
    c.translate(-.8, -1.8); neck(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.8; c.stroke(); c.restore();
  };

  const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  const put = (id, v) => { const el = $(id); if (el.textContent !== v) el.textContent = v; };
  const read = () => {
    put('r-time', mmss(s.step * DT)); put('r-in', s.poured.toFixed(0)); put('r-out', s.got.toFixed(0)); put('r-flow', s.outflow.toFixed(1));
    hold.style.setProperty('--w', ((s.poured - 45) / (TOTAL - 45)).toFixed(3));
    const full = s.poured >= TOTAL - 1e-8;
    if (full && !told) { told = true; say.textContent = 'All 250 g are in. Now the bed decides.'; hold.disabled = true; hold.firstElementChild.textContent = 'Draining'; pouring = auto = false; }
    if (s.done && hold.disabled !== null && hold.firstElementChild.textContent === 'Draining') {
      hold.firstElementChild.textContent = 'Done';
      const drain = (s.step - s.last) * DT;
      say.textContent = `${mmss(s.step * DT)} in total. Your last drop of water went in ${mmss(drain)} before the finish, so the last pour is not the end of the brew.`;
    }
  };

  const frame = (now) => {
    raf = 0; const dt = Math.min(.05, prev ? (now - prev) / 1000 : .016); prev = now; clock += dt;
    const on = (pouring || auto) && s.poured < TOTAL;
    stir += ((on ? Math.min(1.25, .4 + rate.value / 9) : 0) - stir) * Math.min(1, dt * 5);
    // Time only runs once someone (or the demo) has started to pour.
    if (touched || auto || s.step > 900) { bank += dt * SPEED; while (bank >= DT) { advance(s, on ? +rate.value : 0); bank -= DT; } }
    if (!on) s.inflow = 0;
    draw(); read();
    if (seen && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && seen && !document.hidden) { prev = 0; raf = requestAnimationFrame(frame); } };
  const reset = () => { s = bloomed(); told = false; bank = 0; pouring = auto = false; hold.disabled = false; hold.firstElementChild.textContent = 'Hold to pour'; say.textContent = 'Already bloomed with 45 g. The rest is yours.'; };

  const down = (e) => {
    if (e.button > 0 || hold.disabled) return;
    if (auto) reset();
    touched = true; pouring = true; auto = false; wake();
    if (s.poured < TOTAL) say.textContent = 'Pouring. Let go to pause.';
  };
  const up = () => { if (!pouring) return; pouring = false; if (s.poured < TOTAL - 1e-8) say.textContent = `${Math.round(TOTAL - s.poured)} g to go.`; };
  for (const el of [hold, canvas]) { el.addEventListener('pointerdown', down); el.addEventListener('contextmenu', (e) => e.preventDefault()); }
  addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);
  hold.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(e); } });
  hold.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } });
  hold.addEventListener('blur', up);
  $('again').addEventListener('click', () => { touched = true; reset(); });
  const showRate = () => { $('rate-out').textContent = `${rate.value} g/s`; rate.style.setProperty('--f', `${(rate.value - 2) / 8 * 100}%`); };
  rate.addEventListener('input', showRate); showRate();

  new ResizeObserver(() => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.width * d * HH / W); draw(); read(); }).observe(canvas);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    // Until someone pours, the kettle shows what happens.
    if (seen && !touched && !still && s.step === 900) auto = true;
    if (!seen) up();
    wake();
  }, { threshold: .35 }).observe(rig);
  document.addEventListener('visibilitychange', () => { up(); wake(); });
}
