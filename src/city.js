// The city: landmarks, filler streets, trees, people and everything that moves.
import * as THREE from 'three';
import { box, cyl, bld, gable, hip, prism, cap, mesh, mats, bake, at, group, rnd, pick, decorate, mix, smooth, canvas, tex } from './kit.js';
import { spruce } from './trees.js';
import { rosePath } from './rose.js';
import { buildJump } from './skier.js';
import { makeTrams, decorateRoute } from './tram.js';
import { height, shore, tramDist, JUMP, jumpAt, jumpDeck, buildTerrain, buildWater, icePlates } from './terrain.js';

const lamps = []; // [x, z, radius, strength, rgb] warm pools of light painted onto the snow
const ball = (r, col, x, y, z, mat = mats.plain, n = 14) => mesh(new THREE.SphereGeometry(r, n, n), col, mat, x, y, z);
const cone = (r, h, col, x, y, z, seg = 4, mat = mats.plain) => mesh(new THREE.ConeGeometry(r, h, seg).rotateY(Math.PI / seg).translate(0, h / 2, 0).toNonIndexed(), col, mat, x, y, z);

function cityHall() {
  const g = group(), brick = '#8f4a36', dark = '#74392a', stone = '#b9aa98';
  g.add(box(1.72, .05, .86, stone, 0, 0, .02));
  g.add(bld(.86, .72, .5, brick, 'slit', 0, .05, .04, .12), box(.9, .03, .54, dark, 0, .77, .04));
  for (const s of [-1, 1]) {
    g.add(bld(.42, 1.72 + (s > 0 ? .07 : 0), .46, brick, 'slit', s * .56, .05, -.08, .14));
    const top = 1.77 + (s > 0 ? .07 : 0);
    g.add(box(.45, .04, .49, dark, s * .56, top, -.08), box(.3, .05, .34, dark, s * .56, top + .04, -.08));
    for (const k of [-1, 1]) g.add(box(.025, 1.72, .02, dark, s * .56 + k * .2, .05, .155));
    g.add(bld(.34, .36, .34, brick, 'slit', s * .72, .05, .24, .12));
  }
  for (let i = -3; i <= 3; i++) g.add(box(.05, .46, .03, dark, i * .115, .05, .3));
  g.add(box(.5, .14, .05, stone, 0, .05, .32), box(.12, .1, .02, '#fff', 0, .05, .345, mats.glowWarm));
  for (let i = 0; i < 6; i++) g.add(box(.03, .06, .03, '#6d7d72', -.5 + i * .2, 0, .52), ball(.018, '#6d7d72', -.5 + i * .2, .08, .52));
  return g;
}

function opera() {
  const g = group(), m = '#eef0f0', M = mats.smooth;
  const flat = (p, y) => p.map(([x, , z]) => [x, y, z]);
  const slab = (p, y = -.14, mat = M) => prism(p, flat(p, y), m, mat, 0, .010);
  g.add(slab([[-1.0, -.03, 1.0], [.5, -.03, 1.08], [.82, .15, .2], [-.95, .15, .2]]));                 // marble beach
  g.add(slab([[.5, -.03, 1.08], [.86, -.03, .86], [1.06, .62, -.62], [.74, .62, -.62]]));               // right ramp
  g.add(slab([[-1.0, -.03, 1.0], [-.74, .06, .62], [-.82, .52, -.62], [-1.08, .52, -.62]]));            // left ramp
  g.add(prism([[-.7, .5, .1], [.66, .64, .12], [.74, .6, -.6], [-.84, .5, -.6]], [[-.62, .1, .06], [.58, .1, .06], [.74, .1, -.6], [-.84, .1, -.6]], '#ffffff', mats.foyer, .9));
  const roof = [[-.84, .55, .27], [.76, .72, .3], [1.04, .66, -.66], [-1.06, .55, -.66]];
  g.add(prism(roof, roof.map(([x, y, z]) => [x * .985, y - .045, z * .985]), m, M, 0, .014));
  g.add(prism([[-.3, 1.02, -.08], [.36, 1.02, -.08], [.36, 1.02, -.5], [-.3, 1.02, -.5]], [[-.3, .5, -.08], [.36, .5, -.08], [.36, .5, -.5], [-.3, .5, -.5]], '#dfe3e6', M, 0, .016));
  for (let i = 0; i < 9; i++) g.add(box(.012, .4, .012, '#d8dde0', -.27 + i * .075, .6, -.076));
  for (let i = 0; i < 15; i++) g.add(box(.012, mix(.42, .54, i / 14), .012, '#e6eaec', mix(-.62, .6, i / 14), .13, .1));
  g.add(box(1.12, .035, .012, '#fff', -.01, .15, .085, mats.glowWarm));
  g.add(box(1.8, .45, .2, '#cfd4d6', 0, 0, -.72));
  return g;
}

