import { rosePath } from './rose.js';

const rose = new Path2D(rosePath);
const ink = '#ac3540';
const date = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Oslo', day: '2-digit', month: '2-digit', year: 'numeric'
});

function cancellation(c, x, y, radius, when) {
  c.save();
  c.translate(x, y);
  c.rotate(-.15);
  c.scale(radius, radius);
  c.globalAlpha = .87;
  c.strokeStyle = c.fillStyle = ink;
  c.lineWidth = .024;
  for (const r of [1, .935, .648]) {
    c.beginPath();
    c.arc(0, 0, r, 0, 2 * Math.PI);
    c.stroke();
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 24px sans-serif';
  for (const [text, side, spacing] of [['OSLO', -1, .37], ['NORGE', 1, .32]]) {
    for (let i = 0; i < text.length; i++) {
      c.save();
      c.rotate(-side * (i - (text.length - 1) / 2) * spacing);
      c.translate(0, side * .80);
      c.scale(.01, .01);
      c.fillText(text[i], 0, 1);
      c.restore();
    }
    c.beginPath();
    c.arc(side * .79, 0, .048, 0, Math.PI * 2);
    c.fill();
  }
  c.save();
  c.translate(-.29, -.48);
  c.scale(.58 / 15, .58 / 15);
  c.fill(rose);
  c.restore();
  c.save();
  c.translate(0, .3);
  c.scale(.01, .01);
  c.font = 'bold 16px monospace';
  c.fillText(date.format(when).replaceAll('/', '.'), 0, 0);
  c.restore();
  // Ink trails left by the rollers.
  for (let i = -1; i <= 1; i++) {
    const y = .2 * i - .07;
    c.beginPath();
    c.moveTo(-2.53, y);
    c.bezierCurveTo(-2.05, y - .32, -1.65, y + .32, -1.05, y);
    c.stroke();
  }
  c.restore();
}

// Compose at the actual capture resolution. The same canvas is used for the
// preview and download so the greeting fits exactly as displayed.
export function printCard(out, image, greeting, place, when) {
  const w = image.width, h = image.height;
  const rim = Math.round(w * .026);
  const footer = Math.round(w * (w >= h ? .137 : .174));
  out.width = w + 2 * rim;
  out.height = h + rim + footer;
  const c = out.getContext('2d');
  c.fillStyle = '#fcf5e6';
  c.fillRect(0, 0, out.width, out.height);
  c.drawImage(image, rim, rim);

  const left = rim + w * .009, top = h + rim, r = footer * .391;
  const stampX = w + rim - r * 1.15;
  cancellation(c, stampX, top + footer * .5, r, when);
  const line = greeting.trim() || '오슬로에서 안부 전합니다';
  const width = stampX - r * 2.76 - left;
  c.fillStyle = '#33272a';
  c.textBaseline = 'middle';
  const font = ' "Iowan Old Style", Baskerville, Georgia, "Apple SD Gothic Neo", "Malgun Gothic", serif';
  const size = Math.round(.392 * footer);
  c.font = 'italic ' + size + 'px' + font;
  if (c.measureText(line).width > width) {
    // A long dedication can wrap over two lines. Find a balanced break for
    // strings with spaces and fall back to a single line for one long word.
    const spaces = Array.from(line.matchAll(/\s+/g), m => m.index);
    const mid = spaces.sort((a, b) => Math.abs(a - line.length / 2) - Math.abs(b - line.length / 2))[0];
    if (mid) {
      c.font = 'italic ' + Math.round(.236 * footer) + 'px' + font;
      c.fillText(line.slice(0, mid), left, top + footer * .235, width);
      c.fillText(line.slice(mid).trimStart(), left, top + footer * .5, width);
    } else c.fillText(line, left, top + footer * .39, width);
  } else c.fillText(line, left, top + footer * .39, width);

  const unit = Math.round(footer * .116);
  c.fillStyle = ink;
  c.translate(left, top + footer * .742);
  c.save();
  c.scale(unit / 15, unit / 15);
  c.translate(0, -7.5);
  c.fill(rose);
  c.restore();
  c.font = '600 ' + unit + 'px "Avenir Next", sans-serif';
  c.letterSpacing = (unit * .12) + 'px';
  c.fillText(place.toUpperCase(), unit * 1.6, 0, width - unit * 1.6);
}

export function download(canvas, filename, done) {
  canvas.toBlob(blob => {
    if (!blob) { done(false); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    done(true);
  }, 'image/png');
}
