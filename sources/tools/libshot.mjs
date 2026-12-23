import { open } from './browser.mjs'; import fs from 'fs'; import { execSync } from 'child_process';
execSync('node build.mjs --dev --entry=tools/lib_entry.js --out=dist/lib.html', { stdio: 'inherit' });
const { b, p } = await open(process.cwd() + '/dist/lib.html', { width: 1400, height: 800 });
const save = async (n, ...a) => { const d = await p.evaluate(a => window.__rz.draw(...a), a); fs.writeFileSync('shots/' + n, Buffer.from(d.split(',')[1], 'base64')); };
await save('lib0.jpg', 0, 0, 7, 4, 1);
for (const a of process.argv.slice(2)) { const [i, r] = a.split(':').map(Number); await save(`lib_${i}.jpg`, 0, i, 2, 1, r || 1); }
await b.close();
