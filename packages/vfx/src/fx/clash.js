// Screen-aligned telegraph signal and clash flash overlay helpers.
// Position, exposure, and timing follow the actual target chest position.
import { clamp, smooth, TAU } from '@arcforge2/core';

const color = (c, k) => `rgba(${c},${clamp(k, 0, 1)})`;
const YELLOW = '255,186,54';
const AMBER = '255,109,18';
const HOT = '255,248,197';
const MINT = '99,255,235';

function halo(c, size, tone, k) {
  const f = c.createRadialGradient(0, 0, 0, 0, 0, size);
  f.addColorStop(0, color(tone, k));
  f.addColorStop(0.18, color(tone, k * 0.58));
  f.addColorStop(1, color(tone, 0));
  c.fillStyle = f;
  c.fillRect(-size, -size, 2 * size, 2 * size);
}

function ray(c, half, width, tone, k) {
  const grad = c.createLinearGradient(-half, 0, half, 0);
  grad.addColorStop(0, color(tone, 0));
  grad.addColorStop(0.23, color(tone, k * 0.43));
  grad.addColorStop(0.5, color(tone, k));
  grad.addColorStop(0.77, color(tone, k * 0.43));
  grad.addColorStop(1, color(tone, 0));
  c.fillStyle = grad;
  c.beginPath();
  c.moveTo(-half, 0);
  c.lineTo(0, -width);
  c.lineTo(half, 0);
  c.lineTo(0, width);
  c.closePath();
  c.fill();
}

function lightning(c, l, r, core, light, strength) {
  c.save();
  c.scale(1, 0.22);
  halo(c, r * 1.55, light, strength * 0.69);
  c.restore();
  ray(c, l, 7.3, light, strength * 0.31);
  ray(c, l * 0.92, 2.4, light, strength * 0.84);
  ray(c, l * 0.97, 1.41, core, strength);
  ray(c, l * 0.67, 1.3, core, strength * 0.82);
}

function glint(c, sz, tone, level) {
  c.scale(sz, sz);
  c.beginPath();
  c.moveTo(0, -0.72);
  c.lineTo(0.09, -0.106);
  c.lineTo(1.37, 0);
  c.lineTo(0.09, 0.106);
  c.lineTo(0, 0.72);
  c.lineTo(-0.09, 0.106);
  c.lineTo(-1.37, 0);
  c.lineTo(-0.09, -0.106);
  c.closePath();
  c.fillStyle = color(tone, level);
  c.fill();
}

/**
 * Compute pure mathematical signal/clash metrics without requiring a Canvas 2D context.
 * Useful for headless verification and GPU quad fallback rendering.
 */
export function computeSignalMetrics(view, span, q, armed, primary, calm) {
  const ui = clamp(view.h / 812, 0.67, 1.4);
  const kick = (1 - smooth((q.age - 0.3) / 12)) * (q.left < 0 ? 0 : 1);
  const progress = q.charge;
  const late = smooth((progress - 0.6) / 0.4);
  const size = clamp(span * (q.heavy ? 0.28 : 0.233), 23 * ui, 51 * ui) / ui;
  const lens = primary ? 1 : 0.7;
  const energy = (calm ? 0.67 : 1) * lens;
  const sweep = energy * (0.17 + 0.83 * kick + 0.16 * late);
  const extent = Math.min((view.w * 0.76) / ui, 1050) * (0.1 + (0.94 + progress * 0.2) * kick);
  const bracketRadius = size * (1.19 - 0.61 * smooth(progress));
  return {
    ui,
    kick,
    progress,
    late,
    size,
    energy,
    sweep,
    extent,
    bracketRadius,
    core: armed ? MINT : HOT,
    tone: armed ? '68,235,238' : YELLOW,
    haloTone: armed ? MINT : AMBER,
  };
}

/**
 * Compute pure mathematical clash burst metrics for a given age and event.
 */
