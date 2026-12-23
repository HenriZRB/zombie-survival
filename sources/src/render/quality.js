// Choix du mode graphique (appareil + mesure réelle) et adaptation continue.
import * as THREE from 'three';
import { HEAD, HASH, TILE_NOISE, FULL_VS } from './glsl.js';
import { FullQuad } from './library.js';
import { BUILD } from '../config.js';

export const isTouch = () => { try { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900 && !matchMedia('(pointer: fine)').matches); } catch { return 'ontouchstart' in window; } };

// temps de calcul d'un même travail par la carte graphique
export function benchmark() {
  let r; try { const c = document.createElement('canvas'); r = new THREE.WebGLRenderer({ canvas: c, antialias: false, depth: false, powerPreference: 'high-performance' }); } catch { return 1e9; }
  const rt = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false }), q = new FullQuad(), px = new Uint8Array(4), m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: HEAD + FULL_VS, uniforms: { t: { value: 0 } }, fragmentShader: HEAD + HASH + TILE_NOISE + 'uniform float t; in vec2 vUv; out vec4 o; void main(){ o=vec4(fb01(vUv+t,ivec2(9,9),8,1),fb01(vUv.yx-t,ivec2(5,5),8,20),fb01(vUv*1.3,ivec2(7,7),8,40),1.); }' });
  r.setRenderTarget(rt); const pass = n => { const t0 = performance.now(); for (let i = 0; i < n; i++) { m.uniforms.t.value = i * 0.013; q.draw(r, m); } r.readRenderTargetPixels(rt, 0, 0, 1, 1, px); return performance.now() - t0; };
  let one = pass(1); one = pass(1); let n = 4, t = one; const end = performance.now() + 420; let best = 1e9; while (performance.now() < end) { t = pass(n); best = Math.min(best, t / n); if (t > 160) break; if (t < 18) n = Math.min(160, n * 2); }
  rt.dispose(); m.dispose(); q.dispose(); r.dispose(); r.forceContextLoss?.(); return best;
}
// iPhone 14 Pro, 15, 16 et suivants, reconnus à la taille de leur écran
const recent = () => { const w = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height); return devicePixelRatio >= 3 && /iPhone/.test(navigator.userAgent) && [[393, 852], [402, 874], [420, 912], [430, 932], [440, 956]].some(([a, b]) => a === w && b === h); };
// si le mode HD a fait fermer la page pendant le jeu précédent, on n'insiste pas
const HK = 'rpg-zombie.hd' + BUILD, hk = v => { try { if (v === undefined) return localStorage.getItem(HK); localStorage.setItem(HK, v); } catch { /* stockage refusé */ } return null; };
export const guard = on => { if (on) hk('run'); else if (hk() === 'run') hk('ok'); };
let crashed = null;
export function choose(opt) {
  if (crashed === null) { crashed = hk() === 'run' || hk() === 'no'; if (crashed) hk('no'); }
  if (opt !== 'auto') return { q: opt, ms: 0 }; if (isTouch()) { if (crashed) return { q: 'tel', ms: 0 }; if (recent()) return { q: 'hd', ms: 0 }; if (/iPhone/.test(navigator.userAgent)) return { q: 'tel', ms: 0 }; const ms = benchmark(); return { q: ms < 1.6 ? 'hd' : 'tel', ms }; }
  const ms = benchmark(); return { q: ms < 0.20 ? 'ultra' : ms < 1.3 ? 'moyen' : 'tel', ms };
}

// baisse dans l'ordre : finesse d'image, post-traitement, ombres, végétation ; remonte doucement
const STEPS = [{ pr: 1 }, { pr: 0.88 }, { pr: 0.76 }, { pr: 0.66 }, { pr: 0.66, post: 1 }, { pr: 0.66, post: 1, sh: 2 }, { pr: 0.60, post: 1, sh: 3 }, { pr: 0.60, post: 1, sh: 3, veg: 0.75 }, { pr: 0.55, post: 1, sh: 3, veg: 0.5 }];
export class Dynamic {
  constructor(q) { this.q = q; this.i = 0; this.low = 0; this.high = 0; this.fps = q.fpsMin; this.acc = 0; this.n = 0; this.hold = 0; }
  get s() { return STEPS[this.i]; }
  // dt : durée réelle de l'image en secondes ; renvoie vrai si le réglage change
  frame(dt) {
    if (dt > 0.4) return false; this.acc += dt; this.n++; if (this.acc < 0.5) return false; const f = this.n / this.acc; this.acc = this.n = 0; this.fps = f;
    // mode économie d'énergie : le téléphone bloque à 30 images/s, baisser la finesse n'y changerait rien
    if (Math.abs(f - 30) < 1.6) this.lock = (this.lock || 0) + 0.5; else { this.lock = 0; if (f > 36) this.cap = false; } if (!this.cap && this.q.fpsMin > 50 && this.lock >= 13) { this.cap = true; this.i = this.i0 || 0; this.low = this.high = 0; return true; } if (!this.lock) this.i0 = this.i;
    const goal = this.cap ? 28 : this.i >= 4 && this.q.fpsLow ? this.q.fpsLow : this.q.fpsMin; this.hold = Math.max(0, this.hold - 0.5);
    this.low = f < goal * 0.97 ? this.low + 0.5 : 0; this.high = !this.cap && (f > this.q.fpsMin * 1.32 || (this.q.fpsMin >= 57 && f > this.q.fpsMin * 0.985)) ? this.high + 0.5 : 0;
    if (this.low >= 3 && this.i < STEPS.length - 1) { this.i++; this.low = 0; this.high = 0; this.hold = Math.min(60, (this.hold || 6) * 1.8 + 6); return true; } if (this.high >= 7 && this.i > 0 && this.hold <= 0) { this.i--; this.high = 0; return true; } return false;
  }
  // premier réglage à partir de la mesure de 2 s
  start(f) { if (this.q.fpsMin > 50 && Math.abs(f - 30) < 1.2) { this.i = 0; return; } const r = f / this.q.fpsMin; this.i = r > 1 ? 0 : r > 0.82 ? 1 : r > 0.66 ? 2 : r > 0.5 ? 4 : r > 0.35 ? 6 : 8; }
}