function akershus() {
  const g = group(), wall = '#b9a88f', w2 = '#a89579', cop = '#5f8f7e', slate = '#4b4f59';
  const ring = [[-.52, .42], [.42, .5], [.56, -.1], [.4, -.46], [-.44, -.46]];
  ring.forEach(([x, z], i) => { const [X, Z] = ring[(i + 1) % 5], L = Math.hypot(X - x, Z - z);
    g.add(bld(L + .05, .2, .06, w2, 'stone', (x + X) / 2, -.06, (z + Z) / 2, .1, -Math.atan2(Z - z, X - x)));
    for (let k = 0; k < L / .07; k++) { const t = (k + .5) / (L / .07); g.add(box(.035, .035, .07, w2, mix(x, X, t), .14, mix(z, Z, t), mats.plain, -Math.atan2(Z - z, X - x))); }
    { const t = new THREE.CylinderGeometry(.075, .085, .27, 24).translate(0, .135, 0), q = t.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * .5, q.getY(i) * .32); g.add(mesh(t, wall, mats.stone, x, -.06, z)); } g.add( cone(.1, .13, slate, x, .21, z, 18)); });
  g.add(bld(.72, .36, .22, wall, 'castle', 0, 0, -.2, .11), gable(.28, .2, .74, slate, 0, .36, -.2, Math.PI / 2));
  g.add(bld(.2, .32, .5, wall, 'castle', -.3, 0, .06, .11), gable(.26, .18, .52, slate, -.3, .32, .06));
  g.add(bld(.2, .28, .4, wall, 'castle', .3, 0, .06, .11), gable(.26, .16, .42, slate, .3, .28, .06));
  for (const [x, z, h] of [[-.16, -.06, .68], [.2, -.08, .58]]) g.add(bld(.17, h, .17, wall, 'castle', x, 0, z, .11), hip(.2, .07, .2, cop, x, h, z, mats.copper), cyl(.05, .05, .07, wall, x, h + .06, z, mats.plain, 8), cone(.07, .24, cop, x, h + .13, z, 16, mats.copper), ball(.012, '#d9b24a', x, h + .38, z, mats.metal));
  const slit = (x, y, z, ry = 0, h = .04) => g.add(box(.009, h, .012, '#15130f', x, y, z, mats.leaf, ry)), brick = '#8a5140', dark = '#2a2018';
  // gatehouse, portcullis and bridge in the seaward wall
  const G = at(group(bld(.19, .29, .14, wall, 'stone', 0, -.06, 0, .1), hip(.23, .10, .18, slate, 0, .23, 0), box(.084, .10, .012, dark, 0, -.03, .068, mats.leaf), mesh(new THREE.CylinderGeometry(.042, .042, .012, 20).rotateX(Math.PI / 2), dark, mats.leaf, 0, .07, .068), box(.06, .085, .004, '#fff', 0, -.028, .0745, mats.glowWarm),
    ...[-2, -1, 0, 1, 2].map(k => box(.0035, .13, .005, '#1a1a1c', k * .015, -.03, .079, mats.metal)), ...[0, 1, 2].map(k => box(.078, .0035, .005, '#1a1a1c', 0, .0 + k * .035, .079, mats.metal)),
    box(.11, .02, .17, '#6d4c33', 0, -.055, .15), ...[-1, 1].flatMap(k => [box(.007, .03, .17, '#4b3423', k * .052, -.035, .15), cyl(.002, .002, .15, '#33343a', k * .052, 0, .085, mats.metal, 6), box(.02, .032, .008, '#fff', k * .062, .14, .071, mats.glowWarm), ball(.009, '#fff', k * .073, .055, .082, mats.glowWarm, 8)])), -.05, 0, .47, -.085); g.add(G);
  // great hall: dormers, chimneys, eaves; crow-stepped gables on both wings
  for (const x of [-.2, 0, .2]) g.add(at(group(box(.062, .075, .07, wall), box(.03, .036, .004, '#fff', 0, .025, .036, mats.glowWarm), gable(.08, .04, .085, slate, 0, .075, 0)), x + .03, .40, -.105));
  for (const [x, y, z] of [[-.27, .5, -.24], [.08, .5, -.27], [.31, .5, -.2], [-.3, .44, .02], [.3, .38, -.02]]) g.add(box(.034, .11, .03, brick, x, y, z), box(.042, .012, .038, '#b7a78f', x, y + .1, z));
  for (const [x, z, y, w] of [[-.3, .315, .32, .24], [.3, .265, .28, .24]]) for (let k = 0; k < 5; k++) g.add(box(w - k * .048, .042, .022, wall, x, y + k * .038 - .004, z));
  for (const [x, z, y] of [[-.3, .327, .355], [.3, .277, .315]]) g.add(mesh(new THREE.CylinderGeometry(.014, .014, .004, 16).rotateX(Math.PI / 2), '#fff', mats.glowWarm, x, y + .02, z));
  g.add(box(.74, .012, .24, w2, 0, .345, -.2), box(.215, .012, .515, w2, -.3, .305, .06), box(.215, .012, .415, w2, .3, .265, .06));
  // towers: string courses, belfry openings, weather vanes
  for (const [x, z, h] of [[-.16, -.06, .68], [.2, -.08, .58]]) { for (const y of [.42, h - .13, h - .012]) g.add(box(.186, .012, .186, '#cdbd9f', x, y, z)); for (const a of [0, 1, 2, 3]) { const q = a * Math.PI / 2; g.add(box(.02, .04, .004, '#fff', x + Math.sin(q) * .05, h + .075, z + Math.cos(q) * .05, mats.glowWarm, q)); } g.add(cyl(.0018, .0018, .06, '#d9b24a', x, h + .385, z, mats.metal, 6), box(.034, .014, .002, '#d9b24a', x + .012, h + .425, z, mats.metal)); }
  // ramparts: arrow slits, corbels, cannons, buttresses
  ring.forEach(([x, z], i) => { const [X, Z] = ring[(i + 1) % 5], L = Math.hypot(X - x, Z - z), a = -Math.atan2(Z - z, X - x), nx = (Z - z) / L, nz = -(X - x) / L, s = nx * (x + X) + nz * (z + Z) > 0 ? 1 : -1, n = Math.round(L / .13);
    for (let k = 1; k < n; k++) { const t = k / n, px = mix(x, X, t), pz = mix(z, Z, t); if (i === 0 && Math.abs(t - .5) < .16) continue; slit(px + nx * s * .031, .04, pz + nz * s * .031, a); }
    g.add(cyl(.09, .078, .022, '#cdbd9f', x, .185, z, mats.plain, 24), ball(.009, '#d9b24a', x, .345, z, mats.metal, 10)); for (let k = 0; k < 4; k++) { const q = k * 1.57 + .5; slit(x + Math.sin(q) * .079, .07, z + Math.cos(q) * .079, q, .045); } });
  for (const [x, z, a] of [[-.36, .345, .05], [-.24, .355, .05], [.14, .385, -.05], [.27, .395, -.05], [.43, .16, 1.3]]) g.add(at(group(mesh(new THREE.CylinderGeometry(.0075, .011, .075, 14).rotateX(Math.PI / 2), '#26282c', mats.metal, 0, .034, .012), box(.02, .012, .05, '#5a3d28', 0, .016, -.006), ...[-1, 1].map(k => mesh(new THREE.CylinderGeometry(.015, .015, .005, 16).rotateZ(Math.PI / 2), '#4a3222', mats.plain, k * .0145, .015, .004))), x, .03, z, a));
  // courtyard: lamps, spruces, sentries
  for (const [x, z] of [[-.13, .2], [.13, .22]]) g.add(cyl(.003, .005, .1, '#2d3138', x, 0, z, mats.plain, 6), ball(.010, '#fff', x, .105, z, mats.glowWarm, 8)); for (const [x, z, h] of [[-.05, .12, .15], [.1, .1, .12]]) g.add(mesh(spruce({ h, r: h * .33, tiers: 8, branches: 7 }), '#fff', mats.leaf, x, 0, z));
  for (const x of [-.13, .035]) g.add(cyl(.005, .008, .034, '#1f2c46', x, -.035, .565, mats.plain, 8), ball(.005, '#c99478', x, .004, .565), cyl(.0045, .0052, .009, '#101116', x, .008, .565, mats.plain, 8));
  g.add(cyl(.003, .005, .46, '#eceae4', .42, .12, .5, mats.smooth, 8), ball(.007, '#d9b24a', .42, .585, .5, mats.metal, 10));
  return g;
}

