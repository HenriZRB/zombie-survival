import { open } from './browser.mjs'; import fs from 'fs'; import { execSync } from 'child_process';
const hash = process.argv[2]; execSync('node build.mjs --dev --entry=tools/dev_entry.js --out=dist/dev.html', { stdio: 'inherit' });
const { b, p } = await open(process.cwd() + '/dist/dev.html', { width: 1280, height: 720, hash: '#' + hash });
for (const a of process.argv.slice(3)) { const [n, ...v] = a.split(','); const r = await p.evaluate(v => window.__rz.view(...v), v.map(Number)); fs.writeFileSync('shots/' + n + '.jpg', Buffer.from(r.u.split(',')[1], 'base64')); console.log(n, r.ms | 0, 'ms', JSON.stringify(r.info), r.nodes); }
await b.close();
