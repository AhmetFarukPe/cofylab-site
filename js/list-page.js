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
  const slot = (it) => { const s = el('span', 'slot'); if (it.d) glass(it.d, s); return s; };
  const card = (it) => {
    if (!it.d) return el('li', 'lcard empty');
    const li = el('li', 'lcard'), a = el('a', ''), box = el('span', 'lstand'), b = el('b', ''), small = el('small', '');
    a.href = it.href; b.textContent = it.d.name; small.textContent = it.info;
    box.style.setProperty('--hs', tone(it.d.layers)); glass(it.d, box);
    a.append(box, b, small); li.append(a); return li;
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

  const say = (title, text, action) => {
    main.innerHTML = '<div class="wait" role="status"><img src="../../assets/bean-medium.webp" alt=""><h1></h1><p></p></div>';
    main.querySelector('h1').textContent = title;
    const p = main.querySelector('p'); if (text) p.textContent = text; else p.remove();
    main.firstElementChild.append(action);
  };
  const button = (text, go) => { const b = el('button', 'btn gold'); b.type = 'button'; b.textContent = text; b.addEventListener('click', go); return b; };
  const empty = () => { const a = el('a', 'btn gold'); a.href = '../../'; a.textContent = 'Go to CofyLab'; say('This list is empty or the link is not complete.', '', a); };

  const frame = () => {
    main.innerHTML = `<article class="one" style="--hs:28 45%"><div class="cover shelves" aria-hidden="true"></div>
  <div class="card"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON}"/></svg><p class="line">Shared with you</p><h1>${fav ? 'Favourites' : 'Coffee library'}</h1><p class="facts" id="count"></p></div></article>
<section class="whole"><h2 class="sr">Every drink on the list</h2><ul class="lgrid"></ul><div class="lfail" role="status"></div></section>
<section class="own"><h2>Make your own list in CofyLab</h2><div class="acts"><a class="btn gold" href="${esc(APP)}">Get it on the App Store</a><a class="btn glass" href="../../#android">Join the Android beta</a></div></section>`;
  };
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
