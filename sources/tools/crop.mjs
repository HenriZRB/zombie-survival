import { sharp } from './browser.mjs';
// crop.mjs src x y w h scale out
const [src, x, y, w, h, s, out] = process.argv.slice(2);
await sharp('shots/' + src).extract({ left: +x, top: +y, width: +w, height: +h }).resize(Math.round(w * s), Math.round(h * s), { kernel: 'nearest' }).jpeg({ quality: 90 }).toFile('shots/' + out);