function palace() {
  const g = group(), cream = '#ecd9a6', white = '#f5f1e6';
  g.add(box(1.5, .04, .5, '#b7b2a8', 0, 0, 0), bld(1.36, .42, .32, cream, 'town', 0, .04, -.03, .105), hip(1.42, .07, .38, '#5c6a68', 0, .46, -.03));
  for (const s of [-1, 1]) g.add(bld(.24, .4, .46, cream, 'town', s * .62, .04, -.04, .105), hip(.28, .06, .5, '#5c6a68', s * .62, .44, -.04));
  g.add(box(.46, .14, .16, white, 0, .04, .19), box(.46, .035, .17, white, 0, .4, .19), gable(.5, .11, .19, white, 0, .435, .19));
  for (let i = 0; i < 6; i++) { const x = -.19 + i * .076; g.add(cyl(.0105, .013, .2, white, x, .19, .25, mats.plain, 16), box(.032, .012, .032, white, x, .18, .25), box(.032, .012, .032, white, x, .388, .25)); }
  for (const x of [-1, 1]) g.add(box(.36, .014, .02, white, x * .36, .2, .137), box(.36, .016, .024, white, x * .36, .445, .139), box(.26, .014, .02, white, x * .62, .2, .197), box(.26, .016, .024, white, x * .62, .425, .199)); // cornices
  g.add(box(.46, .008, .012, white, 0, .222, .272)); for (let i = 0; i < 24; i++) g.add(box(.005, .036, .005, white, -.224 + i * .0195, .184, .272)); // balcony
  for (let i = 0; i < 3; i++) g.add(box(.34 - i * .03, .012, .05, '#c9c4b8', 0, .004 + i * .012, .33 - i * .022)); // steps
  for (const x of [-1, 1]) g.add(box(.034, .07, .03, '#23344f', x * .3, .04, .3), gable(.04, .02, .036, '#1b2536', x * .3, .11, .3), cyl(.004, .006, .034, '#16181f', x * .262, .04, .31, mats.plain, 8), ball(.0045, '#c99478', x * .262, .079, .31), cyl(.0045, .005, .008, '#101116', x * .262, .082, .31, mats.plain, 8)); // the King's Guard
  g.add(box(.06, .1, .01, '#fff', 0, .05, .272, mats.glowWarm), cyl(.0035, .005, .44, '#e8e6e0', 0, .53, 0, mats.smooth, 10), ball(.009, '#d9b24a', 0, .975, 0, mats.metal));
  // King Karl Johan on his horse
  g.add(box(.07, .07, .12, '#8f8a82', 0, -.03, .62), box(.03, .035, .08, '#4d6157', 0, .07, .62), box(.022, .04, .022, '#4d6157', 0, .1, .61), box(.02, .04, .02, '#4d6157', 0, .09, .665));
  return g;
}

function barcode() {
  const g = group();
  const T = [[.16, .98, '#d9dde2', 'office'], [.2, .82, '#39414d', 'band'], [.13, 1.2, '#f4f4f2', 'slit'], [.21, .92, '#7f8fa3', 'glass'], [.15, 1.3, '#2b2f38', 'office'], [.2, 1.02, '#e9e4da', 'band'], [.14, .8, '#a5563c', 'office'], [.19, 1.14, '#90a4b6', 'glass']];
  let x = 0; for (const [w, h, c, k] of T) {
    g.add(bld(w, h, .42, c, k, x + w / 2, 0, 0, .075), box(w * .6, .035, .24, '#5a616c', x + w / 2, h, 0));
    if (k === 'slit') g.add(bld(w, .26, .2, c, k, x + w / 2, h, -.1, .075));
    lamps.push([1.36 + x + w / 2, 1.0, .3, .35]); x += w + .055;
  }
  return g;
}

function munch() {
  const g = group(), al = '#aab4bb', W = .23, D = .13, K = .74, H = 1.2, out = .17;
  g.add(bld(.62, .17, .46, '#c4ccd2', 'glass', 0, 0, 0, .085));
  const ring = (y, dz, e = 0) => [[-W - e, y, D + dz + e], [W + e, y, D + dz + e], [W + e, y, -D + dz - e], [-W - e, y, -D + dz - e]], lean = y => y < K ? 0 : (y - K) / (H - K) * out;
  g.add(prism(ring(K, 0), ring(.16, 0), al, mats.band, 1.7), prism(ring(H, out), ring(K, 0), al, mats.band, 1.7, .016));
  // The aluminium screen is folded, with wider openings at the viewing floors.
  for (let i = 0; i < 14; i++) {
    const y = .185 + i * .07, top = y + (i === 3 || i === 9 ? .027 : .057);
    g.add(prism(ring(top, lean(top), .009), ring(y, lean(y), .002), '#e3ecf3', mats.metal));
  }
  decorate(() => {
    for (const [y, to] of [[.2, K], [K, H]]) {
      for (let i = -3; i <= 3; i++) {
        const rail = box(.003, Math.hypot(to - y, lean(to) - lean(y)), .004, '#9aabb4', i * .069, y, D + lean(y) + .009, mats.metal);
        rail.rotation.x = Math.atan2(lean(to) - lean(y), to - y);
        g.add(rail);
      }
    }
    const sign = new THREE.MeshStandardMaterial({ roughness: .6, map: tex(canvas(512, 144, c => {
      c.fillStyle = '#e32927'; c.fillRect(0, 0, 512, 144);
      c.fillStyle = '#fff'; c.font = '900 120px Helvetica, sans-serif';
      c.textAlign = 'center'; c.fillText('MUNCH', 256, 115, 472);
    })) });
    sign.emissiveMap = sign.map;
    sign.emissive.set(0xaaaaaa);
    g.add(mesh(new THREE.PlaneGeometry(.3, .086), '#fff', sign, -.08, .104, .231),
      mesh(new THREE.PlaneGeometry(.24, .068), '#fff', sign, -.311, .103, .02, -Math.PI / 2));
  });
  g.add(prism(ring(H - .008, lean(H - .008), .003), ring(H - .05, lean(H - .05), .003), '#fff', mats.glowWarm));
  return g;
}

function cathedral() {
  const g = group(), br = '#96604a', cop = '#5f9482';
  g.add(bld(.72, .3, .24, br, 'slit', .22, 0, 0, .15), gable(.3, .2, .74, '#4a4f58', .22, .3, 0, Math.PI / 2));
  g.add(bld(.24, .3, .6, br, 'slit', .3, 0, 0, .15), gable(.3, .2, .62, '#4a4f58', .3, .3, 0));
  g.add(bld(.27, .66, .27, br, 'slit', -.2, 0, 0, .22), bld(.22, .2, .22, br, 'slit', -.2, .66, 0, .2), hip(.28, .12, .28, cop, -.2, .86, 0, mats.copper), cyl(.06, .07, .12, cop, -.2, .97, 0, mats.plain, 8), cone(.08, .3, cop, -.2, 1.09, 0, 16, mats.copper), ball(.018, '#e0b94e', -.2, 1.4, 0, mats.metal));
  return g;
}

