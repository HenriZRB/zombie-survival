import * as THREE from 'three';
import { FloraTextures } from '../src/render/floratex.js';
import { FullQuad } from '../src/render/library.js';
import { HEAD, FULL_VS } from '../src/render/glsl.js';
(async () => {
  const r = new THREE.WebGLRenderer(); r.setSize(1440, 1440); document.body.style.margin = 0; document.body.append(r.domElement); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const f = new FloraTextures(r, 512, 4); const t0 = performance.now(); await f.build(); console.log('flora', performance.now() - t0 | 0);
  const q = new FullQuad(), m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HEAD + FULL_VS, depthTest: false, uniforms: { A: { value: f.A.texture }, B: { value: f.B.texture } }, fragmentShader: HEAD + `uniform sampler2DArray A,B; in vec2 vUv; out vec4 o; void main(){ vec2 g=vec2(vUv.x,1.-vUv.y)*4.; ivec2 c=ivec2(g); int id=c.y*4+c.x; vec2 uv=fract(g); uv.y=1.-uv.y; vec4 a=texture(A,vec3(uv,id)), b=texture(B,vec3(uv,id)); vec3 n=vec3(b.xy*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); float nl=max(0.,dot(n,normalize(vec3(-.5,.6,.65)))); vec3 k=a.rgb*a.rgb*(nl*2.2+.5)*b.w; k=mix(vec3(.55,.6,.66),k,a.a); o=vec4(sqrt(k/(1.+k*.3)),1.); }` });
  window.__rz = { ready: true, draw() { r.setRenderTarget(null); q.draw(r, m); return r.domElement.toDataURL('image/jpeg', 0.9); } };
})();
