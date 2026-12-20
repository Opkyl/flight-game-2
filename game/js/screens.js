// screens.js — the painted boards between flights: the title with its
// three sortie cards, the logbook page when you land, the quiet one when
// you do not, and pause. All of them float over the living canyon.

import { W, H, TAU, INK, plate, rr, text, caption, numerals, fmt, clock, glow, poly, clamp } from './painter.js';
import { MISSIONS, starRating } from './missions.js';

export const cardRect = i => ({ x: 62 + i * 396, y: 448, w: 372, h: 196 });
export const inRect = (p, r) => p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function veil(ctx, top = 0.42, bottom = 0.72) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `rgba(5,9,22,${top})`);
  g.addColorStop(0.45, 'rgba(5,9,22,0.10)');
  g.addColorStop(1, `rgba(5,9,22,${bottom})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function goldText(ctx, s, x, y, size, spacing = 0) {
  ctx.save();
  ctx.font = `bold ${size}px Georgia, serif`;
  const g = ctx.createLinearGradient(0, y - size * 0.6, 0, y + size * 0.6);
  g.addColorStop(0, '#fff3d0'); g.addColorStop(0.42, '#ffd98c');
  g.addColorStop(0.72, '#e09a2e'); g.addColorStop(1, '#a86a1e');
  ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 5;
  text(ctx, s, x, y, size, '#2a1a08', 'center', 'bold', 'Georgia, serif', spacing);
  ctx.shadowOffsetY = 0; ctx.shadowColor = 'rgba(255,180,80,0.55)'; ctx.shadowBlur = 26;
  text(ctx, s, x, y, size, g, 'center', 'bold', 'Georgia, serif', spacing);
  ctx.restore();
}

function hangingLantern(ctx, x, y, r, t, phase = 0) {
  const sway = Math.sin(t * 1.7 + phase) * 7;
  ctx.strokeStyle = 'rgba(16,14,30,0.9)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(x, y - r * 3.4);
  ctx.quadraticCurveTo(x + sway * 0.4, y - r * 1.8, x + sway, y - r * 1.15); ctx.stroke();
  const lx = x + sway;
  glow(ctx, lx, y, r * 4.6, 'rgba(255,190,95,0.85)');
  const g = ctx.createRadialGradient(lx, y, 0, lx, y, r * 1.1);
  g.addColorStop(0, '#fffbe8'); g.addColorStop(0.4, '#ffe09a');
  g.addColorStop(0.8, '#ffb648'); g.addColorStop(1, '#c95f16');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(lx, y, r * 0.82, r, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fffdf2';
  ctx.beginPath(); ctx.ellipse(lx, y + r * 0.1, r * 0.18, r * 0.42, Math.sin(t * 6 + phase) * 0.14, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(58,42,18,0.95)'; ctx.lineWidth = 2.6;
  for (const k of [-1, -0.5, 0, 0.5, 1]) {
    ctx.beginPath();
    ctx.ellipse(lx, y, Math.abs(k) * r * 0.82 + 0.6, r, 0, k < 0 ? Math.PI / 2 : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : Math.PI / 2);
    ctx.stroke();
  }
  poly(ctx, [{ x: lx - r * 0.55, y: y - r * 0.94 }, { x: lx, y: y - r * 1.32 }, { x: lx + r * 0.55, y: y - r * 0.94 }], '#3a2a12');
  ctx.strokeStyle = '#c23a52'; ctx.lineWidth = 2.4;
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath(); ctx.moveTo(lx, y + r * 1.05);
    ctx.quadraticCurveTo(lx + k * 3, y + r * 1.4, lx + k * 5 + sway * 0.4, y + r * 1.75);
    ctx.stroke();
  }
}

export function drawTitle(ctx, state, t) {
  veil(ctx, 0.38, 0.66);
  // A string of festival lanterns sagging across the top of the frame.
  ctx.strokeStyle = 'rgba(14,12,28,0.9)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-20, -6);
  ctx.quadraticCurveTo(W / 2, 74, W + 20, -6); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9;
    const x = u * W;
    const y = (1 - u) * (1 - u) * -6 + 2 * (1 - u) * u * 74 + u * u * -6;
    if (i >= 3 && i <= 5) continue;    // keep the title clear
    hangingLantern(ctx, x, y + 52, 17 - Math.abs(i - 4) * 0.7, t, i * 1.4);
  }

  caption(ctx, 'THE  SERPENT  CANYON  ·  ONE  PLANE  ·  THREE  DARK  TOWERS', W / 2, 58, 14, 'rgba(255,220,170,0.95)');
  goldText(ctx, 'CANYON', W / 2, 112, 62, 26);
  goldText(ctx, 'LANTERN RUN', W / 2, 182, 96, 6);
  // Flourish: a river line with a crescent at its heart.
  ctx.strokeStyle = 'rgba(224,178,96,0.9)'; ctx.lineWidth = 2.2;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + s * 34, 238);
    ctx.quadraticCurveTo(W / 2 + s * 170, 228, W / 2 + s * 300, 240);
    ctx.quadraticCurveTo(W / 2 + s * 360, 246, W / 2 + s * 410, 236);
    ctx.stroke();
    ctx.fillStyle = '#ffb648';
    ctx.beginPath(); ctx.arc(W / 2 + s * 418, 236, 4.5, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#f7e7c3';
  ctx.beginPath(); ctx.arc(W / 2 - 3, 238, 13, 0, TAU); ctx.fill();
  ctx.fillStyle = '#14223f';
  ctx.beginPath(); ctx.arc(W / 2 + 3, 233, 11.5, 0, TAU); ctx.fill();
  text(ctx, 'Relight the beacons before your lantern drinks the tank dry.', W / 2, 272, 20.5, 'rgba(247,231,195,0.96)', 'center', 'italic');

  MISSIONS.forEach((m, i) => missionCard(ctx, m, i, state, t));

  // Controls, on one honest line.
  const y = 682;
  plate(ctx, W / 2 - 492, y - 20, 984, 40, 12);
  const parts = [
    ['◀ ▲ ▼ ▶ / WASD', 'fly'], ['SHIFT', 'full throttle'], ['SPACE', 'brake'],
    ['DRAG', 'lean'], ['P', 'pause'], ['M', 'mute'], ['ENTER', 'take off'],
  ];
  let x = W / 2 - 462;
  ctx.textBaseline = 'middle';
  for (const [key, what] of parts) {
    ctx.font = 'bold 13.5px Verdana, sans-serif';
    const kw = ctx.measureText(key).width + 16;
    rr(ctx, x, y - 13, kw, 26, 6);
    ctx.fillStyle = '#f2ddae'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,24,0.9)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, key, x + kw / 2, y + 1, 13.5, '#2c1f0e', 'center', 'bold', 'Verdana, sans-serif');
    x += kw + 8;
    ctx.font = '15px Georgia, serif';
    text(ctx, what, x, y + 1, 15.5, 'rgba(247,231,195,0.92)', 'left', 'normal');
    x += ctx.measureText(what).width + 22;
  }
}

function missionCard(ctx, m, i, state, t) {
  const r = cardRect(i);
  const chosen = state.selected === i;
  const lift = chosen ? -12 + Math.sin(t * 2.4) * 2 : 0;
  const y = r.y + lift;
  if (chosen) glow(ctx, r.x + r.w / 2, y + r.h / 2, 270, 'rgba(255,180,80,0.38)');
  plate(ctx, r.x, y, r.w, r.h, 18);
  if (chosen) {
    rr(ctx, r.x, y, r.w, r.h, 18);
    ctx.strokeStyle = m.accent; ctx.lineWidth = 3.2; ctx.stroke();
  }
  // Painted header band with the sortie's emblem.
  ctx.save();
  rr(ctx, r.x + 5, y + 5, r.w - 10, 58, 13); ctx.clip();
  const g = ctx.createLinearGradient(r.x, y, r.x + r.w, y + 64);
  g.addColorStop(0, '#1c3054'); g.addColorStop(0.6, '#17505c'); g.addColorStop(1, '#6e4a3a');
  ctx.fillStyle = g; ctx.fillRect(r.x, y, r.w, 68);
  for (let k = 0; k < 26; k++) {
    ctx.fillStyle = `rgba(230,240,255,${0.35 + (k % 5) * 0.13})`;
    ctx.beginPath(); ctx.arc(r.x + 18 + (k * 53) % (r.w - 30), y + 10 + (k * 29) % 44, 1.3, 0, TAU); ctx.fill();
  }
  // mesa skyline
  ctx.fillStyle = 'rgba(10,16,34,0.85)';
  ctx.beginPath();
  ctx.moveTo(r.x, y + 64);
  for (let k = 0; k <= 8; k++) ctx.lineTo(r.x + k / 8 * r.w, y + 64 - [8, 22, 22, 10, 28, 28, 12, 20, 9][k]);
  ctx.lineTo(r.x + r.w, y + 64); ctx.closePath(); ctx.fill();
  ctx.restore();

  emblem(ctx, i, r.x + 40, y + 34, m.accent, t);
  text(ctx, `SORTIE ${i + 1} · ${m.sub.toUpperCase()}`, r.x + 76, y + 24, 11, 'rgba(255,220,170,0.92)', 'left', 'bold', 'Verdana, sans-serif', 1.2);
  text(ctx, m.name, r.x + 76, y + 47, m.name.length > 16 ? 20.5 : 23, INK.cream, 'left', 'bold', 'Georgia, serif', 0.6);

  m.brief.forEach((line, k) =>
    text(ctx, line, r.x + 26, y + 82 + k * 18, 15.5, 'rgba(240,226,196,0.92)', 'left', 'normal'));

  // The terms of the night.
  const fy = y + r.h - 30;
  ctx.strokeStyle = 'rgba(224,178,96,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(r.x + 22, fy - 20); ctx.lineTo(r.x + r.w - 22, fy - 20); ctx.stroke();
  text(ctx, `◈ ${m.goal}`, r.x + 24, fy, 14.5, m.accent, 'left');
  text(ctx, `${m.fuel}% oil · ${clock(m.time)} · ×${m.scoreMul}`, r.x + r.w - 22, fy + 1, 12.5, 'rgba(232,211,168,0.88)', 'right', 'bold', 'Verdana, sans-serif');

  const best = state.logbook.best[m.id];
  if (best) {
    stars(ctx, r.x + r.w - 62, y + 84, state.logbook.stars[m.id] ?? 0, 11);
    caption(ctx, `BEST ${fmt(best)}`, r.x + r.w - 62, y + 106, 9.5);
  }
  if (chosen) {
    const bob = Math.sin(t * 4) * 4;
    poly(ctx, [{ x: r.x + r.w / 2 - 13, y: y - 26 + bob }, { x: r.x + r.w / 2 + 13, y: y - 26 + bob },
               { x: r.x + r.w / 2, y: y - 8 + bob }], m.accent);
  }
}

function emblem(ctx, i, x, y, accent, t) {
  glow(ctx, x, y, 42, 'rgba(255,190,95,0.6)');
  if (i === 0) {          // a tower
    poly(ctx, [{ x: x - 10, y: y + 24 }, { x: x - 7, y: y - 4 }, { x: x + 7, y: y - 4 }, { x: x + 10, y: y + 24 }], '#8a7a9a');
    ctx.fillStyle = '#ffe09a'; ctx.fillRect(x - 8, y - 18, 16, 14);
    ctx.strokeStyle = '#0d1830'; ctx.lineWidth = 2; ctx.strokeRect(x - 8, y - 18, 16, 14);
    poly(ctx, [{ x: x - 12, y: y - 18 }, { x, y: y - 30 }, { x: x + 12, y: y - 18 }], '#175e58');
    ctx.strokeStyle = 'rgba(255,220,160,0.9)'; ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + s * 11, y - 11); ctx.lineTo(x + s * 24, y - 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + s * 11, y - 11); ctx.lineTo(x + s * 24, y - 4); ctx.stroke();
    }
  } else if (i === 1) {   // a ring
    ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 12;
    ctx.strokeStyle = accent; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(x, y, 21, 0, TAU); ctx.stroke();
    ctx.restore();
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU + t * 0.6;
      ctx.fillStyle = k % 3 ? '#ffd98c' : '#fff3d0';
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 27, y + Math.sin(a) * 27, 3.2, 0, TAU); ctx.fill();
    }
  } else {                // the coming sun
    const g = ctx.createRadialGradient(x, y + 14, 0, x, y + 14, 30);
    g.addColorStop(0, '#fff3d0'); g.addColorStop(0.6, '#ffb066'); g.addColorStop(1, '#e4572e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y + 14, 21, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,140,0.95)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const a = Math.PI + k / 6 * Math.PI;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 26, y + 14 + Math.sin(a) * 26);
      ctx.lineTo(x + Math.cos(a) * 34, y + 14 + Math.sin(a) * 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#1d2547'; ctx.fillRect(x - 30, y + 14, 60, 12);
  }
}

export function stars(ctx, cx, cy, n, r = 26, t = 0) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * r * 2.5;
    const y = cy - (i === 1 ? r * 0.36 : 0);
    const rr2 = i === 1 ? r * 1.22 : r;
    const on = i < n;
    if (on) glow(ctx, x, y, rr2 * 2.6 + Math.sin(t * 4 + i * 2) * 5, 'rgba(255,196,105,0.8)');
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5;
      const d = k % 2 ? rr2 * 0.46 : rr2;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    if (on) {
      const g = ctx.createLinearGradient(x, y - rr2, x, y + rr2);
      g.addColorStop(0, '#fff3d0'); g.addColorStop(0.55, '#ffc14d'); g.addColorStop(1, '#c97a1e');
      ctx.fillStyle = g;
    } else ctx.fillStyle = 'rgba(90,105,140,0.45)';
    ctx.fill();
    ctx.strokeStyle = on ? '#8a5a14' : 'rgba(160,175,205,0.5)';
    ctx.lineWidth = 2; ctx.stroke();
  }
}

// ------------------------------------------------------------ end of night
export const endButtons = () => [
  { id: 'again', label: 'FLY IT AGAIN', x: W / 2 - 262, y: 616, w: 248, h: 52 },
  { id: 'title', label: 'THE LOGBOOK', x: W / 2 + 14, y: 616, w: 248, h: 52 },
];

export function drawEnd(ctx, state, t) {
  const { run } = state;
  veil(ctx, 0.30, 0.62);
  const x = W / 2 - 336, y = 62, w = 672, h = 532;
  plate(ctx, x, y, w, h, 22);
  // Letterhead
  caption(ctx, `SERPENT CANYON LIGHTHOUSE SERVICE · ${run.mission.name}`, W / 2, y + 36, 11.5, 'rgba(255,220,170,0.9)');
  ctx.strokeStyle = 'rgba(224,178,96,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 46, y + 56); ctx.lineTo(x + w - 46, y + 56); ctx.stroke();

  if (run.won) {
    goldText(ctx, 'THE CANYON IS LIT', W / 2, y + 98, 46, 2);
    text(ctx, run.landing ? run.landing.word : 'HOME SAFE', W / 2, y + 140, 19, '#7fe7dc', 'center', 'bold', 'Georgia, serif', 3);
    stars(ctx, W / 2, y + 196, starRating(run), 30, t);
  } else {
    goldText(ctx, 'DARK OVER THE RIVER', W / 2, y + 98, 42, 1);
    // wrap the epitaph by hand at a comfortable width
    const words = (run.lost ?? '').split(' ');
    const lines = [''];
    for (const word of words) {
      if ((lines[lines.length - 1] + ' ' + word).length > 46) lines.push(word);
      else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + word).trim();
    }
    lines.forEach((l, i) => text(ctx, l, W / 2, y + 146 + i * 26, 19, 'rgba(240,226,196,0.92)', 'center', 'italic'));
    hangingLantern(ctx, W / 2, y + 224, 16, t, 2);
  }

  caption(ctx, 'SCORE', W / 2, y + 250, 12);
  numerals(ctx, fmt(run.score), W / 2, y + 283, 50, '#ffd98c');
  if (state.record) {
    const bob = Math.sin(t * 5) * 3;
    rr(ctx, W / 2 + 128, y + 260 + bob, 150, 32, 9);
    ctx.fillStyle = '#a8324a'; ctx.fill();
    ctx.strokeStyle = '#ffd98c'; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, 'NEW RECORD', W / 2 + 203, y + 277 + bob, 15, '#fff3d0', 'center', 'bold', 'Verdana, sans-serif', 1.4);
  }

  const rows = [
    ['Beacons relit', `${run.beaconsLit} of 3`, run.beaconsLit / 3],
    ['Rings threaded', `${run.ringsHit}${run.ringsMissed ? `  ·  ${run.ringsMissed} missed` : '  ·  clean'}`, clamp(run.ringsHit / 12, 0, 1)],
    ['Longest chain', `×${run.bestCombo} combo`, run.bestCombo / 8],
    ['Lamp-oil left', `${Math.round(run.fuel)}%`, run.fuel / 100],
    ['Hull brought home', `${Math.round(run.hull)}%`, run.hull / 100],
    ['Time in the canyon', clock(run.elapsed), clamp(run.elapsed / run.mission.time, 0, 1)],
  ];
  rows.forEach(([label, value, u], i) => {
    const ry = y + 336 + i * 33;
    text(ctx, label, x + 64, ry, 17.5, 'rgba(240,226,196,0.9)', 'left', 'normal');
    // dotted leader, like a real logbook
    ctx.fillStyle = 'rgba(232,211,168,0.35)';
    for (let dx = x + 268; dx < x + 392; dx += 9) { ctx.beginPath(); ctx.arc(dx, ry + 5, 1.5, 0, TAU); ctx.fill(); }
    rr(ctx, x + 404, ry - 6, 86, 12, 6);
    ctx.fillStyle = 'rgba(6,10,22,0.9)'; ctx.fill();
    if (u > 0.02) {
      const g = ctx.createLinearGradient(x + 404, 0, x + 490, 0);
      g.addColorStop(0, '#c97a1e'); g.addColorStop(1, '#ffc14d');
      rr(ctx, x + 406, ry - 4, 82 * clamp(u, 0, 1), 8, 4);
      ctx.fillStyle = g; ctx.fill();
    }
    text(ctx, value, x + w - 58, ry, 17.5, INK.cream, 'right');
  });

  for (const b of endButtons()) {
    const hover = inRect(state.hover, b);
    if (hover) glow(ctx, b.x + b.w / 2, b.y + b.h / 2, 150, 'rgba(255,180,80,0.5)');
    rr(ctx, b.x, b.y, b.w, b.h, 13);
    const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    if (b.id === 'again') { g.addColorStop(0, '#ffc14d'); g.addColorStop(1, '#c97a1e'); }
    else { g.addColorStop(0, '#2a3d66'); g.addColorStop(1, '#16233f'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#e0b260'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 18, b.id === 'again' ? '#2c1f0e' : INK.cream, 'center', 'bold', 'Georgia, serif', 2);
  }
  caption(ctx, 'ENTER · FLY AGAIN        ESC · LOGBOOK', W / 2, 700, 10.5, 'rgba(232,211,168,0.75)');
}

export function drawPause(ctx, state, t) {
  ctx.fillStyle = 'rgba(5,9,22,0.58)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 260, y = 196, w = 520, h = 316;
  plate(ctx, x, y, w, h, 20);
  hangingLantern(ctx, W / 2, y + 62, 18, t, 1);
  goldText(ctx, 'HOLDING PATTERN', W / 2, y + 128, 36, 2);
  text(ctx, 'The canyon waits. The lanterns do not mind.', W / 2, y + 166, 17, 'rgba(240,226,196,0.9)', 'center', 'italic');
  const rows = [
    ['◀ ▲ ▼ ▶  or  WASD', 'bank, climb, dive'],
    ['SHIFT / E', 'full throttle — thirsty work'],
    ['SPACE / Q', 'brake for the narrows'],
    ['DRAG', 'lean toward your hand'],
    ['P resume · R restart · M mute', state.audio?.muted ? 'sound is off' : 'sound is on'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 204 + i * 24;
    text(ctx, k, x + 52, ry, 15.5, '#ffd98c', 'left', 'bold', 'Verdana, sans-serif');
    text(ctx, v, x + w - 52, ry, 15.5, 'rgba(240,226,196,0.9)', 'right', 'normal');
  });
}

export function drawCountdown(ctx, n, t) {
  const u = 1 - (n % 1);
  ctx.save();
  ctx.globalAlpha = clamp(u * 2.2, 0, 1);
  glow(ctx, W / 2, 250, 200, 'rgba(255,180,80,0.4)');
  goldText(ctx, n > 0.15 ? String(Math.ceil(n)) : 'LIGHT HER UP', W / 2, 250, n > 0.15 ? 110 : 54, 3);
  ctx.restore();
  void t;
}
