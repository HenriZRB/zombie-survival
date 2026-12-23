// Fichiers embarqués dans la page (base64) : corps MakeHuman (CC0), images et mouvements CMU / Quaternius. Lus à la demande.
import * as THREE from 'three';

const bytes = n => { const e = document.getElementById('r-' + n); if (!e) throw new Error('fichier absent : ' + n); const s = e.textContent; if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
export const has = n => !!document.getElementById('r-' + n);
export const inflate = async n => new Uint8Array(await new Response(new Blob([bytes(n)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
// composantes séparées en différences successives -> tableau d'origine
const undo8 = (d, o, n, w, A) => { for (let c = 0; c < w; c++) { let p = 0; for (let i = 0; i < n; i++) { const z = d[o + c * n + i]; p = (p + ((z >> 1) ^ -(z & 1))) & 255; A[i * w + c] = p; } } return o + n * w; };
const undo16 = (d, o, n, w, A) => { const T = n * w; for (let c = 0; c < w; c++) { let p = 0; for (let i = 0; i < n; i++) { const k = c * n + i, z = d[o + k] | (d[o + T + k] << 8); p = (p + ((z >> 1) ^ -(z & 1))) & 65535; A[i * w + c] = p; } } return o + T * 2; };
export async function clips() {
  const d = await inflate('clips'), hl = new DataView(d.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + hl))), w = 3 + H.K.length * 4, out = {}; let o = 4 + hl;
  for (const [name, n, fps, v, loop] of H.C) { const A = new Int16Array(n * w); o = undo16(d, o, n, w, A); const F = new Float32Array(n * w); for (let i = 0; i < n; i++) for (let k = 0; k < w; k++) F[i * w + k] = A[i * w + k] / (k < 3 ? 8192 : 32767); out[name] = { name, n, fps, v, loop: !!loop, w, F, T: loop ? n / fps : (n - 1) / fps }; }
  return { K: H.K, C: out };
}
// un corps : trois niveaux de détail sur les mêmes sommets
export async function body(name) {
  const d = await inflate('m-' + name), h = new Uint32Array(d.buffer, 0, 13), nv = h[0], P = new Int16Array(nv * 3), N = new Int8Array(nv * 3), U = new Uint16Array(nv * 2), X = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), S = new Uint8Array(nv); let o = 52; o = undo16(d, o, nv, 3, P); o = undo8(d, o, nv, 3, N); o = undo16(d, o, nv, 2, U); o = undo8(d, o, nv, 4, X); o = undo8(d, o, nv, 4, W); o = undo8(d, o, nv, 1, S);
  const N4 = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) { N4[i * 4] = N[i * 3]; N4[i * 4 + 1] = N[i * 3 + 1]; N4[i * 4 + 2] = N[i * 3 + 2]; N4[i * 4 + 3] = S[i] * 8; } const P4 = new Int16Array(nv * 4); for (let i = 0; i < nv; i++) { P4[i * 4] = P[i * 3]; P4[i * 4 + 1] = P[i * 3 + 1]; P4[i * 4 + 2] = P[i * 3 + 2]; }
  const A = { position: new THREE.BufferAttribute(P4, 4), normal: new THREE.BufferAttribute(N4, 4, true), uv: new THREE.BufferAttribute(U, 2, true), skinIndex: new THREE.BufferAttribute(X, 4), skinWeight: new THREE.BufferAttribute(W, 4, true) };
  const L = [1, 2, 3].map(k => { const ix = new Uint16Array(h[k]); o = undo16(d, o, h[k], 1, ix); const g = new THREE.BufferGeometry(); for (const n in A) g.setAttribute(n, A[n]); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6); return g; }), f = i => ((h[i] << 0) / 16384);
  return { L, eyes: [[f(4), f(5), f(6)], [f(7), f(8), f(9)]], mouth: [f(10), f(11), f(12)] };
}
const bitmap = n => createImageBitmap(new Blob([bytes(n)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
export async function skin(name, small) {
  const [a, x] = await Promise.all([bitmap('t-' + name), bitmap('n-' + name)]); let img = a; if (small) { const c = document.createElement('canvas'); c.width = c.height = a.width >> 1; c.getContext('2d').drawImage(a, 0, 0, c.width, c.height); a.close?.(); img = c; }
  const alb = new THREE.Texture(img); alb.flipY = false; alb.premultiplyAlpha = false; alb.generateMipmaps = true; alb.minFilter = THREE.LinearMipmapLinearFilter; alb.anisotropy = small ? 2 : 4; alb.needsUpdate = true; alb.onUpdate = () => { img.close?.(); alb.onUpdate = null; };
  const w = x.width, c = document.createElement('canvas'); c.width = w; c.height = w * 3; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(x, 0, 0); x.close?.(); const s = g.getImageData(0, 0, w, w * 3).data, n = w * w, D = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { D[i * 4] = s[i * 4]; D[i * 4 + 1] = s[(i + n) * 4]; D[i * 4 + 2] = s[(i + 2 * n) * 4]; D[i * 4 + 3] = 255; } c.width = c.height = 1;
  const aux = new THREE.DataTexture(D, w, w); aux.generateMipmaps = true; aux.minFilter = THREE.LinearMipmapLinearFilter; aux.magFilter = THREE.LinearFilter; aux.anisotropy = 2; aux.needsUpdate = true; return { alb, aux, dispose() { alb.dispose(); aux.dispose(); } };
}

// planches de sang : une vraie gerbe de liquide simulée (épaisseur et reflet, deux variantes de vingt images) et seize taches
const grey = async (n, half) => { const x = await bitmap(n), w = half ? x.width >> 1 : x.width, h = half ? x.height >> 1 : x.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(x, 0, 0, w, h); x.close?.(); return { w, h, d: g.getImageData(0, 0, w, h).data }; };
export async function bloodSheets(small) {
  const G = await grey('x-gerbe', small), w = G.w, h = G.h / 2, q = h / 2, A = new Uint8Array(w * h * 2); for (let v = 0; v < 2; v++) for (let y = 0; y < q; y++) for (let x = 0; x < w; x++) { const o = ((v * q + y) * w + x) * 2; A[o] = G.d[((v * 2 * q + y) * w + x) * 4]; A[o + 1] = G.d[((v * 2 * q + q + y) * w + x) * 4]; }
  const gu = new THREE.DataTexture(A, w, h, THREE.RGFormat); gu.minFilter = gu.magFilter = THREE.LinearFilter; gu.unpackAlignment = 1; gu.needsUpdate = true; const T = await grey('x-taches', false), B = new Uint8Array(T.w * T.h); for (let i = 0; i < B.length; i++) B[i] = T.d[i * 4]; const ta = new THREE.DataTexture(B, T.w, T.h, THREE.RedFormat); ta.generateMipmaps = true; ta.minFilter = THREE.LinearMipmapLinearFilter; ta.magFilter = THREE.LinearFilter; ta.anisotropy = 4; ta.unpackAlignment = 1; ta.needsUpdate = true; return { gu, ta };
}
