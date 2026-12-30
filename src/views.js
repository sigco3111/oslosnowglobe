import * as THREE from 'three';
import { G } from './terrain.js';
import { mix, smooth } from './kit.js';
import { RUN, TOUCHDOWN, BRAKE } from './skier.js';


const cityPoint = (x, y, z) => new THREE.Vector3(x, y + G, z);
const upAxis = new THREE.Vector3(0, 1, 0);

function fit(angle, aspect, width = .91) {
  return Math.min(100, THREE.MathUtils.radToDeg(2 * Math.atan(
    Math.tan(THREE.MathUtils.degToRad(angle / 2)) * Math.max(1, width / aspect)
  )));
}

export function homeView(aspect) {
  const distance = 27;
  const p = new THREE.Vector3(1.15, 5.4, distance);
  const t = new THREE.Vector3(0, -1.21, 0);
  return { p, t, f: fit(30, aspect, .86) };
}

// Each focal point stays inside the glass, even in portrait orientation.
const portraits = {
  opera:     { eye: [.65, 1.14, 4.1], target: [2, .4, 1.98], angle: 40, width: 1.18 },
  cityhall:  { eye: [-2.12, 1.4, 3.91], target: [-1.5, 1.02, .5], angle: 44 },
  akershus:  { eye: [-1.01, 1.43, 4.18], target: [.1, .63, 1.95], angle: 40 },
  jump:      { eye: [-.65, 2.94, 1.26], target: [.27, 1.57, -2.79], angle: 42, width: 1.28 },
  palace:    { eye: [-3.08, 1.36, 1.09], target: [-2.72, .73, -1.2], angle: 41, width: 1.22 },
  munch:     { eye: [2.1, 1.14, 2.63], target: [3.52, .76, 1.36], angle: 46 },
  tree:      { eye: [1.02, 1.01, 1.52], target: [.1, .75, .1], angle: 53 },
  cathedral: { eye: [1.05, 1.45, 1.49], target: [.8, .90, -.62], angle: 50 }
};

export function placeView(id, aspect, progress = .5) {
  const { eye, target, angle, width } = portraits[id];
  const t = cityPoint(...target);
  const arc = id === 'munch' ? -.39 : id === 'cathedral' ? -.32 : .36;
  const p = cityPoint(...eye).sub(t).applyAxisAngle(upAxis, (progress - .5) * arc)
    .multiplyScalar(1.05 - .1 * progress).add(t);
  p.clampLength(0, 4.79);
  return { p, t, f: fit(angle, aspect, width) };
}

export function jumpView(jumper, seconds, aspect, still = false) {
  if (still) return placeView('jump', aspect);
  const t = jumper.position.clone();
  t.y += G + .075;
  const full = smooth(-.75, .7, seconds);
  const inFlight = smooth(RUN - .37, RUN + .65, seconds);
  const landing = smooth(TOUCHDOWN - .45, TOUCHDOWN + .45, seconds);
  const stop = smooth(TOUCHDOWN + .15, TOUCHDOWN + BRAKE + .72, seconds);
  const p = t.clone();
  p.x -= mix(1.12, .44, full) - inFlight * .29 - stop * .46 + .095 * smooth(5.1, 6.65, seconds);
  p.y += mix(.53, .31, full) - .16 * inFlight + .09 * landing + .13 * stop;
  p.z += mix(1.78, .72, full) - .18 * inFlight + .59 * stop;
  // Keep a little headroom ahead of the skier during the long V flight.
  t.x += mix(-.065, .28, stop);
  t.y += .06 * stop;
  return { p, t, f: fit(43, aspect, .88 + .45 * stop), ap: .012 };
}

export function tramView(up, time, aspect) {
  const p = up.tramPos(time, .14);
  const t = up.tramPos(time, .79);
  p.y += G + .213;
  t.y = p.y - .018;
  return { p, t, f: fit(64, aspect, .68), foc: 1, ap: .0043, cab: true };
}

// Each stop owns a composed view. The tram and camera use the same distance
// along the track, so the ride starts at City Hall on every playback.
export const DURATION = 63;
export const TOUR_ORIGIN = 21.6;
export const TOUR_JUMP = 40.45;
export const STOPS = [
  { time: 0, id: 'room', title: '오슬로' },
  { time: 9, id: 'opera' },
  { time: 13.5, id: 'munch' },
  { time: 18, id: 'akershus' },
  { time: 21.6, id: 'cityhall' },
  { time: 27, id: 'tram', title: '트릭켄 (트램)' },
  { time: 36, id: 'palace' },
  { time: 39.6, id: 'jump' },
  { time: 46.8, id: 'cathedral' },
  { time: 52.2, id: 'tree' },
  { time: 57.6, id: 'nordlys', title: '북극광' }
];
export const stopIndex = seconds => STOPS.findLastIndex(stop => stop.time <= seconds);

function exterior(azimuth, distance, height, aim, fov, ap, aspect) {
  const p = new THREE.Vector3(distance * Math.sin(azimuth), height, distance * Math.cos(azimuth));
  const t = new THREE.Vector3(0, aim, 0);
  return { p, t, f: fit(fov, aspect, .89), ap, foc: p.distanceTo(t) - 1.6 };
}

export function tourView(up, seconds, aspect, calm) {
  const index = stopIndex(seconds);
  const stop = STOPS[index];
  const end = STOPS[index + 1]?.time ?? DURATION;
  const u = calm ? .5 : (seconds - stop.time) / (end - stop.time);
  switch (stop.id) {
    case 'room': {
      if (calm) return homeView(aspect);
      const sweep = smooth(0, 5.6, seconds);
      const approach = smooth(6.36, 9.75, seconds);
      return exterior(
        mix(.89, -.23, sweep) - .115 * approach,
        25.7 - 13 * approach, 3 + 2.6 * sweep - 2.75 * approach,
        -.13 - 1.04 * sweep - .28 * approach,
        55 - 21 * sweep - 8 * approach, .035 + .375 * sweep - .27 * approach, aspect
      );
    }
    case 'tram': {
      if (seconds >= 29.4 && !calm) return tramView(up, TOUR_ORIGIN + seconds, aspect);
      const t = up.tramPos(TOUR_ORIGIN + seconds, -.2);
      t.y += G + .11;
      const p = t.clone().add(new THREE.Vector3(.62 - u * .94, .46 - u * .35, 1.07));
      return { p, t, f: fit(37, aspect, 1.04), ap: .021 };
    }
    case 'jump':
      return jumpView(up.jumper, seconds - TOUR_JUMP, aspect, calm);
    case 'nordlys': {
      if (calm) return homeView(aspect);
      const k = 1 - (1 - u) ** 3;
      return exterior(-.28 + .34 * k, 17 + 10 * k, 4 + 1.34 * k, -1.05 - .16 * k, 29 + 1.2 * k, .19, aspect);
    }
    default: return placeView(stop.id, aspect, u);
  }
}