function holmenkollen() {
  const g = group(), N = 26, W = .1, ang = -Math.atan2(JUMP.dz, JUMP.dx);
  for (let i = 0; i < N; i++) {
    const a = i / N * JUMP.lip, b = (i + 1) / N * JUMP.lip, ya = jumpDeck(a), yb = jumpDeck(b), ta = mix(.34, .07, (i / N) ** .7), tb = mix(.34, .07, ((i + 1) / N) ** .7);
    const q = (s, w, y) => { const [x, z] = jumpAt(s, w); return [x, y, z]; };
    const seg = (w0, w1, u, d, c, m, lo) => g.add(prism([q(a, w0, ya + u), q(a, w1, ya + u), q(b, w1, yb + u), q(b, w0, yb + u)], (lo ? [q(a, w0, ya + lo), q(a, w1, ya + lo), q(b, w1, yb + lo), q(b, w0, yb + lo)] : [q(a, w0, ya - d * ta), q(a, w1, ya - d * ta), q(b, w1, yb - d * tb), q(b, w0, yb - d * tb)]), c, m));
    seg(-W, W, 0, 1, '#c3ced8', mats.metal);
    seg(-W, W, .004, 0, '#ebf5ff', mats.smooth, -.003);
    for (const offset of [-.016, .016]) seg(offset - .01, offset + .01, .005, 0, '#adc7db', mats.smooth, .002);
    if (i === N - 1) seg(-W, W, .006, 0, '#db3441', mats.smooth, .003);
    for (const s of [-1, 1]) { seg(s * W - .008, s * W + .008, .034, .1, '#dfe8ee', mats.smooth); seg(s * W - .01, s * W + .01, .042, 0, '#fff', mats.glowWhite, .034); }
  }
  const [tx, tz] = jumpAt(-.08), th = height(tx, tz), top = jumpDeck(0);
  g.add(box(.26, .3, .24, '#aeb9c4', tx, top - .06, tz, mats.metal, ang), bld(.3, .12, .28, '#cfd8df', 'glass', tx, top + .2, tz, .12, ang), box(.34, .025, .32, '#8794a0', tx, top + .32, tz, mats.metal, ang), cyl(.004, .006, .2, '#ccc', tx, top + .34, tz), ball(.014, '#fff', tx, top + .55, tz, mats.glowRed));
  decorate(() => {
    // A start gate, balcony and railings at the foot of the judge’s cabin.
    const gate = group(box(.055, .128, .114, '#11243a', .12, -.005, 0),
      box(.059, .018, .153, '#fff', .12, .123, 0, mats.glowWhite),
      box(.32, .018, .32, '#a9b8c8', 0, .17, 0, mats.metal));
    for (const side of [-1, 1]) {
      gate.add(box(.27, .006, .006, '#c2ccd6', 0, .23, side * .158, mats.metal));
      for (let i = -2; i <= 2; i++) gate.add(cyl(.002, .003, .06, '#eee', .064 * i, .17, side * .158, mats.metal, 6));
    }
    g.add(at(gate, tx, top, tz, ang));
  });
  for (const s of [-1, 1]) { const [x, z] = jumpAt(.02, s * .07), [x2, z2] = jumpAt(.55, s * .06);
    g.add(cyl(.018, .026, top - th, '#93a0ac', x, th - .05, z, mats.metal, 8), cyl(.013, .02, jumpDeck(.55) - height(x2, z2), '#93a0ac', x2, height(x2, z2) - .05, z2, mats.metal, 8)); }
  for (let s = 1.55; s < 3.3; s += .22) {
    for (const side of [-1, 1]) {
      const [x, z] = jumpAt(s, side * .31), y = height(x, z);
      const h = side < 0 || s > 2.65 ? .07 : .18;
      g.add(cyl(.004, .006, h, '#667', x, y, z, mats.plain, 5), ball(.012, '#fff', x, y + h, z, mats.glowWhite));
      lamps.push([x, z, .42, .3, '190,215,255']);
    }
  }
  // The stepped grandstand follows the outrun. The spectators are painted wood.
  const stand = group(), colours = ['#c93134', '#eab730', '#45769a', '#294064', '#dfe4e9', '#b3324a'];
  const [sx, sz] = jumpAt(3.17, .43);
  for (let row = 0; row < 4; row++) {
    const y = row * .047;
    stand.add(box(.97, .25 + y, .067, '#647388', 0, -.25, .065 * row, mats.metal));
    stand.add(box(.97, .011, .067, '#e9eef1', 0, y, .065 * row, mats.smooth));
    for (let seat = 0; seat < 21; seat++) {
      const index = row * 21 + seat;
      if (index % 11 === 0) continue;
      const x = (seat - 10) * .045, z = .065 * row, h = .049 + .012 * Math.sin(index * 7);
      stand.add(cyl(.011, .015, h, colours[(index * 5 + row) % 6], x, y, z, mats.plain, 7),
        ball(.011, '#dfae89', x, y + h + .006, z, mats.plain, 7),
        ball(.012, colours[(index + 3) % 6], x, y + h + .014, z, mats.plain, 7));
      if (index % 13 === 2) {
        const top = y + h + .09;
        stand.add(cyl(.0016, .0016, .10, '#fff', x, top - .1, z),
          box(.087, .06, .002, '#c42635', x + .043, top - .06, z),
          box(.087, .015, .003, '#fff', x + .043, top - .0375, z),
          box(.015, .06, .003, '#fff', x + .029, top - .06, z),
          box(.087, .008, .004, '#132745', x + .043, top - .034, z),
          box(.008, .06, .004, '#132745', x + .029, top - .06, z));
      }
    }
  }
  const banner = tex(canvas(1536, 176, (c, w, h) => {
    c.fillStyle = '#193659'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#b12330'; c.fillRect(0, h - 18, w, 18);
    c.fillStyle = '#fff8ee'; c.fillRect(0, h - 23, w, 5);
    c.font = '700 84px Helvetica, sans-serif';
    c.textAlign = 'center'; c.fillText('H O L M E N K O L L E N', w / 2, 108);
    for (const x of [70, w - 175]) {
      c.save(); c.translate(x, 24); c.scale(7, 7); c.fill(new Path2D(rosePath)); c.restore();
    }
  }));
  const board = new THREE.MeshStandardMaterial({ map: banner, emissiveMap: banner, emissive: 0x414141 });
  stand.add(mesh(new THREE.PlaneGeometry(.962, .11), '#fff', board, 0, -.061, -.0345, Math.PI));
  g.add(at(stand, sx, .65, sz, ang));
  return g;
}

