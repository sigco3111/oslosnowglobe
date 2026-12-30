import * as THREE from 'three';
import { MOODS } from './world.js';
import { Photo } from './photo.js';
import { download, printCard } from './postcard.js';

export function photography(world, ctl, { resize, focus, toast, compact, query }) {
  const { renderer, cam, live, snow, scene, up, globe, glass, aurora } = world;
  const photo = new Photo(renderer);
  const goal = Math.max(3, Number(query.get('spp')) || 300);
  const $ = id => document.getElementById(id);
  const dialog = $('paper'), preview = $('print'), caption = $('greeting');
  const refine = $('refine'), status = refine.querySelector('b');
  const negative = document.createElement('canvas');
  let active = false, developing = false, warm = 0, place, when, allowOrbit;
  const previous = new THREE.Vector3(), orientation = new THREE.Quaternion();

  function start(label, movable, developNow = false) {
    if (active || world.changing) return;
    active = true;
    allowOrbit = movable;
    place = label;
    when = new Date();
    ctl.autoRotate = false;
    ctl.enabled = movable;
    document.body.classList.add('photo');
    $('develop').hidden = false;
    resize();
    finishRefinement();
    world.render(0);
    if (developNow) refine.click();
  }
  function stop() {
    if (!active) return;
    if (dialog.open) dialog.close();
    // Dialog dismissal restores focus to the Postcard button. Release it before
    // hiding the toolbar so a quick Space goes to the tour or the ski jump.
    if ($('develop').contains(document.activeElement)) document.activeElement.blur();
    finishRefinement();
    active = false;
    document.body.classList.remove('photo');
    $('develop').hidden = true;
    resize();
    world.render(0);
  }
  function finishRefinement() {
    glass.photo = null;
    developing = false;
    warm = 0;
    status.textContent = '현상';
    refine.disabled = false;
    refine.setAttribute('aria-pressed', 'false');
    refine.title = '패스트레이싱으로 사진 현상';
  }
  refine.onclick = () => {
    if (developing) {
      finishRefinement();
      world.render(0);
      return;
    }
    developing = true;
    status.textContent = '준비 중…';
    refine.setAttribute('aria-pressed', 'true');
    refine.title = '즉석 사진으로 돌아가기';
  };

  function render() {
    if (dialog.open) return;
    previous.copy(cam.position);
    orientation.copy(cam.quaternion);
    if (allowOrbit) ctl.update();
    const moved = previous.distanceTo(cam.position) > 1e-5 || Math.abs(orientation.dot(cam.quaternion)) < .99999999;
    if (moved) { world.cab.visible = false; focus(true); }
    if (!developing) {
      if (moved) world.render(0);
      return;
    }
    try {
      warm++;
      if (warm < 4) return;
      if (warm === 4) {
        const pixels = renderer.domElement.width * renderer.domElement.height;
        const scale = Number(query.get('scale')) || Math.min(1, Math.sqrt((compact ? 1.1e6 : 2.3e6) / pixels));
        photo.start({ room: live.snapshot(), flakes: snow.mesh, scene, up, globe, aurora,
          aur: MOODS[world.mood].aur, cam, foc: glass.u.foc.value, ap: glass.u.ap.value, scale });
      } else if (moved) {
        glass.photo = null;
        photo.move(cam, glass.u.foc.value, glass.u.ap.value);
      }
      const n = Math.floor(photo.samples);
      if (n >= goal) return;
      photo.sample();
      photo.sample();
      const complete = photo.samples >= goal;
      if (photo.samples >= 3) glass.photo = photo.texture;
      status.textContent = complete ? '현상 완료' : '추적 ' + Math.floor(photo.samples * 100 / goal) + '%';
      if (moved || complete || warm % 6 === 0) world.render(0);
    } catch (err) {
      console.warn('Path tracing stopped', err);
      finishRefinement();
      world.render(0);
      toast('메모리가 부족합니다. 즉석 사진은 그대로 저장할 수 있습니다.');
    }
  }
  function capture() {
    world.render(0);
    negative.width = renderer.domElement.width;
    negative.height = renderer.domElement.height;
    negative.getContext('2d').drawImage(renderer.domElement, 0, 0);
    return negative;
  }
  function save(image, type) {
    download(image, 'oslo-' + type + '-' + world.mood + '.png', ok => {
      if (!ok) toast('사진을 저장하지 못했습니다. 창을 조금 줄여 보세요.');
    });
  }
  function updateCard() {
    printCard(preview, negative, caption.value, place, when);
  }
  $('save').onclick = () => save(capture(), 'snow-globe');
  $('postcard').onclick = () => {
    capture();
    updateCard();
    dialog.showModal();
    $('closePrint').focus();
  };
  caption.oninput = updateCard;
  $('closePrint').onclick = () => dialog.close();
  $('sendPrint').onclick = () => save(preview, 'postcard');
  dialog.onclose = () => { preview.width = negative.width = 1; };
  return { get active() { return active; }, start, stop, render, photo, finishRefinement };
}
