// renderer-sky.js — the night above the rim: graded sky, the Milky Way,
// a fat harvest moon, drifting cloud shelves and far mesas. Parallax is
// tied to the canyon's bend so the whole sky swings as you turn.

import { W, H, TAU, hash, glow, vgrad, clamp } from './painter.js';
import { centerAt } from './canyon-world.js';

const STARS = Array.from({ length: 340 }, (_, i) => ({
  x: hash(i * 3 + 1) * 1900, y: hash(i * 3 + 2) ** 1.4 * 380,
  r: 0.6 + hash(i * 3 + 3) * 1.7, tw: hash(i + 90) * TAU,
  warm: hash(i + 7) > 0.78,
}));

export function drawSky(ctx, plane, t, dawn = 0) {
  const swing = -(centerAt(plane.z + 700) - centerAt(plane.z)) * 0.55 - plane.x * 0.12;

  // Sky: ink at the zenith, teal in the middle, lamp-amber where the
  // canyon swallows the horizon. Dawn missions bleed rose into it.
  ctx.fillStyle = vgrad(ctx, 0, 430, [
    [0, '#070d22'], [0.34, '#10224a'], [0.58, '#173d63'],
    [0.78, dawn > 0.4 ? '#5a3a5e' : '#1d5a6b'],
    [0.92, dawn > 0.4 ? '#c96a4a' : '#7a6a52'],
    [1, dawn > 0.4 ? '#ffb066' : '#d99a58'],
  ]);
  ctx.fillRect(0, 0, W, H);

  // Milky Way — a tilted river of faint dust.
  ctx.save();
  ctx.translate(W / 2 + swing * 0.3, 120); ctx.rotate(-0.42);
  for (let i = 0; i < 240; i++) {
    const x = (hash(i * 7) - 0.5) * 1500;
    const y = (hash(i * 7 + 1) + hash(i * 7 + 2) - 1) * 62;
    ctx.fillStyle = `rgba(205,225,255,${0.05 + hash(i) * 0.16})`;
    ctx.beginPath(); ctx.arc(x, y, 0.7 + hash(i + 3) * 2.2, 0, TAU); ctx.fill();
  }
  const dust = ctx.createLinearGradient(0, -80, 0, 80);
  dust.addColorStop(0, 'rgba(160,190,240,0)');
  dust.addColorStop(0.5, 'rgba(170,200,245,0.13)');
  dust.addColorStop(1, 'rgba(160,190,240,0)');
  ctx.fillStyle = dust; ctx.fillRect(-800, -80, 1600, 160);
  ctx.restore();

  // Stars, twinkling, wrapping as the sky swings.
  for (const s of STARS) {
    const x = ((s.x + swing * 0.45) % 1900 + 1900) % 1900 - 310;
    const a = clamp(0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + s.tw)), 0, 1) * (1 - s.y / 520);
    ctx.fillStyle = s.warm ? `rgba(255,220,170,${a})` : `rgba(220,235,255,${a})`;
    ctx.beginPath(); ctx.arc(x, s.y, s.r, 0, TAU); ctx.fill();
    if (s.r > 1.9) {   // the bright ones get a four-point sparkle
      ctx.strokeStyle = `rgba(220,235,255,${a * 0.55})`; ctx.lineWidth = 1;
      const k = s.r * 5;
      ctx.beginPath();
      ctx.moveTo(x - k, s.y); ctx.lineTo(x + k, s.y);
      ctx.moveTo(x, s.y - k); ctx.lineTo(x, s.y + k);
      ctx.stroke();
    }
  }

  drawMoon(ctx, 798 + swing * 0.35, 146 - dawn * 30, 54, t);
  drawClouds(ctx, swing, t, dawn);
  drawMesas(ctx, swing, plane);
}

function drawMoon(ctx, x, y, r, t) {
  glow(ctx, x, y, r * 3.4, 'rgba(255,232,180,0.50)', 'rgba(255,210,140,0)');
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.3, r * 0.1, x, y, r);
  body.addColorStop(0, '#fff8e2'); body.addColorStop(0.62, '#f3dfae');
  body.addColorStop(0.92, '#d9b97e'); body.addColorStop(1, '#b9925a');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  // Seas and craters, kept soft so she stays a lamp, not a golf ball.
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  const seas = [[-0.3, -0.18, 0.34], [0.22, 0.3, 0.26], [0.38, -0.32, 0.2], [-0.05, 0.52, 0.18], [-0.52, 0.28, 0.16]];
  for (const [dx, dy, dr] of seas) {
    const g = ctx.createRadialGradient(x + dx * r, y + dy * r, 0, x + dx * r, y + dy * r, dr * r);
    g.addColorStop(0, 'rgba(178,148,102,0.55)'); g.addColorStop(1, 'rgba(178,148,102,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 26; i++) {
    const a = hash(i * 11) * TAU, d = Math.sqrt(hash(i * 11 + 1)) * r * 0.86;
    const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, cr = 2 + hash(i + 5) * 6;
    ctx.strokeStyle = 'rgba(160,128,82,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0.4, TAU - 0.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,230,0.65)';
    ctx.beginPath(); ctx.arc(cx, cy, cr, TAU - 0.6, TAU + 0.4); ctx.stroke();
  }
  ctx.restore();
  // A slow halo ring, the kind that means weather coming.
  ctx.strokeStyle = `rgba(255,230,180,${0.10 + Math.sin(t * 0.4) * 0.03})`;
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(x, y, r * 1.55, 0, TAU); ctx.stroke();
}

