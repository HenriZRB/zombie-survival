import { sharp } from './browser.mjs';
// sheet.mjs out cols w img...
const [out, cols, w, ...im] = process.argv.slice(2); const W = +w, H = Math.round(W * 9 / 16), C = +cols;
await sharp({ create: { width: W * C, height: H * Math.ceil(im.length / C), channels: 3, background: '#000' } }).composite(await Promise.all(im.map(async (f, i) => ({ input: await sharp('shots/' + f + '.jpg').resize(W, H).toBuffer(), left: (i % C) * W, top: Math.floor(i / C) * H })))).jpeg({ quality: 86 }).toFile('shots/' + out + '.jpg');
