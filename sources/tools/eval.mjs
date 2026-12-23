// eval.mjs hash "js" -> exécute dans la page ; le js peut renvoyer {name: dataURL}
import { open } from './browser.mjs'; import fs from 'fs';
const [hash, file, code] = process.argv.slice(2);
const { b, p } = await open(process.cwd() + '/dist/' + file, { width: 1280, height: 720, hash: '#' + hash });
const r = await p.evaluate(async c => { const f = new Function('rz', 'return (async()=>{' + c + '})()'); return await f(window.__rz); }, code);
if (r && typeof r === 'object') for (const k in r) { if (typeof r[k] === 'string' && r[k].startsWith('data:')) { fs.writeFileSync('shots/' + k + '.jpg', Buffer.from(r[k].split(',')[1], 'base64')); delete r[k]; } }
console.log(JSON.stringify(r, null, 0)?.slice(0, 6000)); await b.close();
