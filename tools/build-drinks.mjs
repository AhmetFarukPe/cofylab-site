/* Writes /d/<slug>.html for CofyLab's own drinks, their preview pictures and
 * sitemap.xml. Run it again when the app's drinks change:
 *   node tools/build-drinks.mjs <folder with drinks.json and the pictures>
 * Needs Microsoft Edge (it draws the glasses with the site's code) and ffmpeg. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const src = process.argv[2], root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(root, ...p);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', APP = 'https://apps.apple.com/app/cofylab/id6844527074', SITE = 'https://cofylab.com';
const drinks = JSON.parse(fs.readFileSync(path.join(src, 'drinks.json'), 'utf8'));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cofy-')), js = (f) => `<script src="${pathToFileURL(at('js', f))}"></script>`;
fs.writeFileSync(path.join(tmp, 'x.html'), `<!doctype html><meta charset="utf-8">${js('data.js')}${js('glass.js')}${js('recipes.js')}<pre id="o"></pre><script>
const D=${JSON.stringify(drinks).replace(/</g, '\\u003c')},out={logo:cofyRecipes.logo,pages:{}};
for(const x of D){const g=COFY.drinks.find(c=>c.id.replaceAll('_','-')===x.slug);if(!g){out.pages[x.slug]=null;continue}
 const near=D.filter(y=>y!==x),i=D.indexOf(x),more=[0,1,2,3].map(k=>near[(i+k)%near.length]);
 out.pages[x.slug]=cofyRecipes.page({name:x.name,line:x.line,cold:g.cold||g.ice>0,ml:x.volumeMl,inside:x.inside.map(l=>[l.name,l.colour]),numbers:[...(x.ratio?[['Ratio',x.ratio]]:[]),...Object.entries(x.numbers)],story:x.story,bold:true,steps:x.steps.map(s=>({t:s.title,d:s.detail})),mistake:x.mistake,glass:g.glass,layers:g.layers,ice:g.ice},'${APP}',
 '<section><h2>More drinks</h2><div class="more-in">'+more.map(m=>'<a href="'+m.slug+'">'+cofyRecipes.esc(m.name)+'<small>'+cofyRecipes.esc(m.line)+'</small></a>').join('')+'</div></section>')}
document.getElementById('o').textContent=btoa(unescape(encodeURIComponent(JSON.stringify(out))))</script>`);
const dom = execFileSync(EDGE, ['--headless=new', '--no-first-run', '--allow-file-access-from-files', `--user-data-dir=${path.join(tmp, 'p')}`, '--virtual-time-budget=4000', '--dump-dom', pathToFileURL(path.join(tmp, 'x.html')).href], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] });
const { logo, pages } = JSON.parse(Buffer.from(dom.match(/<pre id="o">([^<]+)</)[1], 'base64').toString('utf8'));

const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const glass = pathToFileURL(at('assets/glass')).href + '/';
fs.mkdirSync(at('d'), { recursive: true }); fs.mkdirSync(at('assets/d'), { recursive: true });
for (const x of drinks) {
  if (!/^[a-z0-9-]+$/.test(x.slug) || !pages[x.slug]) throw new Error(`No drink on the site for ${x.slug}`);
  const plain = x.story.replaceAll('**', ''), said = plain.match(/.+?[.!?](?=\s|$)\s*/g) ?? [plain], first = (said[0].length < 70 ? said.slice(0, 2).join('') : said[0]).trim(), desc = `${first} The recipe, the numbers and the steps.`, url = `${SITE}/d/${x.slug}`, pic = `${SITE}/assets/d/${x.slug}.jpg`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(src, `${x.slug}.png`), '-q:v', '3', at('assets/d', `${x.slug}.jpg`)]);
  fs.writeFileSync(at('d', `${x.slug}.html`), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'">
<title>${esc(x.name)}: recipe, numbers and story · CofyLab</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#0b0907">
<meta name="color-scheme" content="dark">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="CofyLab">
<meta property="og:title" content="${esc(x.name)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${pic}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`${x.name}: ${x.inside.map((l) => l.name).join(', ')}`)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="../assets/icon-64.png">
<link rel="apple-touch-icon" href="../assets/icon-180.png">
<link rel="stylesheet" href="../css/site.css">
<link rel="stylesheet" href="../css/drink.css">
<script src="../js/store.js"></script>
</head>
<body class="solo">
<header class="top band"><a class="logo" href="../" aria-label="CofyLab, front page">${logo}</a><a class="btn gold small" data-get href="${APP}">Get the app</a></header>
<main class="band" id="main">
${pages[x.slug].replaceAll(glass, '../assets/glass/')}
</main>
</body>
</html>
`);
}
const day = new Date().toISOString().slice(0, 10);
fs.writeFileSync(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[`${SITE}/`, ...drinks.map((x) => `${SITE}/d/${x.slug}`)].map((u) => `  <url><loc>${u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}
</urlset>
`);
console.log(`${drinks.length} pages`);
