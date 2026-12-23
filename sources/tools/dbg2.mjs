import { open } from './browser.mjs'; import fs from 'fs';
const { b, p } = await open(process.cwd() + '/dist/dev.html', { hash: '#tel' });
for (const [n, code] of Object.entries({ red: 'oCol=vec4(1,0,0,1);', h: 'oCol=vec4(vec3(fract(vP.y*.1)),1);', col: 'oCol=vec4(col,1);', N: 'oCol=vec4(N*.5+.5,1);', c: 'oCol=vec4(c,1);', sh: 'oCol=vec4(vec3(sh),1);' })) {
  const r = await p.evaluate(code => { const { P, T } = window.__rz; T.mat.fragmentShader = T.fs0 = T.fs0 || T.mat.fragmentShader; T.mat.fragmentShader = T.fs0.replace(/oCol=vec4\(fogged\(c,vP\),0\.\);/, code); T.mat.needsUpdate = true; return window.__rz.view(-1180, 3, 1150, 60, -0.03, 8, 640, 360).u; }, code);
  fs.writeFileSync(`shots/d_${n}.jpg`, Buffer.from(r.split(',')[1], 'base64'));
}
await b.close();
