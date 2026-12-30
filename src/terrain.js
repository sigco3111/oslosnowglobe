// Ground shape: fjord in front (south), city in the middle, forested hills behind (north).
import * as THREE from 'three';
import { smooth, mix, canvas, tex, surf } from './kit.js';
import { LENS, lensU } from './refract.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

import { R, G } from './size.js'; export { R, G };
const n2 = (x, z) => Math.sin(x * 1.7 + 1.3 * Math.sin(z * 1.1)) * .5 + Math.sin(z * 2.3 + x * .9) * .3 + Math.sin(x * 4.1 - z * 3.3) * .2;
export const shore = x => 1.55 + .1 * Math.sin(x * 2.1 + .5) + 1.05 * Math.exp(-(((x - .1) / .62) ** 4)) - .35 * smooth(-2.6, -4, x);

// Holmenkollen runs along a line from the tower (s = 0) to the outrun.
export const JUMP = { x: 2.15, z: -3.05, dx: -.988, dz: .155, lip: 1.3, end: 3.75 };
export const jumpDeck = s => { const t = s / JUMP.lip; return 1.52 + 1.3 * Math.pow(1 - t, 1.75); };
export const jumpHill = s => s < JUMP.lip ? mix(.95, 1.36, smooth(0, JUMP.lip, s)) : mix(1.36, .5, smooth(JUMP.lip - .1, 2.95, s));
export const jumpAt = (s, w = 0) => [JUMP.x + JUMP.dx * s - JUMP.dz * w, JUMP.z + JUMP.dz * s + JUMP.dx * w];

export function height(x, z) {
  const land = smooth(-.03, .07, shore(x) - z);
  let h = mix(-.12, .1, land);
  h += smooth(1.75, 3.7, -z + .12 * Math.sin(x * 1.6)) * (1.02 + .3 * n2(x, z)) * smooth(4.9, 3.2, Math.abs(x));
  h += .24 * smooth(1.35, .75, Math.hypot((x + 2.55) * .95, (z + 1.3) * 1.35));      // palace hill
  h += .3 * smooth(.85, .5, Math.hypot((x - .1) * 1.05, (z - 1.95) * 1.15)) * land;  // Akershus rock
  const px = x - JUMP.x, pz = z - JUMP.z, s = px * JUMP.dx + pz * JUMP.dz, w = Math.abs(-px * JUMP.dz + pz * JUMP.dx);
  const m = smooth(.62, .24, w) * smooth(-.5, .1, s) * smooth(JUMP.end + .4, JUMP.end - .3, s);
  return mix(h, jumpHill(Math.max(0, s)), m);
}

