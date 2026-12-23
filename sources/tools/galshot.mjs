// galshot.mjs hash sortie "id,yaw,pitch,heure,lod,zoom" ... -> planche
import { open, sharp } from './browser.mjs'; import fs from 'fs'; import { execSync } from 'child_process';
const [hash, out, ...A] = process.argv.slice(2); if (!process.env.NOBUILD) execSync('node build.mjs --dev --entry=tools/dev_entry.js --out=dist/dev.html', { stdio: 'inherit' });
const { b, p } = await open(process.cwd() + '/dist/dev.html', { width: 960, height: 540, hash: '#' + hash }); const im = [];
for (const a of A) { const [id, yaw, pitch, h, lod, zoom] = a.split(','); const r = await p.evaluate(v => window.__rz.gal(...v), [id, +yaw, +pitch, +h, 960, 540, +(lod || 0), +(zoom || 1)]); im.push(Buffer.from(r.u.split(',')[1], 'base64')); console.log(id, 'triangles par niveau', r.all.join(' / ')); }
const C = +(process.env.COLS || 2); await sharp({ create: { width: 960 * C, height: 540 * Math.ceil(im.length / C), channels: 3, background: '#000' } }).composite(im.map((x, i) => ({ input: x, left: (i % C) * 960, top: Math.floor(i / C) * 540 }))).jpeg({ quality: 88 }).toFile('shots/' + out + '.jpg'); await b.close();
