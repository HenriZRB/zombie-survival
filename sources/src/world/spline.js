// Courbes lissées (Catmull-Rom centripète) rééchantillonnées à pas constant.

function cr(p0, p1, p2, p3, t) {
  const d = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const mix = (a, b, ta, tb) => { const k = (u - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  const A1 = mix(p0, p1, t0, t1), A2 = mix(p1, p2, t1, t2), A3 = mix(p2, p3, t2, t3);
  const B1 = mix(A1, A2, t0, t2), B2 = mix(A2, A3, t1, t3);
  return mix(B1, B2, t1, t2);
}

export function sampleSpline(pts, step) {
  const n = pts.length;
  const ext = [[2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]], ...pts, [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]]];
  const dense = [pts[0]];
  for (let i = 0; i < n - 1; i++) {
    const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    const k = Math.max(4, Math.ceil(L / 1.5));
    for (let j = 1; j <= k; j++) dense.push(cr(ext[i], ext[i + 1], ext[i + 2], ext[i + 3], j / k));
  }
  return resample(dense, step);
}

// pas constant ; renvoie des tableaux x, z, tx, tz, s
export function resample(poly, step) {
  let total = 0;
  const cum = [0];
  for (let i = 1; i < poly.length; i++) { total += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]); cum.push(total); }
  const n = Math.max(2, Math.round(total / step) + 1), ds = total / (n - 1);
  const out = { n, ds, length: total, x: new Float64Array(n), z: new Float64Array(n), tx: new Float64Array(n), tz: new Float64Array(n), s: new Float64Array(n) };
  let k = 0;
  for (let i = 0; i < n; i++) {
    const s = Math.min(total, i * ds);
    while (k < poly.length - 2 && cum[k + 1] < s) k++;
    const t = (s - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k]);
    out.x[i] = poly[k][0] + (poly[k + 1][0] - poly[k][0]) * t;
    out.z[i] = poly[k][1] + (poly[k + 1][1] - poly[k][1]) * t;
    out.s[i] = s;
  }
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    const dx = out.x[b] - out.x[a], dz = out.z[b] - out.z[a], l = Math.hypot(dx, dz) || 1;
    out.tx[i] = dx / l; out.tz[i] = dz / l;
  }
  return out;
}

export function nearestOn(c, x, z) {
  let best = 1e18, bi = 0;
  for (let i = 0; i < c.n; i++) { const dx = c.x[i] - x, dz = c.z[i] - z, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
  return { i: bi, d: Math.sqrt(best) };
}
