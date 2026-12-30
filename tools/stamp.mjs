/* Puts ?v=<hash> on every script, stylesheet and bean picture link, so a
 * browser never mixes an old or damaged copy with a new page. Run it last,
 * before publishing. */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const v = (f) => createHash('sha1').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 8);
const stamp = (p) => {
  const f = path.join(root, p), s = fs.readFileSync(f, 'utf8');
  fs.writeFileSync(f, s.replace(/((?:src|href)="(?:(?:\.\.\/)+|\/)?)((?:js|css)\/[\w-]+\.(?:js|css)|assets\/bean-\w+\.webp)(?:\?v=\w+)?"/g, (_, a, b) => `${a}${b}?v=${v(b)}"`));
};
// Scripts that hold a picture link go first: stamping them changes their own hash.
['js/list-page.js', 'js/recipe-page.js'].forEach(stamp);
const pages = ['index.html', '404.html', 'r/index.html', 'l/favourites/index.html', 'l/library/index.html', ...fs.readdirSync(path.join(root, 'd')).map((f) => `d/${f}`)];
pages.forEach(stamp);
console.log(`${pages.length} pages stamped`);
