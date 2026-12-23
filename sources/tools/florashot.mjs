import { open } from './browser.mjs'; import fs from 'fs'; import { execSync } from 'child_process';
execSync('node build.mjs --dev --entry=tools/flora_entry.js --out=dist/flora.html', { stdio: 'inherit' });
const { b, p } = await open(process.cwd() + '/dist/flora.html', { width: 1440, height: 1440 }); const d = await p.evaluate(() => window.__rz.draw()); fs.writeFileSync('shots/flora.jpg', Buffer.from(d.split(',')[1], 'base64')); await b.close();
