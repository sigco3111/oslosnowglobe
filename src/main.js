import * as THREE from 'three';
import { PLACES } from './city.js';
import { buildWorld, MOODS } from './world.js';
import { cameraRig } from './camera.js';
import { homeView, placeView, tramView } from './views.js';
import { grandTour } from './tour.js';
import { skiJump } from './jump-game.js';
import { photography } from './photography.js';
import { rosePath } from './rose.js';
import { sound } from './sound.js';

const $ = selector => document.querySelector(selector);
const query = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const compact = query.has('compact') || matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4;
const manual = query.has('manual');
const body = document.body;
$('#rosePath').setAttribute('d', rosePath);

function unavailable() {
  body.classList.remove('ready');
  body.classList.add('failed');
  $('#controls').hidden = true;
  $('#startup').textContent = '이 인터랙티브 글로브는 WebGL 2와 하드웨어 가속이 필요합니다. 전체 투어 영상으로도 감상할 수 있습니다.';
  $('#fallback').hidden = false;
}

function start() {
  const world = buildWorld($('#stage'), compact);
  const { renderer, cam, scene, up, snow, bloom, glass, comp } = world;
  const el = renderer.domElement;
  const rig = cameraRig(world, calm, query.has('still'));
  const { ctl } = rig;
  let mode = 'globe', current = null, time = 20, drag = null, clickTimer, hintTimer, toastTimer;
  let quality = compact ? 1.4 : 1.75, pace = .016, samples = 0, first = true, stopped = false;
  let moved = false, inspecting = false, taps = 0;
  const look = new THREE.Euler(0, 0, 0, 'YXZ');
  const target = new THREE.Vector3();
  const tour = grandTour(world, calm, { seek: seekTour, toggle: toggleTour, exit: goHome });
  const jumpGame = skiJump(world, calm, startJump);
  const camera = photography(world, ctl, { resize, focus: rig.focus, toast, compact, query });

  function toast(message, ms = 3400) {
    const box = $('#toast');
    clearTimeout(toastTimer);
    box.textContent = message;
    box.classList.toggle('on', !!message);
    if (message) toastTimer = setTimeout(() => box.classList.remove('on'), ms);
  }
  function dismiss() {
    clearTimeout(hintTimer);
    clearTimeout(clickTimer);
    $('#hint').classList.remove('on');
    $('#label').classList.remove('on');
    el.style.cursor = '';
    rig.wake();
  }
  function hint() {
    if (mode !== 'globe' || camera.active || manual) return;
    $('#hint').textContent = world.mood === 'night'
      ? '흔들면 겨울의 별이 나타납니다' : '드래그해 글로브를 돌리고 · 명소를 누르면 안으로 들어갑니다';
    $('#hint').classList.add('on');
    hintTimer = setTimeout(dismiss, 6600);
  }

  const oslo = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Oslo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  function setClock() {
    const clock = oslo.format(new Date());
    const [hour, minute] = clock.split(':').map(Number);
    if ($('#clock').textContent !== clock) {
      $('#clock').textContent = clock;
      up.clock(hour, minute);
    }
    return hour + minute / 60;
  }
  const hour = setClock();
  if (!manual) setInterval(() => { if (!camera.active && !(mode === 'tour' && tour.paused)) setClock(); }, 5000);
  const localMood = hour >= 10 && hour < 14.5 ? 'day' : hour >= 7.5 && hour < 20 ? 'dusk' : 'night';
  const requested = query.get('mood');
  const moodButtons = [...document.querySelectorAll('[data-mood]')];
  function showMood(name) {
    moodButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mood === name)));
  }
  function setMood(name, instant = false) {
    if (!Object.hasOwn(MOODS, name)) return;
    dismiss();
    showMood(name);
    if (instant || calm) world.applyMood(name);
    else world.transition(name);
    if (!instant && name === 'night') hintTimer = setTimeout(hint, 1300);
  }

  function enter(next) {
    dismiss();
    toast('');
    if (camera.active) camera.stop();
    if ($('#atlas').open) $('#atlas').close();
    if (mode === 'jump' || mode === 'tour') up.cancelJump();
    if (mode === 'tour') showMood(world.mood);
    rig.reset();
    current = null;
    drag = null;
    inspecting = false;
    mode = next;
    body.dataset.view = mode;
    $('#back').hidden = mode === 'globe';
    $('#back span').textContent = mode === 'tour' ? '투어 나가기' : '글로브';
    $('#card').hidden = true;
    $('#player').hidden = mode !== 'tour';
    $('#race').hidden = mode !== 'jump';
    $('#ride').setAttribute('aria-pressed', String(mode === 'tram'));
    $('#photo').disabled = false;
    for (const b of $('#landmarks').children) b.removeAttribute('aria-current');
  }

  function goHome() {
    enter('globe');
    const view = homeView(cam.aspect);
    rig.flyTo(view, 1.85, cam.position.length() < 5 ? 1.4 : 0, allowOrbit);
  }

  function allowOrbit() {
    ctl.enabled = true;
    rig.wake();
    if (mode === 'place') $('#card').hidden = false;
  }
  function visit(id, instant = false) {
    const place = PLACES.find(o => o.id === id);
    if (!place) return;
    const crossTown = cam.position.length() < 6;
    enter('place');
    current = place;
    $('#card h2').textContent = place.name;
    $('#card h3').textContent = place.en;
    $('#card p').textContent = place.text;
    $('#landmarks').children[PLACES.indexOf(place)].setAttribute('aria-current', 'true');
    rig.flyTo(placeView(id, cam.aspect), instant ? 0 : crossTown ? 1.45 : 2.25, crossTown ? 1.5 : 0, allowOrbit);
  }
  function nextPlace(delta) {
    const i = PLACES.indexOf(current);
    visit(PLACES[(i + delta + PLACES.length) % PLACES.length].id);
  }

  function ride() {
    if (mode === 'tram') return goHome();
    enter('tram');
    look.set(0, 0, 0);
    // Start on the harbour straight, already at the driver's eye level.
    time = 49.5;
    rig.setView(tramView(up, time, cam.aspect));
    sound.ding();
    toast('드래그해 트램 노선을 둘러보세요');
  }
  function tram(dt) {
    const view = tramView(up, time, cam.aspect);
    if (!drag && !calm) {
      look.x *= Math.exp(-dt * .22);
      look.y *= Math.exp(-dt * .22);
    }
    const previous = cam.quaternion.clone();
    rig.setView(view);
    cam.quaternion.multiply(new THREE.Quaternion().setFromEuler(look));
    cam.quaternion.slerp(previous, Math.exp(-dt * 12));
    ctl.target.copy(cam.position).add(cam.getWorldDirection(target));
  }
  function shake(force = 1) {
    dismiss();
    if (camera.active || mode === 'tour' || mode === 'jump') return;
    const night = mode === 'globe' && world.mood === 'night';
    world.shake(force, Math.atan2(cam.position.x, cam.position.z), night);
    if (++taps === 5) toast('오슬로 어딘가에서 트램이 4분 늦어졌습니다');
  }

  function startJump() {
    const retry = mode === 'jump';
    enter('jump');
    jumpGame.start();
    if (retry) rig.setView(jumpGame.view(cam.aspect));
    else rig.flyTo(jumpGame.view(cam.aspect), 1.7, 1.1);
  }
  function jump() {
    if (mode !== 'jump') startJump();
    else if (!rig.flying) jumpGame.press();
  }

  function playTour(at = 0) {
    enter('tour');
    tour.pause(false);
    seekTour(at);
  }
  function seekTour(at) {
    if (mode !== 'tour') return playTour(at);
    dismiss();
    rig.reset();
    inspecting = false;
    tour.seek(at);
    moved = true;
    time = tour.clock;
    rig.setView(tour.view(cam.aspect));
    ctl.enabled = tour.paused;
    rig.focus(true);
  }
  function toggleTour() {
    if (mode !== 'tour') return playTour();
    if (rig.flying) return;
    if (!tour.paused) {
      tour.pause(true);
      ctl.enabled = true;
    } else if (inspecting) {
      rig.flyTo(tour.view(cam.aspect), .76, 0, () => {
        inspecting = false;
        tour.pause(false);
      });
    } else {
      ctl.enabled = false;
      tour.pause(false);
    }
  }
  function inspect() {
    if (mode !== 'tour' || camera.active || rig.flying) return;
    if (!tour.paused) toggleTour();
    inspecting = true;
    moved = true;
  }

  function startPhoto(develop = false) {
    if (camera.active || rig.flying || world.changing) return;
    dismiss();
    toast('');
    const place = current?.name || (mode === 'tour' && tour.name) ||
      (mode === 'jump' && '홀멘콜렌') || (mode === 'tram' && '트릭켄');
    const label = place && place !== '오슬로' ? place + ' · 오슬로' : '오슬로 · 노르웨이';
    camera.start(label, mode === 'place' || mode === 'globe' || (mode === 'tour' && tour.paused), develop);
  }
  function stopPhoto() {
    if (!camera.active) return;
    camera.stop();
    ctl.enabled = mode === 'globe' || mode === 'place' || (mode === 'tour' && tour.paused);
    if (mode === 'tour' && tour.paused) inspecting = true;
    rig.wake();
    samples = 0;
  }

  function resize(event) {
    const w = Math.max(innerWidth, 1), h = Math.max(innerHeight, 1);
    const limit = camera.active ? (compact ? 1.8e6 : 3.6e6) : (compact ? 1.2e6 : 2.65e6);
    const ratio = Number(query.get('dpr')) || Math.min(
      camera.active ? Math.max(1.5, devicePixelRatio) : devicePixelRatio,
      camera.active ? 2.5 : quality, Math.sqrt(limit / (w * h))
    );
    const d = THREE.MathUtils.clamp(ratio, .35, 3);
    moved = true;
    const oldAspect = cam.aspect;
    cam.aspect = w / h;
    renderer.setPixelRatio(d);
    renderer.setSize(w, h);
    comp.setPixelRatio(d);
    comp.setSize(w, h);
    cam.updateProjectionMatrix();
    if (!event) return;
    if (camera.active) camera.finishRefinement();
    if (mode === 'globe' || mode === 'place') {
      const view = mode === 'globe' ? homeView(cam.aspect) : placeView(current.id, cam.aspect);
      if (rig.flying) {
        rig.reset();
        rig.setView(view);
        allowOrbit();
      } else rig.setLens(view.f);
    } else if (mode === 'tour' && inspecting) {
      rig.setLens(cam.fov * tour.view(cam.aspect).f / tour.view(oldAspect).f);
    } else if (mode === 'tour') {
      rig.reset();
      rig.setView(tour.view(cam.aspect));
      inspecting = false;
      ctl.enabled = tour.paused;
    } else if (mode === 'jump') {
      rig.reset();
      rig.setView(jumpGame.view(cam.aspect));
    } else rig.setView(tramView(up, time, cam.aspect));
    rig.focus(true);
    if (camera.active || manual) world.render(0);
  }

  // A tap visits a landmark. Wait briefly for a second tap before flying, so
  // double-clicking a building shakes the globe without moving the camera.
  const atlas = $('#atlas');
  const candidates = modeName => modeName === 'globe' || modeName === 'place';
  let lastTap = null;
  el.addEventListener('pointerdown', e => {
    if (!e.isPrimary) { drag = null; return; }
    dismiss();
    if (mode === 'tour') inspect();
    drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY };
    if (mode === 'tram' || mode === 'jump') el.setPointerCapture(e.pointerId);
  }, true);
  el.addEventListener('wheel', () => {
    if (mode === 'tour') inspect();
    dismiss();
  }, { capture: true, passive: true });
  addEventListener('pointercancel', () => { drag = null; });
  addEventListener('pointerup', e => {
    if (!e.isPrimary) return;
    const tap = drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6;
    drag = null;
    if (!tap || camera.active || rig.flying || e.target !== el) return;
    if (mode === 'jump') return jump();
    if (!candidates(mode)) return;
    const now = performance.now();
    if (lastTap && now - lastTap.time < 270 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 20) {
      lastTap = null;
      shake();
      return;
    }
    lastTap = { x: e.clientX, y: e.clientY, time: now };
    const place = rig.pick(e.clientX, e.clientY);
    if (place) clickTimer = setTimeout(() => visit(place.id), 270);
  });
  addEventListener('pointermove', e => {
    if (drag && mode === 'tram' && !camera.active) {
      look.y -= (e.clientX - drag.lx) * .005;
      look.x = THREE.MathUtils.clamp(look.x + (e.clientY - drag.ly) * .004, -.7, .9);
      drag.lx = e.clientX;
      drag.ly = e.clientY;
    }
    const label = $('#label');
    if (!drag && !rig.flying && !camera.active && candidates(mode) && e.target === el && e.pointerType === 'mouse') {
      const place = rig.pick(e.clientX, e.clientY);
      el.style.cursor = place ? 'pointer' : '';
      if (place) {
        label.textContent = place.name;
        label.classList.add('on');
        const x = Math.min(e.clientX + 16, innerWidth - label.offsetWidth - 10);
        label.style.transform = 'translate(' + x + 'px,' + Math.min(innerHeight - 48, e.clientY + 14) + 'px)';
        return;
      }
    }
    label.classList.remove('on');
  });

  const soundButton = $('#sound');
  function showAudio(state) {
    const waiting = state === 'waiting';
    soundButton.hidden = state === 'unavailable';
    soundButton.dataset.audio = state;
    soundButton.setAttribute('aria-pressed', String(state === 'playing'));
    soundButton.title = state === 'playing' ? '소리 끄기 (M)' : '소리 켜기 (M)';
    soundButton.querySelector('span').hidden = !waiting;
    soundButton.querySelector('use').setAttribute('href', state === 'muted' ? '#muted' : '#note');
  }
  function unlockAudio(event) {
    if (sound.state !== 'waiting' || soundButton.contains(event.target) || event.key?.toLowerCase() === 'm') return;
    // Unlocking shrinks the sound control. Keep the other header buttons
    // under the pointer until the initial click has reached its target.
    if (event.type.startsWith('pointer') || event.type === 'touchend') {
      if (event.target.closest?.('button,a')) return;
    }
    sound.resume();
  }
  for (const event of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
    addEventListener(event, unlockAudio, { capture: true, passive: true });
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || atlas.open || $('#paper').open) return;
    const key = e.key.toLowerCase();
    if (key === ' ' && e.target instanceof HTMLButtonElement && e.target.getClientRects().length) return;
    if (key === ' ') e.preventDefault();
    if (e.repeat) return;
    if (camera.active) {
      if (key === 'escape' || key === 'p') stopPhoto();
      return;
    }
    if (key === 'escape') return goHome();
    if (key === 'p') return startPhoto();
    if (key === 'm') return sound.toggle();
    if (key === 'g') return mode === 'tour' ? toggleTour() : playTour();
    if (key === ' ') return mode === 'tour' ? toggleTour() : mode === 'jump' ? jump() : shake();
    if (key === 'arrowleft' || key === 'arrowright') {
      const delta = key === 'arrowleft' ? -1 : 1;
      if (mode === 'tour') tour.step(delta);
      if (mode === 'place') nextPlace(delta);
    }
    if (key === 't') ride();
    if (key === 'j') jump();
    if (key === 'd' && mode !== 'tour' && mode !== 'jump') {
      const active = moodButtons.find(b => b.getAttribute('aria-pressed') === 'true');
      setMood({ day: 'dusk', dusk: 'night', night: 'day' }[active.dataset.mood]);
    }
    if (+key >= 1 && +key <= PLACES.length) visit(PLACES[key - 1].id);
  });

  let lastMotion = 0;
  addEventListener('devicemotion', e => {
    const a = e.acceleration, now = performance.now();
    if (!a || a.x === null || calm || atlas.open || mode !== 'globe' || camera.active) return;
    if (Math.hypot(a.x, a.y, a.z) > 14 && now - lastMotion > 800) {
      lastMotion = now;
      shake(.8);
    }
  });
  $('#shake').onclick = () => {
    shake();
    if (window.DeviceMotionEvent?.requestPermission) DeviceMotionEvent.requestPermission().catch(() => {});
  };
  $('#ride').onclick = ride;
  $('#jump').onclick = jump;
  $('#tour').onclick = () => playTour();
  $('#back').onclick = goHome;
  $('#prevPlace').onclick = () => nextPlace(-1);
  $('#nextPlace').onclick = () => nextPlace(1);
  soundButton.onclick = sound.toggle;
  $('#photo').onclick = () => startPhoto();
  $('#live').onclick = stopPhoto;
  moodButtons.forEach(b => b.onclick = () => setMood(b.dataset.mood));
  $('#places').onclick = () => { dismiss(); atlas.showModal(); };
  $('#closeAtlas').onclick = () => atlas.close();
  atlas.onclick = e => {
    if (e.target !== atlas) return;
    const r = atlas.getBoundingClientRect();
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) atlas.close();
  };
  PLACES.forEach((place, index) => {
    const b = document.createElement('button');
    const key = document.createElement('kbd'), name = document.createElement('span'), detail = document.createElement('small');
    key.textContent = index + 1;
    name.textContent = place.name;
    detail.textContent = place.en.split(',')[0];
    name.append(detail);
    b.append(key, name);
    b.onclick = () => visit(place.id);
    $('#landmarks').append(b);
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (button && e.detail) button.blur();
  });
  addEventListener('resize', resize);
  el.addEventListener('webglcontextlost', () => { stopped = true; unavailable(); });

  function frame(dt) {
    if (stopped) return;
    if (camera.active) return camera.render();
    let step = dt;
    if (mode === 'tour') {
      if (tour.paused) {
        if (!manual && !moved && !inspecting && !rig.flying) return;
        step = 0;
      }
      tour.advance(step);
      time = tour.clock;
    } else time += step;

    if (rig.flying) rig.advance(dt);
    else if (mode === 'tour' && !inspecting) rig.setView(tour.view(cam.aspect));
    else if (mode === 'jump') {
      jumpGame.advance(step);
      rig.setView(jumpGame.view(cam.aspect));
    } else if (mode === 'tram') tram(dt);
    else rig.orbit(dt, mode, drag !== null);

    if (step > 0 || first || manual || moved || inspecting) world.step(time, step, mode, calm);
    moved = false;
    rig.focus(first || (mode === 'tour' && !inspecting) || mode === 'jump' || mode === 'tram', dt);
    world.render(dt);
    $('#photo').disabled = rig.flying || world.changing;
    first = false;
    if (mode === 'tour' && tour.finished && !tour.paused && !manual) {
      enter('globe');
      allowOrbit();
      hintTimer = setTimeout(hint, 450);
    }
  }

  resize();
  enter('globe');
  rig.setView(homeView(cam.aspect));
  allowOrbit();
  const initial = query.has('tour') ? 'dusk' : Object.hasOwn(MOODS, requested) ? requested : localMood;
  world.applyMood(initial);
  showMood(initial);
  if (query.has('tour')) playTour(Number(query.get('tour')) || 0);
  else if (query.has('place')) visit(query.get('place'), true);
  frame(0);

  let previous = performance.now();
  function loop(now) {
    if (stopped) return;
    const raw = Math.max(0, (now - previous) / 1000);
    previous = now;
    if (!document.hidden && !atlas.open) {
      frame(Math.min(.075, raw));
      if (!camera.active && !(mode === 'tour' && tour.paused) && !query.has('dpr') && raw > 0 && raw < .25) {
        pace += (raw - pace) * .04;
        if (++samples > 90 && pace > .027 && renderer.getPixelRatio() > .72) {
          quality = Math.max(.7, renderer.getPixelRatio() - .18);
          samples = 0;
          resize();
        }
      }
    }
    requestAnimationFrame(loop);
  }
  window.globe = {
    frame, shake, visit, ride, jump, playTour, seekTour, toggleTour,
    get tourTime() { return tour.time; }, get paused() { return tour.paused; }, get mode() { return mode; },
    setMood: name => setMood(name, true), applyMood: world.applyMood, MOODS,
    startPhoto: () => startPhoto(true), stopPhoto, photo: camera.photo, glass, bloom,
    scene, up, snow, renderer, cam, ctl, goHome
  };
  sound.connect(showAudio, !manual && !query.has('muted'));
  $('#controls').hidden = false;
  body.classList.add('ready');
  if (!manual) {
    requestAnimationFrame(loop);
    if (mode === 'globe') hintTimer = setTimeout(hint, 1250);
  }
}

function boot() {
  try { start(); }
  catch (error) { unavailable(); console.error(error); }
}
// Let the opening mark paint before the procedural textures are baked.
if (manual) boot();
else requestAnimationFrame(() => requestAnimationFrame(boot));
