import { PLACES } from './city.js';
import { STOPS, DURATION, stopIndex, TOUR_ORIGIN, TOUR_JUMP, tourView } from './views.js';
import { sound } from './sound.js';

const timecode = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const labels = STOPS.map(stop => stop.title || PLACES.find(place => place.id === stop.id).name);

export function grandTour(world, calm, actions) {
  const $ = id => document.getElementById(id);
  const play = $('play');
  let at = 0, clock = 0, index = -1, paused = false;
  const chapters = STOPS.map((stop, i) => {
    const button = document.createElement('button');
    const title = labels[i] + ' · ' + timecode(stop.time);
    button.title = title;
    button.setAttribute('aria-label', title);
    button.onclick = () => actions.seek(stop.time);
    $('chapters').append(button);
    return button;
  });
  function display() {
    const current = stopIndex(at);
    if (current !== index) {
      index = current;
      $('stopName').textContent = labels[index];
      chapters.forEach((button, i) => {
        if (i === index) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
        button.style.setProperty('--played', i < index ? '100%' : '0%');
      });
      $('previous').title = labels[Math.max(0, index - 1)];
      $('next').title = labels[index + 1] ?? '글로브로 돌아가기';
    }
    const start = STOPS[index].time, end = STOPS[index + 1]?.time ?? DURATION;
    const fraction = Math.max(0, Math.min(1, (at - start) / (end - start)));
    chapters[index].style.setProperty('--played', (fraction * 100).toFixed(2) + '%');
    const stamp = timecode(at);
    if ($('elapsed').textContent !== stamp) $('elapsed').textContent = stamp;
  }

  function pause(value) {
    paused = value;
    const title = paused ? '투어 재생' : '투어 일시정지';
    play.title = title;
    play.setAttribute('aria-label', title);
    play.querySelector('use').setAttribute('href', paused ? '#playIcon' : '#pauseIcon');
  }
  function updateWorld(previous) {
    const crossed = time => previous < time && at >= time;
    const mood = at >= 46.8 ? 'night' : 'dusk';
    if (world.mood !== mood || world.changing) world.applyMood(mood);
    if (crossed(5.7)) world.shake(1, 0, false);
    if (crossed(27)) sound.ding();
    if (crossed(57.72)) world.shake(.6, .04, true);
    const up = world.up;
    if (at >= 39.6 && at < 46.8) up.positionJump(Math.max(0, at - TOUR_JUMP), 143);
    else if (up.jumper.visible) up.cancelJump();
    display();
  }
  function seek(t) {
    at = clock = Math.max(0, Math.min(DURATION, t));
    world.settle();
    updateWorld(at);
    if (at >= 57.72) {
      world.shake(.6, .04, true);
      world.advanceSnow(TOUR_ORIGIN + at, at - 57.72);
    } else if (at >= 5.7 && at < 12) {
      world.shake(1, 0, false);
      world.advanceSnow(TOUR_ORIGIN + at, at - 5.7);
    }
  }
  function advance(dt) {
    if (paused) return;
    const previous = at;
    clock = Math.min(DURATION, clock + dt);
    // The chapter, pose and camera must agree at cuts even for fractional frames.
    at = Math.round(clock * 1e6) / 1e6;
    updateWorld(previous);
  }
  function step(direction) {
    if (direction === 1 && index === STOPS.length - 1) actions.exit();
    else actions.seek(STOPS[Math.max(0, index + direction)].time);
  }
  play.onclick = actions.toggle;
  $('previous').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  return {
    get paused() { return paused; },
    get time() { return at; },
    get name() { return labels[index]; },
    get clock() { return TOUR_ORIGIN + at; },
    get finished() { return at >= DURATION - 1e-6; },
    view: aspect => tourView(world.up, at, aspect, calm),
    advance, pause, seek, step
  };
}
