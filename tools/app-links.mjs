/* Writes the two files that let a cofylab.com link open the app:
 *   node tools/app-links.mjs <Apple Team ID> <SHA-256 of the Play app signing key> [folder]
 * With - for the fingerprint only the iPhone file is written. Neither value
 * is secret. The addresses /d/*, /r/* and /l/* are those the app claims. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const APP = 'com.cofylab.app', UPLOAD = 'A2:42:32:23:CD:40:19:79:78:05:6D:1A:B7:B2:94:99:D1:F4:CE:BF:14:C1:1F:4F:E1:33:3D:AE:9F:D6:9D:B0';
const team = (process.argv[2] ?? '').trim(), play = (process.argv[3] ?? '').trim().toUpperCase();
const stop = (m) => { console.error(m); process.exit(1); };
if (!/^[A-Z0-9]{10}$/.test(team)) stop('The Team ID is 10 capital letters and digits.');
const ios = play === '-';
if (!ios && !/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(play)) stop('The SHA-256 fingerprint is 32 pairs with colons (SHA-1 has only 20).');
if (play === UPLOAD) stop('That is the upload key. The app signing key is the other one on the same page.');
const dir = path.join(process.argv[4] ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), '.well-known');
fs.mkdirSync(dir, { recursive: true });
const put = (f, v) => fs.writeFileSync(path.join(dir, f), JSON.stringify(v, null, 2) + '\n');
if (!ios) put('assetlinks.json', [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: APP, sha256_cert_fingerprints: [play, UPLOAD] } }]);
put('apple-app-site-association', { applinks: { details: [{ appIDs: [`${team}.${APP}`], components: [{ '/': '/d/*' }, { '/': '/r/*' }, { '/': '/l/*' }] }] } });
console.log(ios ? 'iPhone file written.' : 'Both files written.');
