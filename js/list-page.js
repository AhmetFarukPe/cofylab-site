/* /l/favourites/?d=cortado.flat-white.123 and /l/library/: a list someone
 * shared. The list lives in the link alone; nobody's name is in it. The app
 * reads `d` by the same rules (lib/features/coffee_catalog/data/shared_links.dart). */
{
  const { get, recipe, tone, logo, esc } = window.cofyRecipes, main = document.getElementById('main');
  const fav = document.body.dataset.list === 'favourites', PER = fav ? 3 : 4, ROWS = fav ? 2 : 3, MAX = 40;
  const APP = 'https://apps.apple.com/app/cofylab/id6844527074';
  const ICON = fav ? 'M12 21C5.6 16.2 2 12.7 2 8.4 2 5.3 4.4 3 7.3 3c1.9 0 3.6 1 4.7 2.6C13.1 4 14.8 3 16.7 3 19.6 3 22 5.3 22 8.4c0 4.3-3.6 7.8-10 12.6Z' : 'M7 2h10a2 2 0 0 1 2 2v18l-7-4.2L5 22V4a2 2 0 0 1 2-2Z';
  document.querySelector('.logo').innerHTML = logo;

  const own = new Map(COFY.drinks.map((d) => [d.id.replace(/_/g, '-'), d])), items = [], seen = new Set();
  for (const part of (new URLSearchParams(location.search).get('d') || '').split('.')) {
    if (items.length === MAX) break;
    if (seen.has(part)) continue;
    const d = own.get(part);
    if (d) items.push({ key: part, href: `../../d/${part}`, info: d.tagline.replace(/(\d)(ml|g)\b/g, '$1 $2'), d });
    else if (/^[0-9]{1,20}$/.test(part)) items.push({ key: part, href: `../../r/?id=community-${part}`, d: null });
    else continue;
    seen.add(part);
  }

  // The empty space under each drawing, in % of its height, so that every
  // glass stands on the shelf. Measured from the artwork.
  const SINK = { gibraltar: 1.6, espressoCup: 4.5, flatWhite: 1.5, iced: 1, classic: 3, server: 2.75 };
  const glass = (d, box) => {
    box.innerHTML = vessel(d);
    const v = box.firstElementChild, shape = (COFY.glasses[d.glass] || COFY.glasses.classicTall).shape;
    v.style.setProperty('--sink', `${SINK[shape]}%`);
    // A server is as wide as it is tall; at full size it would fill the shelf.
    if (shape === 'server') v.style.setProperty('--h', `${parseFloat(v.style.getPropertyValue('--h')) * .7}%`);
  };
  const el = (tag, name) => { const e = document.createElement(tag); e.className = name; return e; };
  const text = (tag, name, words) => { const e = el(tag, name); e.textContent = words; return e; };
  // The list below holds the same links in reading order; these are for hands.
  const slot = (it) => {
    if (!it.d) return el('span', 'slot');
    const s = el('a', 'slot'); s.href = it.href; s.tabIndex = -1; glass(it.d, s); s.append(text('span', 'tag', it.d.name)); return s;
  };
  // A glass in the list fills the moment it is seen.
  const still = window.cofyStill || !window.IntersectionObserver;
  const seenBy = still ? null : new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('dry'); seenBy.unobserve(e.target); } }), { threshold: .35 });
  const fills = (box) => { if (seenBy) { box.classList.add('dry'); seenBy.observe(box); } };
  const card = (it) => {
    if (!it.d) return el('li', 'lcard empty');
    const li = el('li', 'lcard'), a = el('a', ''), box = el('span', 'lstand'), b = el('b', ''), small = el('small', '');
    a.href = it.href; b.textContent = it.d.name; small.textContent = it.info;
    box.style.setProperty('--hs', tone(it.d.layers)); glass(it.d, box); fills(box);
    const parts = el('span', 'parts'); parts.setAttribute('aria-hidden', 'true');
    for (const l of it.d.layers) { const i = el('i', ''); i.style.setProperty('--f', l.f * 100); i.style.setProperty('--k', l.c); parts.append(i); }
    a.append(box, b, small, parts); li.append(a); return li;
  };
  // Only what changed is drawn again, so a glass that stands stays standing.
  const patch = (box, list, make) => {
    list.forEach((it, i) => {
      const k = it.key + (it.d ? '' : '?'), was = box.children[i];
      if (was && was.dataset.k === k) return;
      const e = make(it); e.dataset.k = k; e.style.setProperty('--n', i);
      if (was) was.replaceWith(e); else box.append(e);
    });
    while (box.children.length > list.length) box.lastElementChild.remove();
  };

  // ----- Every drink poured into one glass -----
  const KINDS = [['Chocolate', ['chocolate']], ['Coffee', ['espresso', 'coffee', 'crema', 'water']], ['Milk', ['milk']], ['Foam', ['foam']], ['The rest', []]];
  const TINT = ['#57281c', '#55321e', '#bfa384', '#ede3d3', '#c8935a'];
  const litres = (ml) => ml >= 1000 ? `${(ml / 1000).toFixed(1)} litres` : `${Math.round(ml / 10) * 10} ml`;
  const mix = (list) => {
    const box = main.querySelector('.mix'), known = list.filter((it) => it.d && it.d.ml > 0);
    box.hidden = list.length < 3 || (known.length < 3 && list.every((it) => it.d));
    if (box.hidden || !known.length) return;
    const sums = KINDS.map(() => 0); let total = 0;
    for (const { d } of known) {
      const all = d.layers.reduce((a, l) => a + l.f, 0);
      for (const l of d.layers) { const k = KINDS.findIndex((x) => x[1].includes(l.k)), ml = d.ml * l.f / all; sums[k < 0 ? 4 : k] += ml; total += ml; }
    }
    const rows = sums.map((v, i) => ({ n: KINDS[i][0], c: TINT[i], v: v / total })).filter((r) => r.v > (r.n === 'The rest' ? .01 : 0));
    const jar = box.querySelector('.jar'), first = !jar.firstElementChild;
    glass({ glass: 'classicGrande', ice: 0, layers: rows.map((r) => ({ k: 'custom', f: r.v * .93, c: r.c })) }, jar);
    if (first) fills(jar);
    box.querySelector('h2').textContent = `All ${list.length} in one glass`;
    const by = [...known].sort((a, b) => a.d.ml - b.d.ml), low = by[0].d, high = by[by.length - 1].d;
    box.querySelector('p').textContent = `Pour the whole list together and you get about ${litres(total)}.${high.ml > low.ml ? ` The smallest is ${low.name} with ${low.ml} ml, the largest ${high.name} with ${high.ml} ml.` : ''}`;
    box.querySelector('dl').replaceChildren(...[...rows].reverse().map((r) => {
      const row = el('div', ''), pc = Math.round(r.v * 100); row.style.setProperty('--f', r.v.toFixed(4)); row.style.setProperty('--k', r.n === 'Coffee' ? '#8f5a36' : r.c);
      row.append(text('dt', '', r.n), text('dd', '', pc < 1 ? 'under 1%' : `${pc}%`)); return row;
    }));
  };

  // ----- Black, with milk, cold -----
  const milky = (d) => d.layers.some((l) => l.k === 'milk' || l.k === 'foam'), cold = (d) => d.cold || d.ice > 0;
  const SORTS = [['All', () => true], ['Black', (d) => !milky(d)], ['With milk', milky], ['Cold', cold]];
  let sort = 0;
  const sift = (list) => {
    const bar = main.querySelector('.sift'), counts = SORTS.map(([, is]) => list.filter((it) => it.d && is(it.d)).length);
    counts[0] = list.length; bar.hidden = list.length < 6;
    if (bar.hidden || !counts[sort]) sort = 0;
    bar.replaceChildren(...SORTS.map(([name], i) => {
      if (!counts[i] || (i && counts[i] === list.length)) return '';
      const b = el('button', ''); b.type = 'button'; b.setAttribute('aria-pressed', String(i === sort));
      b.append(name, text('small', '', String(counts[i])));
      b.addEventListener('click', () => { sort = i; [...bar.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); show(list, true); });
      return b;
    }));
    show(list, false);
  };
  const show = (list, move) => {
    let n = 0;
    [...main.querySelector('.lgrid').children].forEach((li, i) => {
      const on = !sort || (list[i].d && SORTS[sort][1](list[i].d)); li.hidden = !on;
      if (move && on && !still && li.animate) li.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(n++, 8) * 35, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    });
  };

  const say = (title, text, action) => {
    main.innerHTML = '<div class="wait" role="status"><img src="../../assets/bean-medium.webp?v=f8148f10" alt=""><h1></h1><p></p></div>';
    main.querySelector('h1').textContent = title;
    const p = main.querySelector('p'); if (text) p.textContent = text; else p.remove();
    main.firstElementChild.append(action);
  };
  const button = (text, go) => { const b = el('button', 'btn gold'); b.type = 'button'; b.textContent = text; b.addEventListener('click', go); return b; };
  const empty = () => { const a = el('a', 'btn gold'); a.href = '../../'; a.textContent = 'Go to CofyLab'; say('This list is empty or the link is not complete.', '', a); };

  const GHOST = '<span class="slot"><svg viewBox="-3 -1 62 76" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path stroke-dasharray="4 4" d="M0 2L56 2L49.84 69Q49.84 72 46.84 72L9.16 72Q6.16 72 6.16 69Z"/><path class="plus" d="M28 28V46M19 37H37"/></svg></span>';
  const frame = () => {
    main.innerHTML = `<article class="one wall" style="--hs:28 45%"><div class="cover shelves" aria-hidden="true"></div>
  <div class="card"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON}"/></svg><p class="line">Shared with you</p><h1>${fav ? 'Favourites' : 'Coffee library'}</h1><p class="facts" id="count"></p><p class="names"></p></div></article>
<section class="mix" hidden><div class="jar" aria-hidden="true"></div><div><h2></h2><p></p><dl></dl></div></section>
<section class="whole"><div class="lhead"><h2>On the list</h2><div class="sift" role="group" aria-label="Show"></div></div><ul class="lgrid"></ul><div class="lfail" role="status"></div></section>
<section class="own"><div class="shelf ghosts" aria-hidden="true">${GHOST}${GHOST}${GHOST}</div><h2>Make your own list in CofyLab</h2><div class="acts"><a class="btn gold ios" href="${esc(APP)}">Get it on the App Store</a><a class="btn glass play" href="https://play.google.com/store/apps/details?id=com.cofylab.app">Get it on Google Play</a></div></section>`;
  };
  // The lamp over the shelves follows the pointer.
  if (!still && matchMedia('(hover:hover)').matches) main.addEventListener('pointermove', (e) => {
    const w = e.target.closest('.wall'); if (!w) return;
    const r = w.getBoundingClientRect(); w.style.setProperty('--mx', `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`); w.style.setProperty('--my', `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`);
  });
  // waiting: recipes still on their way keep an empty place.
  const paint = (list, waiting) => {
    if (!main.querySelector('.shelves')) frame();
    const shown = waiting ? list : list.filter((it) => it.d), wall = main.querySelector('.shelves');
    const rows = Math.min(ROWS, Math.ceil(shown.length / PER)), first = shown.find((it) => it.d);
    while (wall.children.length < rows) wall.append(el('div', 'shelf'));
    while (wall.children.length > rows) wall.lastElementChild.remove();
    wall.style.setProperty('--per', PER);
    for (let r = 0; r < rows; r++) { wall.children[r].style.setProperty('--r', r); patch(wall.children[r], shown.slice(r * PER, (r + 1) * PER), slot); }
    if (first) main.querySelector('.one').style.setProperty('--hs', tone(first.d.layers));
    patch(main.querySelector('.lgrid'), shown, card);
    mix(shown); sift(shown);
    const names = shown.filter((it) => it.d).map((it) => it.d.name), rest = list.length - Math.min(3, names.length);
    main.querySelector('.names').textContent = list.length > 1 && names.length ? names.slice(0, 3).join(', ') + (rest > 0 ? ` and ${rest} more` : '') : '';
    document.getElementById('count').textContent = `${list.length} ${list.length === 1 ? 'drink' : 'drinks'}`;
  };

  const load = async () => {
    const want = items.filter((it) => !it.d);
    if (!items.length) return empty();
    paint(items, true);
    if (!want.length) return;
    const fail = main.querySelector('.lfail'); fail.textContent = '';
    let rows;
    try {
      rows = await get(`recipes?select=coffee_id,coffee,bean_name&coffee_id=in.(${want.map((it) => `community-${it.key}`).join(',')})`);
    } catch {
      if (want.length === items.length) return say('The list did not load.', 'Check your connection, then try again.', button('Try again', () => { main.innerHTML = ''; load(); }));
      paint(items, false);
      const p = el('p', ''); p.textContent = 'Some recipes could not load.'; fail.append(p, button('Try again', load));
      return;
    }
    for (const row of rows) {
      let d = null; try { d = recipe(row); } catch { /* an unreadable recipe is left out */ }
      const it = d && want.find((w) => `community-${w.key}` === d.id);
      if (it) { it.d = d; it.info = [d.ice ? 'Iced' : '', d.ml ? `${d.ml} ml` : ''].filter(Boolean).join(' · '); }
    }
    // Deleted and hidden recipes do not arrive; the list closes up without them.
    for (let i = items.length - 1; i >= 0; i--) if (!items[i].d) items.splice(i, 1);
    if (items.length) paint(items, false); else empty();
  };
  load();
  window.cofyReady = true;
}
