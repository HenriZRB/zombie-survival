// Ombres du soleil et de la lune : 1 carte sur téléphone, 4 cascades dans un atlas sur PC Ultra.
import * as THREE from 'three';

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export class Shadows {
  constructor(q, S) {
    const c = q.shadow; this.n = c.cascades; this.size = c.size; this.S = S;
    const W = this.n > 1 ? c.size * 2 : c.size, H = this.n > 2 ? c.size * 2 : c.size;
    const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
    this.rt = new THREE.WebGLRenderTarget(W, H, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: dt });
    this.R = this.n === 1 ? [c.radius] : this.n === 2 ? [c.radius * 0.22, c.radius] : [c.radius * 0.05, c.radius * 0.17, c.radius * 0.46, c.radius];
    this.vp = Array.from({ length: 4 }, () => new THREE.Matrix4()); this.center = new THREE.Vector3();
    S.uSh.value = dt; S.uShP.value.set(c.size, W, this.n, 0); S.uShR.value.set(this.R[0], this.R[1] || 0, this.R[2] || 0, this.R[3] || this.R[this.n - 1]);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.view = new THREE.Matrix4(); this.proj = new THREE.Matrix4(); this.frame = 0;
    this.v = new THREE.Vector3(); this.up = new THREE.Vector3(); this.o = new THREE.Vector3(); this.dummy = new THREE.PerspectiveCamera();
    this.dir = new THREE.Vector3(0, 1, 0);
  }
  // cascades à refaire cette image : les lointaines moins souvent
  due(c, f) { return this.n === 1 ? true : c < 2 || (f + c) % (c === 2 ? 2 : 4) === 0; }
  update(r, scene, camPos, fwd, dir, every = 1) {
    this.frame++; if (this.n === 1 && this.frame % every !== 0 && this.ready) return;
    const S = this.S, prevVP = S.uVP.value, prev = r.getRenderTarget(); this.dir.copy(dir);
    for (let c = 0; c < this.n; c++) {
      if (this.ready && !this.due(c, this.frame)) continue;
      const R = this.R[c], ce = this.v.copy(camPos); if (this.n === 1) ce.addScaledVector(fwd, R * 0.42);
      if (c === 0) { S.uShC.value.copy(ce); }
      this.up.set(0, 0, 1); if (Math.abs(dir.z) > 0.96) this.up.set(1, 0, 0);
      this.view.lookAt(this.dir, this.o.set(0, 0, 0), this.up).invert();  // vers l'espace lumière
      const p = ce.clone().applyMatrix4(this.view), tx = 2 * R / this.size; p.x = Math.round(p.x / tx) * tx; p.y = Math.round(p.y / tx) * tx;
      const back = Math.min(420, R * 2.2 + 60), front = R + 40;
      this.proj.makeOrthographic(p.x - R, p.x + R, p.y + R, p.y - R, -(p.z + back), -(p.z - front), THREE.WebGLCoordinateSystem);
      const m = this.vp[c].multiplyMatrices(this.proj, this.view); S.uShM.value[c].multiplyMatrices(BIAS, m); S.uVP.value = m;
      S.uShCas.value = c; this.cascadeCenter = ce; this.cascadeR = R;
      const s = this.size; this.rt.viewport.set((c & 1) * s, (c >> 1) * s, s, s); this.rt.scissor.copy(this.rt.viewport); this.rt.scissorTest = true;
      r.setRenderTarget(this.rt); r.clear(false, true, false); this.onCascade?.(c, ce, R); r.render(scene, this.dummy);
    }
    this.ready = true; S.uVP.value = prevVP; r.setRenderTarget(prev);
  }
  dispose() { this.rt.depthTexture.dispose(); this.rt.dispose(); }
}
