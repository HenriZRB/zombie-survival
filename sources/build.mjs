// Assemble tout en un seul fichier autonome : dist/index.html
import { build, transform } from 'esbuild';
import fs from 'fs';
const dev = process.argv.includes('--dev');
// une variable lue avant d'exister fait disparaître les bras ou s'arrêter l'image : la construction refuse
if (!dev) { const { ESLint } = await import('eslint'), e = new ESLint(), L = (await e.lintFiles(['src'])).flatMap(f => f.messages.map(m => `${f.filePath}:${m.line}:${m.column} ${m.message}`)); if (L.length) { console.log(L.join('\n')); process.exit(1); } }
// GLSL : retire commentaires et espaces inutiles
const glsl = { name: 'glsl', setup(b) { b.onLoad({ filter: /src[\\/].*\.js$/ }, async a => { let t = await fs.promises.readFile(a.path, 'utf8'); if (!dev) t = t.replace(/\/\* glsl \*\/`([\s\S]*?)`/g, (m, s) => '`' + s.replace(/[ \t]+\/\/[^\n]*/g, '').replace(/^[ \t]+/gm, ' ').replace(/\n{2,}/g, '\n') + '`'); return { contents: t, loader: 'js' }; }); } };
const entry = process.argv.find(a => a.startsWith('--entry='))?.slice(8) || 'src/main.js';
const out = process.argv.find(a => a.startsWith('--out='))?.slice(6) || 'dist/index.html';
const r = await build({ entryPoints: [entry], bundle: true, minify: false, format: 'iife', target: ['es2021', 'safari15'], write: false, plugins: [glsl], legalComments: 'none', charset: 'utf8', logLevel: 'warning', loader: { '.css': 'text' } });
let js = r.outputFiles[0].text; if (!dev) js = (await transform(js, { minify: true, target: ['es2021', 'safari15'], legalComments: 'none', charset: 'utf8' })).code;
js = js.replace(/<\/script/gi, '<\\/script');
// corps, images et mouvements : à part du code, lus à la demande
const A = 'src/assets/', files = fs.existsSync(A) ? fs.readdirSync(A).filter(f => /\.(bin|webp)$/.test(f)).map(f => `<script type="text/plain" id="r-${f.replace(/\.\w+$/, '')}">${fs.readFileSync(A + f).toString('base64')}</script>`).join('\n') : '';
const html = fs.readFileSync('src/index.html', 'utf8').replace('<!--FICHIERS-->', () => files).replace('/*SCRIPT*/', () => js);
fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + ' Ko');
