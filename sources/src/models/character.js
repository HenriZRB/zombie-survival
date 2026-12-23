// Squelette du joueur (1,80 m), dans une pose bras écartés, face vers +Z. Le modèle est dans soldier.js.
import { clamp } from '../world/noise.js';

const A = [0.76, -0.65, 0], al = Math.hypot(A[0], A[1]);
export const AD = [A[0] / al, A[1] / al, 0];
export const SH = [0.178, 1.432, -0.018], EL = [SH[0] + AD[0] * 0.285, SH[1] + AD[1] * 0.285, -0.022], WR = [EL[0] + AD[0] * 0.262, EL[1] + AD[1] * 0.262, -0.010];
const HP = [0.093, 0.935, 0], KN = [0.106, 0.505, 0.012], AN = [0.112, 0.088, -0.026], TO = [0.124, 0.028, 0.098];

// doigts : z, base depuis le poignet, longueur, rayon
export const FING = [[-0.0315, 0.092, 0.076, 0.0092], [-0.0105, 0.097, 0.084, 0.0095], [0.0105, 0.093, 0.078, 0.0090], [0.0300, 0.084, 0.062, 0.0081]];
// pouce : base et direction
export const THB = [0.032, -0.002, 0.030], THD = [0.499, -0.419, 0.758];
// os : nom, parent, position (côté gauche = +X ; le côté droit est symétrique)
export const BONES = [
  ['hips', -1, [0, 0.955, 0]], ['spine', 0, [0, 1.065, 0.004]], ['chest', 1, [0, 1.225, -0.004]], ['neck', 2, [0, 1.482, -0.022]], ['head', 3, [0, 1.572, -0.004]],
];
const side = (s, n) => {
  const m = p => [p[0] * s, p[1], p[2]], b = BONES.length;
  BONES.push(['clav' + n, 2, m([0.035, 1.438, -0.005])], ['arm' + n, b, m(SH)], ['fore' + n, b + 1, m(EL)], ['hand' + n, b + 2, m(WR)]);
  FING.forEach((f, i) => { const at = d => m([WR[0] + AD[0] * d, WR[1] + AD[1] * d, WR[2] - f[0]]); BONES.push(['f' + i + 'a' + n, b + 3, at(f[1])], ['f' + i + 'b' + n, BONES.length, at(f[1] + f[2] * 0.5)]); });
  const tb = [WR[0] + AD[0] * 0.032 + 0.0, WR[1] + AD[1] * 0.032 - 0.002, WR[2] + 0.030], td = [0.50, -0.42, 0.76], tl = Math.hypot(...td); BONES.push(['tha' + n, b + 3, m(tb)], ['thb' + n, BONES.length, m([tb[0] + td[0] / tl * 0.042, tb[1] + td[1] / tl * 0.042, tb[2] + td[2] / tl * 0.042])]);
  const c = BONES.length; BONES.push(['thigh' + n, 0, m(HP)], ['shin' + n, c, m(KN)], ['foot' + n, c + 1, m(AN)], ['toe' + n, c + 2, m(TO)]);
};
side(1, 'L'); side(-1, 'R');
// os d'appoint : demi-rotation au genou et à la hanche, pour que le tissu garde son volume quand la jambe se plie
for (const [n, k] of [['L', 1], ['R', -1]]) { const t = BONES.findIndex(b => b[0] === 'thigh' + n); BONES.push(['knee' + n, t, [KN[0] * k, KN[1], KN[2]]], ['hip' + n, 0, [HP[0] * k, HP[1], HP[2]]]); }
export const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

const seg = (n, a, b, r = 1) => ({ i: BI[n], a, b, r });
export const M = (p, s) => [p[0] * s, p[1], p[2]];
export function boneSegs() {
  const o = { hips: seg('hips', [0, 0.90, 0], [0, 1.02, 0]), spine: seg('spine', [0, 1.06, 0], [0, 1.19, 0]), chest: seg('chest', [0, 1.24, 0], [0, 1.42, 0]), neck: seg('neck', [0, 1.47, -0.02], [0, 1.55, -0.01]), head: seg('head', [0, 1.60, 0], [0, 1.74, 0]) };
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) Object.assign(o, { ['clav' + n]: seg('clav' + n, M([0.05, 1.43, 0], s), M([0.15, 1.43, 0], s)), ['arm' + n]: seg('arm' + n, M(SH, s), M(EL, s)), ['fore' + n]: seg('fore' + n, M(EL, s), M(WR, s)), ['hand' + n]: seg('hand' + n, M(WR, s), M([WR[0] + AD[0] * 0.09, WR[1] + AD[1] * 0.09, WR[2]], s)), ['thigh' + n]: seg('thigh' + n, M(HP, s), M(KN, s)), ['shin' + n]: seg('shin' + n, M(KN, s), M(AN, s)), ['foot' + n]: seg('foot' + n, M(AN, s), M([0.12, 0.03, 0.06], s)), ['toe' + n]: seg('toe' + n, M(TO, s), M([0.128, 0.025, 0.155], s)) });
  return o;
}
export const dseg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((p.x - a[0]) * dx + (p.y - a[1]) * dy + (p.z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(p.x - a[0] - dx * t, p.y - a[1] - dy * t, p.z - a[2] - dz * t); };