export const tramCurve = new THREE.CatmullRomCurve3([
  [-2.75, 1.1], [-1.6, 1.24], [-.6, 1.08], [.35, .82], [1.0, .3], [1.9, 0], [2.85, -.1], [3.2, -.62], [2.55, -1.2], [1.4, -1.5], [.3, -1.32], [-.7, -.85], [-1.9, -.5], [-2.95, -.38], [-3.4, .3],
].map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
tramCurve.arcLengthDivisions = 600;
export const tramPts = tramCurve.getSpacedPoints(400);
export const tramDist = (x, z) => { let m = 9; for (const p of tramPts) m = Math.min(m, Math.hypot(p.x - x, p.z - z)); return m; };

export function buildTerrain(lamps) {
  const NR = 210, NA = 420, pos = [], uv = [], idx = [], col = [];
  const bump = (x, z) => .5 * Math.sin(x * 23 + 2 * Math.sin(z * 9)) * Math.cos(z * 19 + x * 7) + .5 * Math.sin(x * 47 + z * 31 + 2 * Math.sin(x * 13));
  for (let a = 0; a <= NA; a++) {
    const c = Math.cos(a / NA * Math.PI * 2), s = Math.sin(a / NA * Math.PI * 2); let re = 4.3;
    for (let k = 0; k < 12; k++) re = Math.sqrt(Math.max(1, (R * .987) ** 2 - (G + height(c * re, s * re)) ** 2));
    for (let i = 0; i <= NR; i++) {
      const r = i / NR * re, x = c * r, z = s * r; const y = height(x, z), g = Math.hypot(height(x + .03, z) - y, height(x, z + .03) - y) / .03, rock = smooth(.95, 1.9, g + .3 * bump(x * 2, z * 2)), sn = 1 - rock; pos.push(x, y + bump(x, z) * mix(.02, .006, sn) * smooth(0, .06, y), z); col.push(mix(.17, 1, sn), mix(.155, 1, sn), mix(.145, 1, sn)); uv.push((x + 5) / 10, 1 - (z + 5) / 10);
      if (a < NA && i < NR) { const q = a * (NR + 1) + i; idx.push(q, q + NR + 2, q + 1, q, q + NR + 1, q + NR + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const S = 2048, P = v => (v + 5) / 10 * S;
  const line = (c, w, col) => { c.strokeStyle = col; c.lineWidth = w * S / 10; c.lineJoin = 'round'; c.beginPath(); tramPts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](P(p.x), P(p.z))); c.closePath(); c.stroke(); };
  const map = canvas(S, S, c => {
    c.fillStyle = '#eef2f7'; c.fillRect(0, 0, S, S);
    c.filter = 'blur(14px)'; c.fillStyle = '#d3d8df';
    c.beginPath(); c.ellipse(P(-.1), P(.05), 3.2 / 10 * S, 1.25 / 10 * S, 0, 0, 7); c.fill();
    c.filter = 'none';
    // Dye lines on the landing hill. They adhere to the same curved surface as the skis.
    for (let metres = 80; metres <= 150; metres += 5) {
      const at = 1.6 + metres / 144 * 1.35;
      const radius = metres % 10 === 0 ? .24 : .19;
      c.strokeStyle = metres === 120 ? '#c0404c' : '#628cb6';
      c.lineWidth = metres === 120 ? 3.6 : 1.75;
      for (const side of [-1, 1]) {
        const left = jumpAt(at, side * (metres === 120 ? 0 : .11));
        const right = jumpAt(at, side * radius);
        c.beginPath();
        c.moveTo(P(left[0]), P(left[1]));
        c.lineTo(P(right[0]), P(right[1]));
        c.stroke();
      }
    }
    c.filter = 'blur(3px)'; line(c, .23, '#9a9ea6'); line(c, .16, '#55534f'); c.filter = 'none';
    for (const o of [-.032, .032]) { c.strokeStyle = '#c9d4e4'; c.lineWidth = 1.6; c.beginPath(); tramPts.forEach((p, i) => { const q = tramPts[(i + 1) % tramPts.length], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; c[i ? 'lineTo' : 'moveTo'](P(p.x - (q.z - p.z) / l * o), P(p.z + (q.x - p.x) / l * o)); }); c.stroke(); }
  });
  const glow = canvas(S, S, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, S, S); c.globalCompositeOperation = 'lighter';
    for (const [x, z, r, a, col = '255,160,75'] of lamps) { const q = c.createRadialGradient(P(x), P(z), 0, P(x), P(z), r / 10 * S); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.35, `rgba(${col},${a * .35})`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(P(x - r), P(z - r), 2 * r / 10 * S, 2 * r / 10 * S); }
  });
  const nm = surf.snow.normalMap.clone(), rm = surf.snow.roughnessMap.clone(); nm.repeat.set(12, 12); rm.repeat.set(12, 12); nm.needsUpdate = rm.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex(map), vertexColors: true, normalMap: nm, normalScale: new THREE.Vector2(.9, .9), roughnessMap: rm, roughness: 1, emissiveMap: tex(glow), emissive: 0xffffff }); mat.userData.glow = .55;
  const contact = new THREE.Vector3(0, 0, 0);
  const headlamps = [new THREE.Vector4(), new THREE.Vector4()];
  mat.onBeforeCompile = shader => {
    shader.uniforms.skierContact = { value: contact };
    shader.uniforms.headlamps = { value: headlamps };
    shader.fragmentShader = 'uniform vec3 skierContact; uniform vec4 headlamps[2];\n' + shader.fragmentShader
      .replace('#include <opaque_fragment>', `
        vec2 snowPoint = (vMapUv - .5) * vec2(10., -10.);
        for (int i = 0; i < 2; i++) {
          vec4 lamp = headlamps[i];
          vec2 road = snowPoint - lamp.xy;
          float along = dot(road, lamp.zw);
          float sideways = dot(road, vec2(lamp.w,-lamp.z));
          float width = .05 + .30 * max(0.,along);
          float beam = smoothstep(.03,.22,along) * (1. - smoothstep(.32,.91,along));
          outgoingLight += vec3(.105,.094,.064) * beam * exp(-2.4*sideways*sideways/(width*width));
        }
        vec2 delta = snowPoint - skierContact.xy;
        vec2 uvSki = vec2(dot(delta, vec2(-.988, .155)), dot(delta, vec2(-.155,-.988)));
        uvSki *= vec2(7.1, 25.);
        outgoingLight *= 1. - skierContact.z * exp(-dot(uvSki, uvSki));
        #include <opaque_fragment>`);
  };
  const m = new THREE.Mesh(g, mat); m.userData.contact = contact; m.userData.headlamps = headlamps; m.receiveShadow = m.castShadow = true; return m;
}

