import { createRequire } from 'module';
const require = createRequire('/opt/npm-tools/node_modules/');
const { chromium } = require('playwright');
const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome', args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'] });
const p = await b.newPage({ viewport:{width:1280,height:720} });
p.on('console', m=>console.log('LOG', m.text()));
await p.setContent('<canvas id=c width=1280 height=720></canvas>');
const r = await p.evaluate(()=>{
  const gl = document.getElementById('c').getContext('webgl2');
  if(!gl) return 'no webgl2';
  const out = {};
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  out.r = dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
  out.ext = gl.getSupportedExtensions();
  out.maxVU = gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS);
  out.maxVTex = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS);
  const vs = `#version 300 es
  void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1);} `;
  const fs = `#version 300 es
  precision highp float; out vec4 o; 
  uvec2 pcg(uvec2 v){ v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; return v;}
  float h(vec2 p){ return float(pcg(uvec2(ivec2(p))).x)/4294967295.; }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} 
  void main(){ float s=0.; vec2 p=gl_FragCoord.xy*.01; for(int i=0;i<32;i++){ s+=n(p); p=p*1.3+3.1; } o=vec4(vec3(s/32.),1);} `;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x); if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(x)); return x;};
  const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const t0=performance.now(); gl.drawArrays(gl.TRIANGLES,0,3); const px=new Uint8Array(4); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); out.t=performance.now()-t0;
  const t1=performance.now(); gl.drawArrays(gl.TRIANGLES,0,3); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); out.t2=performance.now()-t1;
  return out;
});
console.log(JSON.stringify(r,null,1));
await b.close();