const footprints = [[-1.5, .5, 1.1], [.1, 1.95, .8], [2.1, 2, 1.25], [-2.55, -1.2, 1.0], [.1, .1, .52], [-.72, .02, .45], [.85, -.62, .62], [3.52, 1.3, .55]];
const free = (x, z, m) => footprints.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + m) && !(x > 1.15 && x < 3.2 && z > .4 && z < 1.15) && tramDist(x, z) > .13 + m;

// A lit shopfront on the side of each house that faces the tracks.
function shop(b, x, z, w, d, yaw, index) {
  const distance = tramDist(x, z);
  if (distance > .67) return;
  const front = group();
  let angle = 0, nearest = Infinity;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const dist = tramDist(x + .12 * Math.sin(a + yaw), z + .12 * Math.cos(a + yaw));
    if (dist < nearest) { angle = a; nearest = dist; }
  }
  const side = Math.abs(Math.sin(angle)) > .5;
  const half = (side ? w : d) / 2, width = (side ? d : w) * .88;
  const paint = ['#782e39', '#224b43', '#3d5063'][index % 3];
  front.add(box(width, .098, .01, paint, 0, 0, 0),
    box(.043, .078, .004, '#3d2923', -.31 * width, 0, .006),
    box(.031, .033, .003, '#fff', -.31 * width, .035, .009, mats.dial),
    box(width * .53, .046, .004, '#fff', .14 * width, .024, .006, mats.dial));
  for (let i = -1; i < 2; i++) {
    front.add(box(.004, .048, .004, paint, width * (.14 + i * .13), .023, .01));
  }
  for (let i = -4; i <= 4; i++) {
    const trim = box(width / 9, .008, .041, i % 2 ? '#fff4de' : paint, width * i / 9, .086, .02);
    trim.rotation.x = .29;
    front.add(trim);
  }
  b.add(at(front, half * Math.sin(angle), 0, half * Math.cos(angle), angle));
}

function streets() {
  const g = group(), placed = [], cols = ['#d9b98a', '#c98f6b', '#e3d3b4', '#b9705a', '#d8c9ac', '#a9b3ab', '#cda06c', '#e6dcc8', '#c4a59a'];
  for (let i = 0; i < 3000 && placed.length < 95; i++) {
    const x = mix(-3.7, 3.7, rnd()), z = mix(-1.95, 1.35, rnd()), w = mix(.2, .34, rnd()), d = mix(.18, .26, rnd()), m = Math.max(w, d) * .55;
    if (Math.hypot(x, z) > 4.0 || shore(x) - z < .24 || !free(x, z, m) || placed.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + m + .015)) continue;
    const y = Math.min(height(x - m, z), height(x + m, z), height(x, z + m), height(x, z - m)); if (height(x, z) - y > .14) continue;
    placed.push([x, z, m]);
    const h = pick([.21, .31, .31, .41, .41]) + (height(x, z) - y), c = pick(cols), roof = pick(['#5b4a45', '#6b4038', '#474c57']), r = rnd() < .5 ? 0 : Math.PI / 2;
    const b = group(bld(w, h, d, c, 'town', 0, 0, 0, .1), rnd() < .6 ? gable(d + .03, .1, w + .02, roof, 0, h, 0, Math.PI / 2) : hip(w + .03, .08, d + .03, roof, 0, h, 0), box(.028, .09, .028, '#7a5147', w * .25, h + .04, .02));
    decorate(() => shop(b, x, z, w, d, r, placed.length));
    g.add(at(b, x, y, z, r)); if (rnd() < .6) lamps.push([x + mix(-.1, .1, rnd()), z + d * .5 + .05, .26, .5]);
  }
  // Damstredet and friends: little painted timber houses climbing the hill
  const wood = ['#a8332b', '#d9a441', '#f0ece2', '#3f6d79', '#b5452f', '#e7c873', '#7d9b7a'];
  for (let i = 0, k = 0; i < 900 && k < 30; i++) {
    const x = mix(-3.9, 3.9, rnd()), z = mix(-2.75, -1.65, rnd()), m = .13, px = x - JUMP.x, pz = z - JUMP.z;
    if (Math.hypot(x, z) > 4.15 || !free(x, z, m) || Math.abs(-px * JUMP.dz + pz * JUMP.dx) < .6 && x > -1.9 && x < 2.6 || placed.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + m + .02)) continue;
    k++; placed.push([x, z, m]); const y = height(x, z);
    g.add(at(group(box(.2, .1, .17, '#77716c', 0, -.08, 0), bld(.18, .13, .15, wood[k % 7], 'town', 0, .02, 0, .075), gable(.19, .1, .2, '#4b3d3a', 0, .15, 0, Math.PI / 2), box(.022, .07, .022, '#8a5a4c', .05, .19, .02)), x, y, z, mix(-.5, .5, rnd())));
    lamps.push([x, z + .12, .24, .55]);
  }
  footprints.push(...placed); return g;
}

