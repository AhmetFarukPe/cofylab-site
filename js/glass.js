/* The app's glasses, on the web. The outlines, fill lines and ice places are
 * those of lib/core/widgets/glassware.dart and drink_glass.dart; the drink is
 * filled by volume, so a layer stands as high here as it does in the app. */
{
  // From this file's own address, so pages in folders find the glasses too.
  const ART = new URL('../assets/glass/', document.currentScript.src).href;
  const SHAPES = {
    gibraltar: { box: [83, 124, 134, 146], floor: 236, full: 131, d: 'M86 128L91 176Q92 181 94.5 184L97.5 238L98 262Q98 266 102 266L198 266Q202 266 202 262L202.5 238L205.5 184Q208 181 209 176L214 128Z' },
    espressoCup: { box: [94, 131, 140, 118], floor: 246, full: 165, d: 'M98 162L202 162C202 212 188 244 150 246C112 244 98 212 98 162Z' },
    flatWhite: { box: [62, 96, 207, 160], floor: 252, full: 143, d: 'M66 140L234 140C234 196 208 248 174 252L126 252C92 248 66 196 66 140Z' },
    iced: { box: [96, 34, 108, 236], floor: 248, full: 99, d: 'M100 96L200 96L193.2 260Q193 266 187 266L113 266Q107 266 106.8 260Z' },
    classic: { box: [-3, -1, 62, 76], floor: 69.7, full: 2, d: 'M0 2L56 2L49.84 69Q49.84 72 46.84 72L9.16 72Q6.16 72 6.16 69Z' },
  };
  const ICE = [[110, 100, -10], [140, 104, 8], [166, 98, -5], [118, 140, 12], [152, 152, -8], [130, 186, 6], [162, 202, -10], [116, 224, 4], [150, 240, 9]];
  const ICE_C = [[.21, 0, -10], [.53, .15, 8], [.82, -.08, -5], [.29, 1.54, 12], [.66, 2, -8], [.42, 3.3, 6], [.77, 3.9, -10], [.27, 4.77, 4], [.64, 5.38, 9]];
  const pen = document.createElement('canvas').getContext('2d');

  // Share of volume to height: a slice holds about its width squared.
  const scaleFor = (s) => {
    if (s.sum) return s.sum;
    const path = new Path2D(s.d), [x0, , w] = s.box, width = [];
    for (let i = 0; i <= 48; i++) {
      const y = s.floor - (s.floor - s.full) * i / 48 + (i ? .3 : -.3);
      let l = null, r = null;
      for (let j = 0; j <= 200; j++) { const x = x0 + w * j / 200; if (pen.isPointInPath(path, x, y)) { if (l === null) l = x; r = x; } }
      width.push(l === null ? 0 : r - l);
    }
    const c = [0];
    for (let i = 1; i < width.length; i++) c.push(c.at(-1) + (width[i - 1] ** 2 + width[i] ** 2) / 2);
    return (s.sum = c.map((v) => v / (c.at(-1) || 1)));
  };
  const heightFor = (s, share) => {
    const c = scaleFor(s), v = Math.min(1, Math.max(0, share));
    for (let i = 1; i < c.length; i++) if (c[i] >= v) return (i - 1 + (v - c[i - 1]) / ((c[i] - c[i - 1]) || 1)) / (c.length - 1);
    return 1;
  };

  const hex = (c) => /^#[0-9a-f]{6}$/i.test(c) ? c : '#c8935a';
  const mix = (c, to, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('');
  let n = 0;

  /* drink: { glass, server, ice, cold, layers: [{ k, f, c }] }; returns markup.
   * Every value that reaches it is a number or a checked colour. */
  window.vessel = (drink) => {
    const type = COFY.glasses[drink.glass] ?? COFY.glasses.classicTall;
    const layers = drink.layers.map((l) => ({ k: l.k, f: Math.min(1, Math.max(0, +l.f || 0)), c: hex(l.c) })).filter((l) => l.f > 0);
    if (type.shape === 'server') {
      const all = layers.reduce((a, l) => a + l.f, 0), milk = layers.reduce((a, l) => a + (l.k === 'milk' || l.k === 'foam' ? l.f : 0), 0);
      const pic = `${drink.ice > 0 ? 'iced' : 'hot'}-${all && milk / all >= .2 ? 'latte' : 'black'}`;
      const size = type.ml >= 800 ? 100 : type.ml >= 600 ? 94 : 80;
      return `<div class="vessel" style="--ar:224/210;--h:${size}%"><img src="${ART}server-${pic}.svg" alt=""></div>`;
    }
    const s = SHAPES[type.shape] ?? SHAPES.classic, id = `g${++n}-`, [bx, by, bw, bh] = s.box, classic = type.shape === 'classic';
    const span = s.floor - s.full, drop = bh + 20;
    let sum = 0, bottom = s.floor + (classic ? 3 : 6), out = '', defs = '', surface = s.floor;
    layers.forEach((l, i) => {
      sum = Math.min(1, sum + l.f);
      const top = s.floor - span * heightFor(s, sum), h = Math.max(0, bottom - top + .5);
      defs += classic
        ? `<linearGradient id="${id}${i}"><stop stop-color="${mix(l.c, 0, .18)}"/><stop offset=".3" stop-color="${l.c}"/><stop offset=".72" stop-color="${mix(l.c, 255, .08)}"/><stop offset="1" stop-color="${mix(l.c, 0, .22)}"/></linearGradient>`
        : `<linearGradient id="${id}${i}" x2="0" y2="1"><stop stop-color="${mix(l.c, 255, .08)}"/><stop offset="1" stop-color="${mix(l.c, 0, .18)}"/></linearGradient>`;
      out += `<g class="ly" style="--i:${i}"><rect x="${bx - 6}" y="${top.toFixed(2)}" width="${bw + 12}" height="${h.toFixed(2)}" fill="url(#${id}${i})"/><rect x="${bx - 6}" y="${top.toFixed(2)}" width="${bw + 12}" height="${classic ? .7 : 1.6}" fill="#ffebcd" opacity=".42"/></g>`;
      bottom = top; surface = top;
    });
    let ice = '';
    const cubes = Math.min(9, Math.max(0, Math.round(+drink.ice || 0)));
    const cube = (x, y, deg, k, i) => `<g class="cube" style="--i:${i}"><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg}) scale(${k})"><rect x="-13" y="-13" width="26" height="26" rx="6" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-opacity=".62" stroke-width="2"/><path d="M-7-2Q-7-7-2-7H3" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.4" stroke-linecap="round"/></g></g>`;
    for (let i = 0; i < cubes; i++) {
      if (classic) {
        const side = 11.8, y = surface + side * (ICE_C[i][1] * .8 + .5);
        if (y > s.floor - side * .55) break;
        ice += cube(56 * ICE_C[i][0], y, ICE_C[i][2], side / 26, i);
      } else {
        const y = ICE[i][1] + Math.max(0, surface - 100);
        if (y > s.floor - 24) break;
        ice += cube(ICE[i][0] + 13, y + 13, ICE[i][2], 1, i);
      }
    }
    const straw = type.shape === 'iced' ? '<path d="M168 236L183.7 96" stroke="#e8cfa8" stroke-opacity=".5" stroke-width="9" stroke-linecap="round"/>' : '';
    const drinkSvg = `<svg viewBox="${s.box.join(' ')}" aria-hidden="true"><defs>${defs}<clipPath id="${id}"><path d="${s.d}"/></clipPath><clipPath id="${id}f"><rect x="${bx - 6}" y="${by}" width="${bw + 12}" height="${(classic ? s.floor + 3 : s.floor) - by}"/></clipPath></defs>
      <g clip-path="url(#${id})"><g clip-path="url(#${id}f)"><rect x="${bx - 6}" y="${by}" width="${bw + 12}" height="${bh}" fill="${classic ? '#fff' : '#2a2726'}" fill-opacity="${classic ? .05 : 1}"/>${out}${straw}${ice}</g></g>
      ${classic ? '<path d="M11 8L13.6 62" stroke="#fff" stroke-opacity=".2" stroke-width="4.6" stroke-linecap="round"/><path d="M0 2L56 2L49.84 69Q49.84 72 46.84 72L9.16 72Q6.16 72 6.16 69Z" fill="none" stroke="#cfcac4" stroke-opacity=".8" stroke-width="1.4" stroke-linejoin="round"/><path d="M0 2H56" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/><path d="M8 70.8H48" stroke="#fff" stroke-opacity=".45" stroke-width="2.2" stroke-linecap="round"/>' : ''}</svg>`;
    const h = { classic: type.ml > 240 ? 96 : 84, iced: type.ml >= 500 ? 100 : 98, gibraltar: 74, espressoCup: 58, flatWhite: 68 }[type.shape];
    const wrap = `<div class="vessel" style="--ar:${bw}/${bh};--h:${h}%;--drop:${drop}px">`;
    return classic ? wrap + drinkSvg + '</div>'
      : `${wrap}<img src="${ART}${type.shape}-back.svg" alt="">${drinkSvg}<img src="${ART}${type.shape}-front.svg" alt=""></div>`;
  };
  window.mixTone = (drink) => hex((drink.layers.find((l) => l.k !== 'foam' && l.k !== 'crema' && l.k !== 'espresso') ?? drink.layers[0])?.c ?? '#c8935a');
}