export function buildWater(compact) {
  const w = new Reflector(new THREE.RingGeometry(.001, 4.47, 160, 40), {
    textureWidth: compact ? 512 : 1024, textureHeight: compact ? 512 : 1024, multisample: compact ? 0 : 4,
    shader: {
      name: '피오르',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: { value: 0 }, deep: { value: new THREE.Color() }, lensC: { value: null }, lensK: { value: 0 } },
      vertexShader: LENS + `uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 p; varying vec3 vW;
        void main(){ p = vec2(position.x,-position.y); vUv = textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(apparent(vW),1.); }`,
      fragmentShader: `uniform float lensK; uniform sampler2D tDiffuse; uniform float uT; uniform vec3 deep; varying vec4 vUv; varying vec2 p; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){
          vec2 q=p*9.; float e=.06;
          float a=n(q+uT*.35)+n(q*2.3-uT*.5)*.5, ax=n(q+vec2(e,0)+uT*.35)+n((q+vec2(e,0))*2.3-uT*.5)*.5, az=n(q+vec2(0,e)+uT*.35)+n((q+vec2(0,e))*2.3-uT*.5)*.5;
          vec2 g=vec2(ax-a,az-a)/e;
          vec3 V=normalize(cameraPosition-vW); float F=.03+.97*pow(1.-max(V.y,0.),4.);
          vec4 uv=vUv; uv.xy+=g*vec2(.006,.014)*uv.w;
          vec3 col=mix(deep,texture2DProj(tDiffuse,uv).rgb,clamp(F*1.5,0.,.95));
          gl_FragColor=vec4(col,lensK>0.?0.:1.);
        }`,
    },
  });
  w.rotation.x = -Math.PI / 2; Object.assign(w.material.uniforms, lensU);
  const mirror = w.onBeforeRender; let n = 0; w.onBeforeRender = (...a) => { if (n++ % 2) return; const k = lensU.lensK.value; lensU.lensK.value = 0; mirror.apply(w, a); lensU.lensK.value = k; }; // the reflection itself is taken without the lens
  return w;
}

// Broken fjord ice: Voronoi plates with a snowy top, and an open channel where the ferry runs.
export function icePlates(rnd) {
  const pts = []; for (let i = 0; i < 4000 && pts.length < 420; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 4.6, p = [Math.cos(a) * r, Math.sin(a) * r]; if (p[1] > .6 && pts.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > .115)) pts.push(p); }
  const out = []; for (const c of pts) {
    const rc = Math.hypot(...c), open = smooth(.38, .2, Math.abs(rc - 3.42)) * smooth(1.9, 2.2, c[1]); if (rc > 4.15 || shore(c[0]) - c[1] > .05 || rnd() < open * 1.4 || rnd() < .22 + .3 * smooth(2, 4, c[1]) || (Math.abs(c[0] - 2.1) < 1.15 && c[1] < 3.0) || Math.hypot(c[0] - 1, c[1] - 3.05) < .22) continue;
    let poly = [[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]]; for (const q of pts) { if (q === c) continue; const nx = q[0] - c[0], nz = q[1] - c[1], L = Math.hypot(nx, nz); if (L > .8) continue; const k = L / 2 - .007 - .012 * rnd(), n = [nx / L, nz / L], o = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = a[0] * n[0] + a[1] * n[1] - k, db = b[0] * n[0] + b[1] * n[1] - k; if (da <= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); poly = o; if (poly.length < 3) break; }
    if (poly.length < 3) continue; out.push({ c, poly: poly.reverse().map(p => [p[0] + (rnd() - .5) * .008, p[1] + (rnd() - .5) * .008]) });
  } return out;
}
