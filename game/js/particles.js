// particles.js — slipstream, sparks, lantern embers and celebration.
// Screen-space and cheap: a few hundred motes at most, all additive.

import { W, H, TAU } from './painter.js';

export function createParticles() {
  return { list: [], streaks: [] };
}

export function burst(ps, x, y, n, colors, speed = 260, life = 0.9, gravity = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = speed * (0.25 + Math.random() * 0.95);
    ps.list.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: life * (0.5 + Math.random() * 0.8), age: 0,
      r: 1.6 + Math.random() * 3.4, col: colors[(Math.random() * colors.length) | 0],
      gravity, kind: 'spark',
    });
  }
}

export function ringShockwave(ps, x, y, r, col = '#ffb648') {
  ps.list.push({ x, y, r, vr: 520, life: 0.55, age: 0, col, kind: 'wave', vx: 0, vy: 0, gravity: 0 });
  burst(ps, x, y, 46, ['#ffd98c', '#ffb648', '#fff3d0', '#ff8a3d'], 380, 1.0, 90);
}

export function beaconFireworks(ps, x, y) {
  for (const [dx, dy, cols] of [
    [0, -40, ['#ffd98c', '#ffb648', '#fff3d0']],
    [-120, -110, ['#2dd4c4', '#7fe7dc', '#f7e7c3']],
    [130, -90, ['#ff7a5e', '#ffb648', '#ffd98c']],
  ]) burst(ps, x + dx, y + dy, 60, cols, 330, 1.5, 200);
}

export function scrapeSparks(ps, x, y, side) {
  for (let i = 0; i < 26; i++) {
    ps.list.push({
      x, y: y + (Math.random() - 0.5) * 60,
      vx: -side * (140 + Math.random() * 380), vy: 60 + Math.random() * 260,
      life: 0.4 + Math.random() * 0.5, age: 0, r: 1.4 + Math.random() * 2.6,
      col: ['#ffd98c', '#ff9a3d', '#fff3d0'][(Math.random() * 3) | 0], gravity: 520, kind: 'spark',
    });
  }
}

// Exhaust puffs and lantern embers trailing the plane, plus the wind
// streaks that tell you how fast the canyon is coming at you.
export function emitFlight(ps, plane, screen, dt, t) {
  if (Math.random() < dt * 46) {
    ps.list.push({
      x: screen.x + (Math.random() - 0.5) * 70, y: screen.y + 58 + Math.random() * 30,
      vx: (Math.random() - 0.5) * 40 - plane.bank * 120, vy: 190 + Math.random() * 130,
      life: 0.7 + Math.random() * 0.6, age: 0, r: 3 + Math.random() * 7,
      col: 'rgba(190,205,235,0.5)', gravity: -60, kind: 'puff',
    });
  }
  if (Math.random() < dt * 30) {
    ps.list.push({
      x: screen.x + (Math.random() - 0.5) * 340, y: screen.y + 30 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 60, vy: 240 + Math.random() * 160,
      life: 0.5 + Math.random() * 0.5, age: 0, r: 1.2 + Math.random() * 2.2,
      col: '#ffca66', gravity: 0, kind: 'spark',
    });
  }
  const rate = (plane.speed - 150) / 10;
  if (rate > 0 && Math.random() < dt * rate) {
    const edge = Math.random() < 0.5 ? -1 : 1;
    ps.streaks.push({
      x: W / 2 + edge * (190 + Math.random() * 430), y: Math.random() * H * 0.82,
      len: 26 + plane.speed * 0.16 * Math.random(), age: 0, life: 0.34,
      vx: edge * plane.speed * 0.55, vy: plane.speed * 0.75,
    });
  }
  void t;
}

export function stepParticles(ps, dt) {
  for (const p of ps.list) {
    p.age += dt;
    if (p.kind === 'wave') { p.r += p.vr * dt; continue; }
    p.vy += (p.gravity ?? 0) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'puff') p.r += 16 * dt;
  }
  ps.list = ps.list.filter(p => p.age < p.life);
  for (const s of ps.streaks) { s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
  ps.streaks = ps.streaks.filter(s => s.age < s.life && s.y < H + 80);
}

export function drawParticles(ctx, ps) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const s of ps.streaks) {
    const a = 0.34 * (1 - s.age / s.life);
    ctx.strokeStyle = `rgba(205,232,255,${a})`;
    ctx.lineWidth = 2;
    const m = Math.hypot(s.vx, s.vy) || 1;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx / m * s.len, s.y - s.vy / m * s.len);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const p of ps.list) {
    const u = 1 - p.age / p.life;
    if (p.kind === 'wave') {
      ctx.strokeStyle = p.col; ctx.globalAlpha = u * 0.85; ctx.lineWidth = 5 * u + 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
      continue;
    }
    if (p.kind === 'puff') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(180,198,232,${0.16 * u})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      continue;
    }
    ctx.globalAlpha = u;
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + u * 0.7), 0, TAU); ctx.fill();
    ctx.strokeStyle = p.col; ctx.lineWidth = p.r * 0.7;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
