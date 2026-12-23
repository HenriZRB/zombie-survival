// Simplification (meshoptimizer, MIT) : trois niveaux de détail qui partagent les mêmes sommets, puis données compactes.
import { MeshoptSimplifier as MS, MeshoptEncoder as ME } from 'meshoptimizer'; import fs from 'fs';
await MS.ready; await ME.ready;
export function read(n) { const h = JSON.parse(fs.readFileSync(`out/${n}.json`)), b = fs.readFileSync(`out/${n}.bin`), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), o = {}; for (const [k, [s, l, t]] of Object.entries(h)) o[k] = t === 'u4' ? new Uint32Array(ab, s, l) : new Float32Array(ab, s, l); return o; }
export function lods(m, targets = [9000, 3200, 900], err = [0.004, 0.02, 0.08]) {
  const n = m.P.length / 3, A = new Float32Array(n * 5), lock = new Uint8Array(n); for (let i = 0; i < n; i++) { A[i * 5] = m.N[i * 3]; A[i * 5 + 1] = m.N[i * 3 + 1]; A[i * 5 + 2] = m.N[i * 3 + 2]; A[i * 5 + 3] = m.U[i * 2]; A[i * 5 + 4] = m.U[i * 2 + 1]; }
  const L = []; let src = m.T; targets.forEach((t, k) => { const [ix, e] = MS.simplifyWithAttributes(src, m.P, 3, A, 5, k ? [0.12, 0.12, 0.12, 0.6, 0.6] : [0.35, 0.35, 0.35, 1.2, 1.2], lock, t * 3, 1, k > 1 ? ['Prune'] : []); L.push(ix); console.log('niveau', k, ix.length / 3, 'err', e.toFixed(4)); }); return L;
}