export function buildCity(root, compact) {
  const S = new THREE.Group(), up = {}, moving = new THREE.Group();
  S.add(at(cityHall(), -1.5, height(-1.5, .5), .48), (o => { o.scale.setScalar(.88); return o; })(at(opera(), 2.0, 0, 1.92)), at(akershus(), .1, height(.1, 1.95), 1.95), at(palace(), -2.55, height(-2.55, -1.3), -1.3, .22),
    at(barcode(), 1.36, .1, .75), at(munch(), 3.52, .1, 1.26), at(cathedral(), .85, height(.85, -.62), -.62), holmenkollen(), streets());

  // quay edge, benches, street lamps
  for (let x = -3.3; x < 1.3; x += .13) { const z = shore(x); if (Math.abs(x - .1) > .75) S.add(box(.14, .13, .05, '#8b8f96', x, -.02, z - .02)); }
  decorateRoute(S, lamps);

  // Christmas tree on the square, with white lights as Norwegian custom has it
  const T = [.1, .1], ty = height(...T); S.add(cyl(.03, .04, .12, '#5b4030', T[0], ty, T[1]));
  const tips = [], big = spruce({ h: 1.12, r: .36, tiers: 30, branches: 20, needles: 16, len: .046, wid: .0062, snow: 0, frost: .36, tips }); S.add(mesh(big, '#fff', mats.leaf, T[0], ty + .04, T[1]));
  tips.forEach((p, i) => { const w = [T[0] + p.x * .97, ty + .04 + p.y + .008, T[1] + p.z * .97]; if (i % 2 === 0) S.add(ball(.0085, '#fff', ...w, mats.glowWarm, 8)); else if (i % 7 === 1) S.add(ball(.017, i % 3 ? '#9c1016' : '#d6a445', w[0], w[1] - .02, w[2], mats.metal, 16)); });
  S.add(mesh(new THREE.OctahedronGeometry(.045).scale(.7, 1.5, .7), '#fff', mats.glowWhite, T[0], ty + 1.15, T[1])); lamps.push([...T, 1.0, 1]);
  // market stalls
  for (let i = 0; i < 7; i++) { const a = 2.6 + i * .62, x = T[0] + Math.cos(a) * .48, z = T[1] + Math.sin(a) * .42; if (tramDist(x, z) < .2 || Math.hypot(x + .72, z - .02) < .36) continue; const c = i % 2 ? '#b3382c' : '#e8e2d4'; S.add(at(group(box(.13, .07, .08, '#7a5a3e'), box(.11, .035, .01, '#fff', 0, .05, .04, mats.glowWarm), gable(.12, .05, .15, c, 0, .09, 0, Math.PI / 2)), x, height(x, z), z, Math.PI / 2 - a)); }

  // spruce forest (instanced)
  const kinds = [{}, { h: .36, r: .092, tiers: 10 }, { h: .29, r: .11, branches: 9, snow: .75 }, { h: .4, r: .1, tiers: 11, snow: .4 }].map(spruce), spots = [];
  for (let i = 0; i < 18000 && spots.length < (compact ? 470 : 760); i++) {
    const a = rnd() * 7, r = Math.sqrt(rnd()) * 4.7, x = Math.cos(a) * r, z = Math.sin(a) * r, px = x - JUMP.x, pz = z - JUMP.z, s = px * JUMP.dx + pz * JUMP.dz, w = Math.abs(-px * JUMP.dz + pz * JUMP.dx);
    if (z > -1.0 && rnd() > .05 || shore(x) - z < .15 || !free(x, z, .05) || (w < .4 || (s > 2.55 && w < .76)) && s > -.3 && s < 4 || r > 4.1 && z > -.9 || r ** 2 + (height(x, z) - 1.85) ** 2 > 22.4) continue; spots.push([x, z]);
  }
  const trees = new THREE.Group(), d = new THREE.Object3D(); kinds.forEach((g, k) => { const mine = spots.filter((_, i) => i % 4 === k), m = new THREE.InstancedMesh(g, mats.leaf, mine.length); m.castShadow = m.receiveShadow = true;
    mine.forEach(([x, z], i) => { const s = mix(.6, 1.2, rnd()); d.position.set(x, height(x, z) - .012, z); d.rotation.set((rnd() - .5) * .1, rnd() * 6, (rnd() - .5) * .1); d.scale.set(s, s * mix(.9, 1.2, rnd()), s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); trees.add(m); });

  // skating rink
  const rink = mesh(new THREE.CylinderGeometry(.3, .3, .02, 40), '#a9cbe0', mats.smooth, -.72, height(-.72, .02) + .012, .02); S.add(rink);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; S.add(ball(.009, '#fff', -.72 + Math.cos(a) * .32, .2, .02 + Math.sin(a) * .32, mats.glowWarm, 5), cyl(.003, .003, .1, '#444', -.72 + Math.cos(a) * .32, .1, .02 + Math.sin(a) * .32, mats.plain, 4)); }
  lamps.push([-.72, .02, .5, .55]);
  lamps.push([-1.5, 1.05, .8, .5], [2, 2.3, 1, .6], [-2.4, -.8, .7, .6], [.1, 2.1, .6, .45], [.85, -.3, .5, .4]);

  for (const { c, poly } of icePlates(rnd)) { const t = mix(.010, .020, rnd()), top = poly.map(([x, z]) => [c[0] + x, t, c[1] + z]), n = top.length, hi = top.map(([x, , z]) => [mix(x, c[0], .10), t + .007, mix(z, c[1], .10)]); S.add(prism(top, top.map(([x, , z]) => [x, -.02, z]), '#a9c6cf', mats.ice), prism(hi, top, '#fff', mats.snow)); }
  const stat = bake(S); root.add(stat, trees);
  const terrain = buildTerrain(lamps), water = buildWater(compact); root.add(terrain, water, moving);

  // people: dark winter coats, bright hats
  const NP = 90, looks = [['#7d1f1c', '#d9cfbd'], ['#1f2c46', '#a8231f'], ['#c79433', '#26313f'], ['#27493c', '#d8b04a'], ['#8f8a80', '#8d2f2a'], ['#3b2436', '#e8e2d6']].map(([coat, hat]) => bake(group(cyl(.0034, .003, .016, '#1b1d24', -.0042, 0, 0, mats.plain, 5), cyl(.0034, .003, .016, '#1b1d24', .0042, 0, 0, mats.plain, 5), cyl(.0062, .0098, .021, coat, 0, .013, 0, mats.plain, 7), ball(.0066, coat, 0, .0335, 0, mats.plain, 6), at(cyl(.0026, .0028, .018, coat, 0, 0, 0, mats.plain, 5), -.0088, .017, .001), at(cyl(.0026, .0028, .018, coat, 0, 0, 0, mats.plain, 5), .0088, .017, .001), ball(.0052, '#c99478', 0, .0425, .0005, mats.plain, 7), cyl(.0030, .0056, .0062, hat, 0, .0445, 0, mats.plain, 7), ball(.0021, hat, 0, .0515, 0, mats.plain, 5))).children[0].geometry);
  const ppl = looks.map(g => { const m = new THREE.InstancedMesh(g, mats.plain, NP / 6); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; moving.add(m); return m; });
  const P = [...Array(NP)].map((_, i) => {
    if (i < 14) return { skate: 1, r: mix(.08, .25, rnd()), a: rnd() * 6, v: mix(.5, 1.1, rnd()) };
    if (i < 50) { const a = rnd() * 6.3, r = mix(.40, .58, rnd()); return { x: T[0] + Math.cos(a) * r, z: T[1] + Math.sin(a) * r * .8, a, v: rnd() }; }
    if (i < 66) return { roof: 1, x: 2.0 + .88 * mix(-.7, .5, rnd()), z: 1.92 + .88 * mix(.35, .85, rnd()), a: rnd() * 6, v: rnd() };
    return { x: mix(-2.3, -.7, rnd()), z: mix(.98, 1.1, rnd()), a: rnd() * 6, v: rnd() }; });

  const trams = makeTrams(moving);
  up.tramPos = trams.position;

  // Nesodden ferry, floating saunas, "She Lies"
  const ferry = bake(group(prism([[-.1, .07, .3], [.1, .07, .3], [.1, .07, -.3], [0, .07, -.44], [-.1, .07, -.3]], [[-.08, -.02, .28], [.08, -.02, .28], [.08, -.02, -.28], [0, -.02, -.36], [-.08, -.02, -.28]], '#c8352b'), bld(.18, .075, .46, '#f3f1ea', 'office', 0, .07, .03, .07), bld(.15, .06, .3, '#f3f1ea', 'office', 0, .145, .02, .07), box(.12, .045, .08, '#2b3340', 0, .205, -.08), cyl(.018, .02, .07, '#c8352b', 0, .205, .1), ball(.01, '#fff', 0, .27, -.08, mats.glowWhite)));
  moving.add(ferry);
  const sauna = at(bake(group(box(.3, .025, .2, '#8a6a49', 0, -.005, 0), bld(.17, .1, .14, '#9a6b42', 'office', -.04, .02, 0, .1), gable(.17, .05, .19, '#3c3230', -.04, .12, 0, Math.PI / 2), cyl(.008, .008, .07, '#222', -.08, .15, 0))), 1.02, 0, 2.42, .5);
  const sauna2 = at(sauna.clone(), .98, 0, 2.02, 1.4); moving.add(sauna, sauna2);
  const shardM = new THREE.MeshStandardMaterial({ color: 0xbfe6f2, transparent: true, opacity: .45, roughness: .05, metalness: .6, side: THREE.DoubleSide }), she = new THREE.Group();
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(mix(.1, .24, rnd()), mix(.1, .3, rnd())), shardM); s.position.set(mix(-.09, .09, rnd()), mix(.03, .17, rnd()), mix(-.07, .07, rnd())); s.rotation.set(mix(-.6, .6, rnd()), rnd() * 3, mix(-.9, .9, rnd())); she.add(s); }
  she.position.set(1.0, 0, 3.05); moving.add(she);

  buildJump(up, moving);

  // clock on the City Hall's east tower shows the real time in Oslo
  const cc = document.createElement('canvas'); cc.width = cc.height = 256; const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
  const cm = new THREE.MeshStandardMaterial({ map: ct, emissiveMap: ct, emissive: 0xffd9a0, emissiveIntensity: .3, roughness: .35 }); up.clockM = cm;
  const clock = new THREE.Mesh(new THREE.CircleGeometry(.15, 40), cm); clock.position.set(-1.5 + .56, height(-1.5, .5) + 1.55, .48 + .168); moving.add(clock); for (const [x, z, a] of [[-.2, .139, 0], [-.339, 0, -Math.PI / 2]]) { const c = new THREE.Mesh(new THREE.CircleGeometry(.075, 32), cm); c.position.set(.85 + x, height(.85, -.62) + .55, -.62 + z); c.rotation.y = a; moving.add(c); } let last = '';
  up.clock = (h, m) => { if (last === h + ':' + m) return; last = h + ':' + m; const c = cc.getContext('2d'); c.clearRect(0, 0, 256, 256); c.translate(128, 128); c.fillStyle = '#f3e6c4'; c.beginPath(); c.rect(-128, -128, 256, 256); c.fill(); c.lineWidth = 9; c.strokeStyle = '#b48a3c'; c.beginPath(); c.arc(0, 0, 121, 0, 7); c.stroke();
    c.strokeStyle = '#2b2019'; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.lineWidth = i % 3 === 2 ? 11 : 6; c.beginPath(); c.moveTo(0, -105); c.lineTo(0, -88); c.stroke(); }
    const hand = (a, l, w) => { c.save(); c.rotate(a); c.lineWidth = w; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -l); c.stroke(); c.restore(); }; hand((h % 12 + m / 60) * Math.PI / 6, 58, 15); hand(m * Math.PI / 30, 88, 9); c.setTransform(1, 0, 0, 1, 0, 0); ct.needsUpdate = true; };

  // royal standard
  const flagM = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, map: tex(canvas(1024, 732, (c, w, h) => {
    c.fillStyle = '#b3101c'; c.fillRect(0, 0, w, h); c.translate(w / 2 - 330, 36); c.scale(6.6, 6.6); c.lineCap = c.lineJoin = 'round';
    const lion = (col, g) => { c.strokeStyle = c.fillStyle = col; const L = (w, ...p) => { c.lineWidth = w + g; c.beginPath(); c.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 4) c.quadraticCurveTo(p[k], p[k + 1], p[k + 2], p[k + 3]); c.stroke(); };
      L(3, 63, 68, 84, 74, 80, 54, 74, 40, 84, 30); L(6, 84, 30, 87, 25, 82, 21); L(5, 79, 50, 84, 48, 86, 45);                                                    // tail
      L(15, 48, 34, 50, 48, 58, 62); L(11, 45, 32, 43, 40, 48, 48); L(11, 58, 64, 66, 70, 60, 78); L(6, 60, 78, 62, 86, 56, 92); L(5, 56, 92, 51, 93, 47, 92);      // body, standing leg
      L(9, 54, 64, 44, 66, 40, 72); L(5.5, 40, 72, 42, 78, 37, 82); L(4.5, 37, 82, 32, 83, 29, 81);                                                                 // raised hind leg
      L(6.5, 45, 38, 34, 40, 29, 34); L(4.5, 29, 34, 26, 31, 23, 32); L(6.5, 46, 46, 36, 52, 29, 49); L(4.5, 29, 49, 26, 47, 23, 49);                               // forelegs
      L(11, 45, 20, 52, 24, 51, 34); L(9, 41, 18, 44, 17, 46, 20); L(5, 38, 20, 34, 20, 33, 22); L(2.6, 39, 24, 36, 26, 34, 26); L(3, 53, 20, 58, 24, 56, 30); L(3, 54, 28, 59, 32, 56, 38); // mane, head, jaw
      c.lineWidth = 1 + g; c.beginPath(); c.moveTo(37, 12); c.lineTo(35, 3); c.lineTo(39.5, 7); c.lineTo(43, 1); c.lineTo(46.5, 7); c.lineTo(51, 3); c.lineTo(49, 12); c.closePath(); c.fill(); c.stroke();
      L(2.2, 21, 62, 23, 38, 24, 12); c.lineWidth = 1 + g; c.beginPath(); c.moveTo(24, 13); c.quadraticCurveTo(16, 11, 12, 6); c.quadraticCurveTo(7, 17, 11, 28); c.quadraticCurveTo(16, 22, 23.4, 21); c.closePath(); c.fill(); c.stroke(); };  // crown, axe
    lion('#5d0a10', 2.2); lion('#f0b52e', 0); c.fillStyle = '#5d0a10'; c.beginPath(); c.arc(39.5, 17.5, 1, 0, 7); c.fill(); c.fillRect(37, 11, 12, .8); c.strokeStyle = '#a86f14'; c.lineWidth = .8; for (const [a, b, d, e] of [[48, 24, 53, 31], [45, 26, 49, 33], [55, 56, 60, 62], [51, 46, 55, 53]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + 4, b + 1, d, e); c.stroke(); }
  })) });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(.24, .172, 28, 8).translate(.12, 0, 0), flagM); flag.position.set(-2.55, height(-2.55, -1.3) + .872, -1.3); moving.add(flag); flag.castShadow = true; const norge = new THREE.Mesh(flag.geometry, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, map: tex(canvas(880, 640, (c, w, h) => { const U = 40; c.fillStyle = '#b0101e'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f2ec'; c.fillRect(6 * U, 0, 4 * U, h); c.fillRect(0, 6 * U, w, 4 * U); c.fillStyle = '#0b2352'; c.fillRect(7 * U, 0, 2 * U, h); c.fillRect(0, 7 * U, w, 2 * U); })) })); norge.scale.setScalar(.72); norge.position.set(.1 + .42, height(.1, 1.95) + .512, 1.95 + .5); norge.castShadow = true; moving.add(norge); const fp0 = Array.from({ length: flag.geometry.attributes.position.count }, (_, i) => flag.geometry.attributes.position.getY(i));

  const pennant = norge.clone(), [poleX, poleZ] = jumpAt(-.08);
  pennant.position.set(poleX, jumpDeck(0) + .48, poleZ);
  pennant.scale.setScalar(.62);
  moving.add(pennant);

  const lights = [[.1, .75, .55, 0xffb870, 1.1, 2.2], [1.95, .8, 2.75, 0xffbe7c, .5, 2], [-1.5, .55, 1.35, 0xffa860, .9, 1.8], [-.2, 1.25, -2.35, 0xcfe2ff, .9, 2.4], [-2.4, .75, -.75, 0xffc98a, .6, 1.5]].map(([x, y, z, c, i, r]) => { const l = new THREE.PointLight(c, i, r, 1.6); l.position.set(x, y, z); l.userData.i = i; moving.add(l); return l; });

  up.water = water; up.terrain = terrain; up.staticMeshes = [stat, trees, terrain]; up.moving = moving; up.lights = lights;
  up.update = (t, dt, animateJump = true) => {
    water.material.uniforms.uT.value = t;
    trams.update(t, terrain.userData.headlamps);
    P.forEach((p, i) => { d.scale.setScalar(1); if (p.skate) { const a = p.a + t * p.v; d.position.set(-.72 + Math.cos(a) * p.r, height(-.72, .02) + .022, .02 + Math.sin(a) * p.r); d.rotation.set(0, -a, .18); } else { const w = Math.sin(t * .25 * (1 + p.v) + p.a * 9) * .05, x = p.x + w, z = p.z + w * .4; d.position.set(x, p.roof ? Math.max(.0, .88 * mix(-.03, .15, (1.02 - (z - 1.92) / .88) / .82)) + .009 : height(x, z), z); d.rotation.set(0, p.a + Math.sin(t * .2 + p.a) * .6, 0); } d.updateMatrix(); ppl[i % 6].setMatrixAt(Math.floor(i / 6), d.matrix); }); ppl.forEach(m => m.instanceMatrix.needsUpdate = true);
    const fa = Math.sin(t * .05) * .62 + 2.25, fd = Math.cos(t * .05) > 0 ? 1 : -1; ferry.position.set(Math.cos(fa) * 3.45, Math.sin(t * 1.4) * .004, Math.sin(fa) * 3.45); up.ferryYaw = mix(up.ferryYaw ?? 0, fd > 0 ? 0 : Math.PI, 1 - Math.exp(-dt * .8)); ferry.rotation.set(0, -fa + up.ferryYaw + Math.PI, Math.sin(t * 1.1) * .02);
    she.rotation.y = t * .06; she.position.y = Math.sin(t * .8) * .006; sauna.rotation.z = Math.sin(t * .9) * .015; sauna2.rotation.z = Math.sin(t * .8 + 2) * .015;
    const fp = flag.geometry.attributes.position; for (let i = 0; i < fp.count; i++) { const u = fp.getX(i) / .24, v = .5 - fp0[i] / .172; fp.setZ(i, (Math.sin(u * 6.5 - t * 3.6 + v * .9) * .017 + Math.sin(u * 12 - t * 5.3) * .004) * Math.sqrt(u)); fp.setY(i, fp0[i] - .012 * u * u); } fp.needsUpdate = true; flag.geometry.computeVertexNormals();
    if (animateJump) up.advanceJump(dt);
  };
  return up;
}

export const PLACES = [
  { id: 'opera', name: '오슬로 오페라 하우스', en: 'Operahuset · 2008', at: [2.0, .36, 1.98], size: [.97, .55, .9], text: '스노헤타가 설계한 대리석 경사면이 피오르에서 솟아오릅니다. 지붕 위를 걸어도 되고, 실제로 모두가 그렇게 합니다.' },
  { id: 'cityhall', name: '오슬로 시청', en: 'Rådhuset · 1950', at: [-1.5, .95, .5], size: [.9, 1.0, .5], text: '매년 12월 10일 노벨 평화상이 이곳에서 수여됩니다. 이 탑의 시계는 오슬로의 실제 시간을 가리킵니다.' },
  { id: 'akershus', name: '아케르스후스 요새', en: 'Akershus festning · 1290년대', at: [.1, .65, 1.95], size: [.65, .5, .6], text: '700년 동안 이 항구 위 바위에는 성과 왕궁, 감옥이 들어서 있었습니다. 해 질 무렵에 오면 좋습니다.' },
  { id: 'jump', name: '홀멘콜렌 스키점프대', en: 'Holmenkollbakken', at: [.2, 1.2, -2.8], size: [2.0, 1.75, .5], text: '1892년부터 이 언덕에서 스키점프가 열렸습니다. 언덕 기록은 144미터입니다. 스키점프를 골라 표식이 금색에 닿을 때 누르세요.' },
  { id: 'palace', name: '왕궁', en: 'Slottet · 1849', at: [-2.72, .7, -1.2], size: [.95, .6, .45], text: '왕궁 공원에는 울타리가 없습니다. 겨울이면 사람들이 출근길에 이 공원을 가로질러 갑니다.' },
  { id: 'munch', name: '뭉크 미술관', en: 'MUNCH · 2021', at: [3.52, .68, 1.34], size: [.4, .75, .4], text: '에드바르 뭉크가 도시에 남긴 예술을 담은 13개 층. 꼭대기는 피오르를 들여다보듯 앞으로 기울어 있습니다.' },
  { id: 'tree', name: '율레그라네', en: 'Julegrana · 크리스마스트리', at: [.1, .75, .1], size: [.4, .7, .4], text: '관례대로 흰 불빛만 씁니다. 오슬로는 1947년부터 해마다 크리스마스에 런던으로 전나무를 보내고 있습니다.' },
  { id: 'cathedral', name: '오슬로 대성당', en: 'Domkirken · 1697', at: [.8, .76, -.62], size: [.5, .8, .35], text: '스토르토르게 광장의 벽돌 성당과 청록빛 구리 첨탑. 트램이 여러 세대에 걸쳐 이 광장을 돌아왔습니다.' },
];
