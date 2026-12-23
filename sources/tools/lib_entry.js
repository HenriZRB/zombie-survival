// planche contact des matières
import * as THREE from 'three';
import { Library, LIB, FullQuad } from '../src/render/library.js';
import { HEAD, FULL_VS } from '../src/render/glsl.js';
(async () => {
  const size = 512, r = new THREE.WebGLRenderer({ antialias: false }); r.setSize(1400, 800); document.body.style.margin = 0; document.body.append(r.domElement); r.debug.checkShaderErrors = true; r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const lib = new Library(r, size, 4); const t0 = performance.now(); await lib.build(async (l, f) => { const p = new Uint8Array(4); r.readRenderTargetPixels; console.log(l, f.toFixed(2), (performance.now() - t0).toFixed(0)); });
  const q = new FullQuad();
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HEAD + FULL_VS, depthTest: false, uniforms: { A: { value: lib.A.texture }, B: { value: lib.B.texture }, mode: { value: 0 }, first: { value: 0 }, grid: { value: new THREE.Vector2(7, 4) }, rep: { value: 1 } }, fragmentShader: HEAD + `uniform sampler2DArray A,B; uniform int mode,first; uniform vec2 grid; uniform float rep; in vec2 vUv; out vec4 o; void main(){ vec2 g=vec2(vUv.x,1.-vUv.y)*grid; ivec2 c=ivec2(g); int id=first+c.y*int(grid.x)+c.x; vec2 uv=fract(g); uv.y=1.-uv.y; uv*=rep; if(id>=${LIB.length}){o=vec4(0,0,0,1);return;} vec4 a=texture(A,vec3(uv,id)), b=texture(B,vec3(uv,id)); vec3 n=vec3(b.xy*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); vec3 L=normalize(vec3(-.55,.6,.62)); vec3 H=normalize(L+vec3(0,0,1)); float nl=max(0.,dot(n,L)); float al=b.z*b.z; float D=al*al/pow(pow(max(0.,dot(n,H)),2.)*(al*al-1.)+1.,2.); vec3 c0=a.rgb*a.rgb*(nl*2.3+.45*b.w)+.04*D*nl*.5; o=vec4(sqrt(c0/(1.+c0*.35)),1.); if(mode==1) o=vec4(vec3(a.a),1.); if(mode==2) o=vec4(b.xy,1.,1.); }` });
  window.__rz = { ready: true, draw: (mode, first, gx, gy, rep) => { mat.uniforms.mode.value = mode; mat.uniforms.first.value = first; mat.uniforms.grid.value.set(gx, gy); mat.uniforms.rep.value = rep; r.setRenderTarget(null); q.draw(r, mat); return r.domElement.toDataURL('image/jpeg', 0.9); } };
})();
