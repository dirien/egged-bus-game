// The anime look: hard-stepped light, ink outlines, and a halftone cut-out so buildings never hide the bus.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
export const shared = { uBus: { value: new THREE.Vector3() }, uCut: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 } };
const steps = new THREE.DataTexture(new Uint8Array([105, 175, 255]), 3, 1, THREE.RedFormat); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
const CUT = `if(uCut>.5){float d=distance(gl_FragCoord.xy,uBus.xy)/uPx;if(vDepth<uBus.z-7.){vec2 g=fract(gl_FragCoord.xy/uPx/9.)-.5;if(length(g)<(1.-smoothstep(60.,190.,d))*.95)discard;}}`;
export function toon({ cut = false, windows = false, side = THREE.FrontSide, vertexColors = true, color = 0xffffff } = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: steps, vertexColors, side, color });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared); s.uniforms.uCut = { value: cut ? 1 : 0 };
    s.vertexShader = "varying float vDepth;varying vec3 vWP;varying vec3 vWN;" + (windows ? "attribute float aTop;varying float vTop;" : "") + "\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>\nvDepth=-mvPosition.z;vWP=position;vWN=normal;${windows ? "vTop=aTop;" : ""}`);
    s.fragmentShader = "uniform vec3 uBus;uniform float uCut,uPx;varying float vDepth;varying vec3 vWP;varying vec3 vWN;" + (windows ? "varying float vTop;float h1(float n){return fract(sin(n*91.7)*43758.5);}" : "") + "\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${CUT}\n` + (windows ? `
      if(abs(vWN.y)<.5){vec2 t=normalize(vec2(-vWN.z,vWN.x));float u=dot(vWP.xz,t);float y=vWP.y;float f=fract(y/3.4);float c=fract(u/3.3);float fl=floor(y/3.4);
        if(y<3.4){float s=floor(u/6.);vec3 shop=.5+.5*cos(6.28*(h1(s)+vec3(0.,.33,.67)));if(y>2.5)diffuseColor.rgb=mod(floor(u/.7),2.)<1.?shop:vec3(1.);else if(fract(u/6.)>.08&&y>.4)diffuseColor.rgb=mix(vec3(.05,.12,.3),vec3(.35,.7,1.),step(.62,fract((u+y)/3.)));}
        else if(y<vTop-.9){if(f>.34&&f<.8&&c>.14&&c<.86){vec3 g=vec3(.07,.2,.48);g=mix(g,vec3(.45,.8,1.),step(.68,fract((u*1.2+y)/3.3)));if(h1(fl*7.+floor(u/3.3))>.82)g=vec3(1.,.82,.35);diffuseColor.rgb=abs(c-.5)<.02?vec3(.03):g;}
          else if(f<.07)diffuseColor.rgb*=.45;}
        else if(y<vTop-.72)diffuseColor.rgb*=.35;
      }else if(vWN.y>.5){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.80,.66),.62);vec2 rt=fract(vWP.xz/2.4);if(min(rt.x,rt.y)<.035)diffuseColor.rgb*=.86;}` : ""));
  };
  m.customProgramCacheKey = () => `toon${cut}${windows}`; return m;
}
const inkCache = new Map();
export function ink(thick = 1, cut = false) {
  const k = thick + "|" + cut; if (inkCache.has(k)) return inkCache.get(k);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...shared, uCut: { value: cut ? 1 : 0 }, uT: { value: thick } },
    vertexShader: `uniform float uT;varying float vDepth;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
      #endif
      vec4 mv=modelViewMatrix*p;vec3 v=normalize(normalMatrix*n);mv.xyz+=v*uT*clamp(-mv.z*.0014,.02,.3);vDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uBus;uniform float uCut,uPx;varying float vDepth;void main(){${CUT}gl_FragColor=vec4(.035,.03,.09,1.);}` });
  inkCache.set(k, m); return m;
}
/** Smooth normals so the outline shell has no gaps at hard edges. */
export function shell(geo) { const g = new THREE.BufferGeometry(); g.setAttribute("position", geo.attributes.position.clone()); if (geo.index) g.setIndex(geo.index.clone()); const m = mergeVertices(g, 0.01); m.computeVertexNormals(); return m; }
/** Flatten a loaded asset into one geometry with vertex colours. */
export function flatten(root, skip = () => false) {
  root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), parts = [];
  root.traverse((o) => { if (!o.isMesh || skip(o)) return; let g = o.geometry.clone(); g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) o.material.color.toArray(c, i * 3); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); parts.push(g); });
  return mergeGeometries(parts);
}