export function computeClashMetrics(view, age, e) {
  const t = smooth(age / 0.55);
  const radius = Math.min(view.h, view.w);
  const calm = view.opts?.shake === false && view.opts?.cinematic === false;
  const k = (1 - t) * (calm ? 0.63 : 1) * (e.heavy ? 1 : 0.87);
  const rays = [];
  if (!calm && k >= 0.01) {
    for (let i = 0; i < 13; i++) {
      rays.push({
        angle: i * 2.39 + (e.n ?? 0) * 0.19,
        offset: radius * (0.07 + t * 0.4) * (1 + 0.23 * Math.sin(i * 3.1)),
        half: radius * (0.055 + 0.09 * t),
        width: 1.6,
        tone: i % 2 ? HOT : '255,139,214',
        alpha: k * 0.74,
      });
    }
  }
  return {
    visible: k >= 0.01,
    t,
    radius,
    calm,
    intensity: k,
    haloRadius: radius * (0.08 + 0.26 * t),
    streakExtent: radius * (0.42 + 1.2 * t),
    rays,
  };
}

/**
 * Draw an incoming-attack telegraph signal onto a 2D overlay canvas context.
 */
export function drawSignal(c, x, y, view, span, q, armed, enabled, primary, calm) {
  const m = computeSignalMetrics(view, span, q, armed, primary, calm);
  c.save();
  c.translate(x, y);
  c.scale(m.ui, m.ui);
  c.globalCompositeOperation = 'lighter';
  halo(c, m.size * (1.26 + 1.87 * m.kick), m.haloTone, (0.35 + 0.25 * m.kick) * m.energy);
  lightning(c, m.extent, m.size * 2.1, m.core, m.tone, m.sweep);
  c.rotate(Math.PI * 0.5);
  lightning(c, m.extent * 0.43, m.size * 1.12, m.core, m.tone, m.sweep * 0.93);
  c.rotate(-Math.PI * 0.5);
  c.save();
  glint(c, m.size * (0.53 + m.kick * 0.82 + m.late * 0.32), m.core, (0.53 + 0.57 * m.kick) * m.energy);
  c.restore();
  if (m.kick > 0.05 && !calm) {
    c.save();
    c.rotate(0.41);
    ray(c, 67, 1.1, m.tone, m.kick * 0.85);
    c.rotate(-0.82);
    ray(c, 93, 0.92, m.tone, m.kick * 0.73);
    c.restore();
  }
  c.globalCompositeOperation = 'source-over';
  const r = m.bracketRadius;
  c.save();
  c.rotate(0.7854);
  for (let pass = 0; pass < 2; pass++) {
    c.lineWidth = pass ? 2.45 : 5.6;
    c.lineJoin = 'round';
    c.strokeStyle = pass ? color(m.core, 0.9) : '#23140988';
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      c.moveTo(-r, -r * 0.54);
      c.lineTo(-r, -r);
      c.lineTo(-r * 0.54, -r);
      c.stroke();
      c.rotate(Math.PI * 0.5);
    }
  }
  c.restore();
  if (!armed && enabled && primary) {
    c.beginPath();
    c.arc(0, 0, r * 1.04, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - m.progress));
    c.lineWidth = 2.35;
    c.strokeStyle = color(YELLOW, 0.97);
    c.stroke();
  }
  c.restore();
}

/**
 * Draw a blade clash / parry impact burst onto a 2D overlay canvas context.
 */
export function drawClash(c, x, y, view, age, e) {
  const m = computeClashMetrics(view, age, e);
  if (!m.visible) return;
  const { t, radius, intensity: k } = m;
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = 'lighter';
  halo(c, m.haloRadius, e.heavy ? '170,97,255' : '255,155,74', k * 0.69);
  c.save();
  c.rotate(-0.12);
  lightning(c, m.streakExtent, radius * 0.35, '255,237,224', '255,128,62', k);
  c.rotate(0.24);
  ray(c, radius * (0.47 + t * 0.88), 2.9, '255,133,232', k * 0.79);
  c.restore();
  c.save();
  glint(c, radius * (0.103 + 0.118 * t), '255,250,208', k);
  c.restore();
  for (const r of m.rays) {
    c.save();
    c.rotate(r.angle);
    c.translate(r.offset, 0);
    ray(c, r.half, r.width, r.tone, r.alpha);
    c.restore();
  }
  c.restore();
}