function drawClouds(ctx, swing, t, dawn) {
  const shelves = [
    { y: 74, s: 1.15, sp: 3, a: 0.5 }, { y: 150, s: 0.8, sp: 5, a: 0.42 },
    { y: 216, s: 1.35, sp: 7, a: 0.34 }, { y: 268, s: 0.65, sp: 9, a: 0.3 },
  ];
  shelves.forEach((sh, si) => {
    for (let i = 0; i < 5; i++) {
      const span = 1750;
      let x = (hash(si * 31 + i * 7) * span + swing * (0.5 + si * 0.14) + t * sh.sp) % span;
      if (x < 0) x += span;
      x -= 260;
      const y = sh.y + (hash(i + si * 9) - 0.5) * 26;
      const w = (190 + hash(i * 3 + si) * 210) * sh.s, h = 17 * sh.s;
      // Moonlit top, ink belly, amber under-rim from the canyon glow.
      for (const [dy, col, k] of [[5, `rgba(16,26,54,${sh.a})`, 1], [0, `rgba(46,66,110,${sh.a})`, 0.96], [-4, `rgba(150,175,220,${sh.a * 0.55})`, 0.8]]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        for (let b = 0; b < 7; b++) {
          const bx = x + (b / 6 - 0.5) * w * k;
          const br = h * (0.7 + Math.sin(b / 6 * Math.PI) * 0.9 + hash(b + i * 13 + si) * 0.35);
          ctx.ellipse(bx, y + dy, w * 0.13, br, 0, 0, TAU);
        }
        ctx.fill();
      }
      ctx.fillStyle = dawn > 0.4 ? 'rgba(255,150,90,0.20)' : 'rgba(255,180,100,0.13)';
      ctx.beginPath(); ctx.ellipse(x, y + h * 0.95, w * 0.42, h * 0.32, 0, 0, TAU); ctx.fill();
    }
  });
}

// Far mesas standing in the haze beyond the rim, two depths of purple.
function drawMesas(ctx, swing, plane) {
  const layers = [
    { base: 372, h: 96, col: '#2c3560', rim: 'rgba(255,190,120,0.35)', par: 0.7, seed: 40 },
    { base: 398, h: 128, col: '#1d2547', rim: 'rgba(255,178,104,0.45)', par: 1.0, seed: 90 },
  ];
  for (const L of layers) {
    const off = ((swing * L.par - plane.z * 0.012 * L.par) % 460 + 460) % 460;
    for (let i = -1; i < 5; i++) {
      const id = i + Math.floor((plane.z * 0.012 * L.par - swing * L.par) / 460) + L.seed;
      const x = i * 460 - off + hash(id) * 90;
      const w = 250 + hash(id + 1) * 230, h = L.h * (0.65 + hash(id + 2) * 0.6);
      const top = L.base - h, flat = w * (0.42 + hash(id + 3) * 0.2);
      ctx.fillStyle = L.col;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, L.base + 40);
      ctx.lineTo(x - flat / 2 - 26, top + h * 0.34);
      ctx.lineTo(x - flat / 2, top + 6);
      ctx.lineTo(x - flat * 0.18, top);
      ctx.lineTo(x + flat * 0.3, top + 4);
      ctx.lineTo(x + flat / 2, top + 10);
      ctx.lineTo(x + flat / 2 + 34, top + h * 0.42);
      ctx.lineTo(x + w / 2, L.base + 40);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = L.rim; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - flat / 2, top + 6); ctx.lineTo(x - flat * 0.18, top);
      ctx.lineTo(x + flat * 0.3, top + 4); ctx.lineTo(x + flat / 2, top + 10);
      ctx.stroke();
      // a window or two still lit in the far country
      if (hash(id + 5) > 0.45) {
        const wx = x + (hash(id + 6) - 0.5) * flat * 0.7;
        glow(ctx, wx, top + h * 0.55, 13, 'rgba(255,190,100,0.8)');
        ctx.fillStyle = '#ffd98c'; ctx.fillRect(wx - 1.6, top + h * 0.55 - 2, 3.2, 4);
      }
    }
  }
}
