// Mouvements d'acteurs enregistrés (CMU Motion Capture, Quaternius) posés sur le squelette du jeu.
import { clips } from '../render/assets.js';

let D = null, wait = null; export const MK = { get ok() { return !!D; }, load() { return wait || (wait = clips().then(d => { D = d; }).catch(e => { console.warn('mouvements', e); })); }, get K() { return D.K; }, has: n => !!D?.C[n], clip: n => D.C[n] };
// image du mouvement c à l'instant t (secondes), dans out : hanches (3) puis rotations locales (x y z w par os)
export function sample(c, t, out) {
  const w = c.w, n = c.n; let f = t * c.fps; if (c.loop) { f %= n; if (f < 0) f += n; } else f = Math.max(0, Math.min(n - 1.0001, f)); const i = Math.floor(f), j = c.loop ? (i + 1) % n : Math.min(n - 1, i + 1), u = f - i, F = c.F, a = i * w, b = j * w; for (let k = 0; k < 3; k++) out[k] = F[a + k] + (F[b + k] - F[a + k]) * u;
  for (let k = 3; k < w; k += 4) { const x0 = F[a + k], y0 = F[a + k + 1], z0 = F[a + k + 2], w0 = F[a + k + 3]; let x1 = F[b + k], y1 = F[b + k + 1], z1 = F[b + k + 2], w1 = F[b + k + 3]; if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; } const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, z = z0 + (z1 - z0) * u, q = w0 + (w1 - w0) * u, l = 1 / Math.sqrt(x * x + y * y + z * z + q * q); out[k] = x * l; out[k + 1] = y * l; out[k + 2] = z * l; out[k + 3] = q * l; } return out;
}
// fond a vers b ; m : part de b pour chaque os (tableau) ou nombre
export function mix(a, b, m, hip = 1) {
  const arr = typeof m !== 'number'; const h = (arr ? m[0] : m) * hip; for (let k = 0; k < 3; k++) a[k] += (b[k] - a[k]) * h; for (let k = 3, o = 0; k < a.length; k += 4, o++) { const u = arr ? m[o] : m; if (u <= 0) continue; const s = a[k] * b[k] + a[k + 1] * b[k + 1] + a[k + 2] * b[k + 2] + a[k + 3] * b[k + 3] < 0 ? -1 : 1, x = a[k] + (b[k] * s - a[k]) * u, y = a[k + 1] + (b[k + 1] * s - a[k + 1]) * u, z = a[k + 2] + (b[k + 2] * s - a[k + 2]) * u, q = a[k + 3] + (b[k + 3] * s - a[k + 3]) * u, l = 1 / (Math.sqrt(x * x + y * y + z * z + q * q) || 1); a[k] = x * l; a[k + 1] = y * l; a[k + 2] = z * l; a[k + 3] = q * l; } return a;
}
