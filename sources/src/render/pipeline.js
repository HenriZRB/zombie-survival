// Enchaînement des passes : ciel, ombres, scène, eau, post-traitement.
import * as THREE from 'three';
import { makeShared, makeNoise } from './shared.js';
import { Library, FullQuad } from './library.js';
import { Atmosphere } from './atmosphere.js';
import { Lighting } from './lighting.js';
import { makeSky } from './sky.js';
import { finalMaterial } from './post.js';
import { Shadows } from './shadows.js';
import { Fx } from './fx.js';
import { Shafts } from './shafts.js';

export class Pipeline {
  constructor(canvas, q) {
    this.q = q;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.info.autoReset = false; r.shadowMap.enabled = false; r.setPixelRatio(1);
    this.S = makeShared(); this.quad = new FullQuad();
    this.opaque = new THREE.Scene(); this.shadow = new THREE.Scene(); this.water = new THREE.Scene();
    for (const s of [this.opaque, this.shadow, this.water]) { s.matrixWorldAutoUpdate = false; s.matrixAutoUpdate = false; }
    this.cam = new THREE.PerspectiveCamera(58, 1, 0.16, 9000);
    this.frustum = new THREE.Frustum(); this.vp = new THREE.Matrix4(); this.ivp = new THREE.Matrix4();
    this.drift = new THREE.Vector2(); this.frame = 0; this.w = this.h = 0;
  }
  async init(tick) {
    const q = this.q, r = this.r, S = this.S;
    this.lib = new Library(r, q.texSize, Math.min(q.anisotropy, r.capabilities.getMaxAnisotropy())); await this.lib.build(tick);
    S.uLibA.value = this.lib.A.texture; S.uLibB.value = this.lib.B.texture;
    this.noise = makeNoise(r); S.uNoise.value = this.noise.texture;
    this.atmo = new Atmosphere(r, q); this.atmo.build(); this.light = new Lighting(this.atmo);
    S.uCloudSh.value = this.atmo.csh.texture;
    this.skyU = { uIVP: { value: this.ivp }, uSunD: { value: this.light.sun }, uMoonD: { value: this.light.moon }, uSunDisc: { value: new THREE.Vector3() }, uStar: { value: 0 }, uRed: { value: 0 } };
    this.sky = makeSky(q, S, this.skyU); this.skyScene = new THREE.Scene(); this.skyScene.matrixWorldAutoUpdate = false; this.skyScene.add(this.sky);
    this.shadows = new Shadows(q, S); this.fwd = new THREE.Vector3(); this.v0 = new THREE.Vector3(); this.v3 = new THREE.Vector3();
    this.full = q.post === 'complet'; if (this.full) { this.fx = new Fx(this); this.ssrUniforms = this.fx.water; } if (q.shafts === 'plans') this.shafts = new Shafts(q, S, this.water);
    this.final = finalMaterial(null, { fxaa: !this.full, sharpen: this.full, bloom: this.full }); this.final.uniforms.uGrain.value = this.full ? 0.010 : 0;
  }
  resize(w, h, scale) {
    const W = Math.max(2, Math.round(w * scale)), H = Math.max(2, Math.round(h * scale));
    if (W === this.w && H === this.h && this.rt) return;
    this.w = W; this.h = H; this.r.setSize(W, H, false);
    this.rt?.dispose(); this.rt?.depthTexture?.dispose();
    const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); dt.minFilter = dt.magFilter = THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthTexture: dt, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.final.uniforms.tC.value = this.rt.texture; this.final.uniforms.uRes.value.set(W, H); this.S.uRes.value.set(W, H);
    this.fx?.resize(W, H); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  setHour(h, full) {
    const L = this.light.update(h), S = this.S; this.atmo.setLight(L);
    S.uSunDir.value.copy(L.dir); S.uSunCol.value.fromArray(L.col); for (let i = 0; i < 6; i++) S.uAmb.value[i].copy(L.amb[i]);
    const a = L.amb[2], b = L.amb[0], c = L.amb[1]; S.uMist.value.set(0.35 * a.x + 0.3 * (b.x + c.x), 0.35 * a.y + 0.3 * (b.y + c.y), 0.35 * a.z + 0.3 * (b.z + c.z));
    const k = L.k; S.uFog.value.set(k[7] / 4200, k[8] * 0.0017, 1 / 13, 1.0);
    S.uSkyP.value.w = L.night;
    const t = [0, 0, 0]; this.atmo.trans(0.1, L.sun.y, t); this.skyU.uSunDisc.value.set(t[0] * 6, t[1] * 6, t[2] * 5.6); this.skyU.uStar.value = L.night; this.skyU.uRed.value = L.redK || 0;
    S.uGlow.value = 3.4 / Math.pow(k[1], 0.72); const u = this.final.uniforms; u.uG0.value.set(k[1], k[2], k[6], k[0] * (this.expo || 1)); u.uG1.value.set(k[3], k[4], k[5], 0.16);
    if (full) { this.atmo.update(0, this.drift.x, this.drift.y, true); }
  }
  camera(pos, quat, fov, near = 0.16) {
    const c = this.cam; c.position.copy(pos); c.quaternion.copy(quat); if ((fov && c.fov !== fov) || c.near !== near) { c.fov = fov || c.fov; c.near = near; c.updateProjectionMatrix(); if (this.fx) this.fx.uNF.value.x = near; }
    c.updateMatrixWorld(); this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.ivp.copy(this.vp).invert(); this.frustum.setFromProjectionMatrix(this.vp);
    this.S.uCam.value.copy(pos);
  }
  render(world, dt, gal = null) {
    const r = this.r, S = this.S, A = this.atmo; r.info.reset(); this.frame++;
    // nuages : dérive du vent, un morceau de ciel recalculé par image
    this.drift.x += dt * 0.0125; this.drift.y += dt * 0.0045;
    A.update(1, this.drift.x, this.drift.y); const pd = A.panoDrift[A.cur];
    S.uSky.value = A.texture; S.uSkyP.value.set(this.drift.x - pd.x, this.drift.y - pd.y, Math.log2(A.size), S.uSkyP.value.w); S.uCloudP.value.set(this.drift.x, this.drift.y, 1 / 12.8, 0.72);
    world?.before?.(this);
    this.cam.getWorldDirection(this.fwd);
    if (gal) { S.uCloudP.value.w = 0; const sh = this.shadows, R0 = sh.R.slice(), u = S.uShR.value.clone(), k = gal.radius * 1.5; for (let i = 0; i < R0.length; i++) sh.R[i] = k; S.uShR.value.set(k, k, k, k); sh.ready = false; sh.update(r, gal.shadow, this.v3.copy(gal.at).setY(gal.at.y + gal.cy), this.v0, this.light.dir); this._restore = () => { sh.R = R0; S.uShR.value.copy(u); sh.ready = false; }; }
    else this.shadows.update(r, this.shadow, this.cam.position, this.fwd, this.light.dir, this.dyn?.sh || 1);
    const F = this.fx; let vp = this.vp; if (F) { F.begin(this.cam); vp = F.jitter(this.vp); this.ivp.copy(vp).invert(); } S.uVP.value = vp;
    r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); r.clear(true, true, false);
    r.render(gal ? gal.opaque : this.opaque, this.cam); r.render(this.skyScene, this.cam); if (F) { F.mid(this.rt, gal); r.setRenderTarget(this.rt); } if (!gal) r.render(this.water, this.cam);
    if (F) { const o = F.end(this.rt, this.vp, this.final.uniforms.uG0.value.w, gal); this.final.uniforms.tC.value = o.color; this.final.uniforms.tB.value = o.bloom; S.uVP.value = this.vp; }
    this.final.uniforms.uT.value = this.frame % 64; r.setRenderTarget(null); this.quad.draw(r, this.final); this._restore?.(); this._restore = null;
  }
  // réglage dynamique : post-traitement et ombres moins fréquentes
  dynamic(d) { this.dyn = d; }
  dispose() { this.lib?.dispose(); this.noise?.dispose(); this.atmo?.dispose(); this.shadows?.dispose(); this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.final?.dispose(); this.sky?.material.dispose(); this.sky?.geometry.dispose(); this.quad.dispose(); this.fx?.dispose(); this.shafts?.dispose(); const l = this.r.getContext().getExtension('WEBGL_lose_context'); this.r.dispose(); l?.loseContext(); }
}
