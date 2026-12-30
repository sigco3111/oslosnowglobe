import { RECORD, RUN, TOUCHDOWN, scoreJump } from './skier.js';
import { jumpView } from './views.js';

const storageKey = 'oslo:holmenkollen:best';

export function skiJump(world, calm, retry) {
  const { up } = world;
  const $ = id => document.getElementById(id);
  const meter = $('meter'), mark = meter.querySelector('i');
  const takeoff = $('takeoff'), cue = $('cue'), best = $('best');
  let elapsed, markTime, metres, landed, high = 0;
  try { high = Math.min(145.5, Math.max(0, Number(localStorage.getItem(storageKey)) || 0)); } catch {}

  function start() {
    elapsed = -.65;
    markTime = null;
    metres = 72;
    landed = false;
    up.positionJump(0, metres);
    best.hidden = true;
    meter.hidden = false;
    mark.style.left = '0%';
    cue.textContent = '표식이 금색에 닿을 때 점프하세요';
    takeoff.disabled = false;
    takeoff.classList.remove('now');
    takeoff.textContent = '점프';
  }

  function press() {
    if (landed) return retry();
    if (markTime !== null || elapsed < 0 || elapsed > RUN + .12) return;
    markTime = elapsed;
    metres = scoreJump(elapsed);
    cue.textContent = metres > RECORD ? '완벽한 도약!' : elapsed < RUN - .2 ? '너무 이른 도약' : '홉!';
    takeoff.disabled = true;
    takeoff.textContent = '비행 중';
  }

  function finish() {
    landed = true;
    const pb = markTime !== null && metres > high;
    if (pb) {
      high = metres;
      try { localStorage.setItem(storageKey, String(high)); } catch {}
    }
    cue.textContent = metres.toFixed(1) + ' m' + (markTime === null ? ' · 도약 실패' : metres > RECORD ? ' · 언덕 기록!' : pb ? ' · 개인 최고 기록' : '');
    meter.hidden = true;
    best.hidden = false;
    best.textContent = high ? '최고 ' + high.toFixed(1) + ' m  ·  목표 ' + RECORD + ' m' : '표식이 금색에 닿을 때 누르세요';
    takeoff.textContent = '다시 도전';
    takeoff.disabled = false;
    if (metres > RECORD) world.shake(.23, 0, false);
  }

  function advance(dt) {
    elapsed = Math.min(7.2, elapsed + dt);
    up.positionJump(Math.max(0, elapsed), metres);
    if (!landed && elapsed >= TOUCHDOWN) finish();
    if (landed) return;
    const progress = Math.min(1, Math.max(0, (markTime ?? elapsed) / RUN));
    mark.style.left = (100 * progress).toFixed(2) + '%';
    takeoff.classList.toggle('now', markTime === null && elapsed >= RUN - .21 && elapsed <= RUN + .12);
    if (markTime === null && elapsed > RUN + .12 && !takeoff.disabled) {
      cue.textContent = '끝을 놓쳤습니다';
      takeoff.textContent = '비행 중';
      takeoff.disabled = true;
    }
  }

  takeoff.onclick = press;
  return { press, start, advance, view: aspect => jumpView(up.jumper, elapsed, aspect, calm) };
}
