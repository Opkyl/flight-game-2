// renderer-objects.js — the things hung in the canyon air: festival
// rings on their cables, and the three stone beacon towers with their
// keeper's huts, galleries and great rotating lamps.

import { TAU, hash, poly, glow, clamp, lerp, text, INK } from './painter.js';

export function drawObjects(ctx, cam, course, plane, t) {
  const items = [
    ...course.rings.map(r => ({ kind: 'ring', z: r.z, o: r })),
    ...course.beacons.map(b => ({ kind: 'beacon', z: b.z, o: b })),
  ].filter(i => i.z - plane.z > -140 && i.z - plane.z < 3800)
   .sort((a, b) => b.z - a.z);

  for (const i of items) {
    if (i.kind === 'ring') drawRing(ctx, cam, i.o, plane, t);
    else drawBeacon(ctx, cam, i.o, plane, t);
  }
}

// ------------------------------------------------------------------ rings
function drawRing(ctx, cam, ring, plane, t) {
  const d = ring.z - plane.z;
  if (d < 30) return;
  const c = cam.project(d, ring.x, ring.y);
  const R = ring.r * c.s;
  if (R < 4) return;
  const spent = ring.taken || ring.missed;
  const pulse = 1 + Math.sin(t * 2.6 + ring.id * 1.3) * 0.012;
  const r = R * pulse;
  const haze = clamp(1 - (d - 600) / 3400, 0.35, 1);

  ctx.save();
  ctx.globalAlpha = (spent ? 0.34 : 1) * haze;

  // Suspension cables up to both rims — somebody rigged this, by hand.
  if (d < 2200) {
    ctx.strokeStyle = 'rgba(20,18,38,0.75)';
    ctx.lineWidth = Math.max(1, 3.4 * c.s);
    for (const side of [-1, 1]) {
      const anchor = cam.project(d + 60, side * 640, 700);
      const grip = { x: c.x + side * r * 0.72, y: c.y - r * 0.70 };
      ctx.beginPath(); ctx.moveTo(anchor.x, anchor.y);
      ctx.quadraticCurveTo((anchor.x + grip.x) / 2, (anchor.y + grip.y) / 2 + 26 * c.s, grip.x, grip.y);
      ctx.stroke();
      // little pennants strung along each cable
      if (d < 1300) for (let k = 1; k <= 5; k++) {
        const u = k / 6;
        const x = lerp(anchor.x, grip.x, u), y = lerp(anchor.y, grip.y, u) + Math.sin(u * Math.PI) * 20 * c.s;
        const w = 22 * c.s, h = 30 * c.s, sway = Math.sin(t * 3 + k + ring.id) * 5 * c.s;
        poly(ctx, [{ x, y }, { x: x + w, y: y + 3 * c.s }, { x: x + w * 0.4 + sway, y: y + h }],
          ['#e4572e', '#f2b138', '#1f8a80', '#e8d3a8', '#b83a5e'][(k + ring.id) % 5]);
      }
    }
  }

  if (!spent) glow(ctx, c.x, c.y, r * 1.55, 'rgba(255,170,60,0.24)');

  // The hoop itself: iron core, brass skin, a molten inner edge.
  const hoop = (radius, width, style) => {
    ctx.beginPath(); ctx.arc(c.x, c.y, radius, 0, TAU);
    ctx.strokeStyle = style; ctx.lineWidth = Math.max(1, width); ctx.stroke();
  };
  ctx.save();
  ctx.shadowColor = spent ? 'transparent' : 'rgba(255,160,50,0.9)';
  ctx.shadowBlur = spent ? 0 : 26 * c.s + 6;
  hoop(r, 30 * c.s, ring.taken ? '#175e58' : '#4a2c14');
  hoop(r, 21 * c.s, ring.taken ? '#1f8a80' : '#a86a1e');
  ctx.restore();
  hoop(r + 6 * c.s, 7 * c.s, ring.taken ? '#2dd4c4' : '#e09a2e');
  hoop(r - 7 * c.s, 8 * c.s, ring.taken ? '#7fe7dc' : '#ffc14d');
  hoop(r - 13 * c.s, 3.4 * c.s, 'rgba(255,240,200,0.95)');
  // Moonlight on the upper-left arc, firelight below.
  ctx.beginPath(); ctx.arc(c.x, c.y, r + 9 * c.s, Math.PI * 1.05, Math.PI * 1.62);
  ctx.strokeStyle = 'rgba(210,230,255,0.8)'; ctx.lineWidth = Math.max(1, 4 * c.s); ctx.stroke();

  // Riveted segment joints.
  if (r > 34) for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU + 0.2;
    ctx.strokeStyle = 'rgba(40,22,8,0.85)'; ctx.lineWidth = Math.max(1, 4 * c.s);
    ctx.beginPath();
    ctx.moveTo(c.x + Math.cos(a) * (r - 14 * c.s), c.y + Math.sin(a) * (r - 14 * c.s));
    ctx.lineTo(c.x + Math.cos(a) * (r + 14 * c.s), c.y + Math.sin(a) * (r + 14 * c.s));
    ctx.stroke();
  }

  // Thirty-two oil bulbs in brass cages, chasing each other round.
  const bulbs = 32;
  for (let k = 0; k < bulbs; k++) {
    const a = k / bulbs * TAU;
    const bx = c.x + Math.cos(a) * (r + 17 * c.s), by = c.y + Math.sin(a) * (r + 17 * c.s);
    const chase = spent ? 0.25 : 0.55 + 0.45 * Math.sin(t * 5.2 - k * 0.79);
    const br = Math.max(1.2, 10.5 * c.s);
    if (!spent && r > 26) glow(ctx, bx, by, br * 3.6, `rgba(255,190,90,${0.75 * chase})`);
    ctx.fillStyle = '#3a2410';
    ctx.beginPath(); ctx.arc(bx, by, br * 1.18, 0, TAU); ctx.fill();
    ctx.fillStyle = ring.taken ? '#7fe7dc' : k % 4 === 0 ? '#fff0c0' : '#ffb648';
    ctx.globalAlpha = (spent ? 0.4 : 0.55 + chase * 0.45) * haze;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,252,240,0.95)';
    ctx.beginPath(); ctx.arc(bx - br * 0.3, by - br * 0.32, br * 0.34, 0, TAU); ctx.fill();
    ctx.globalAlpha = (spent ? 0.34 : 1) * haze;
  }

  // A shimmering skin across the mouth, and drifting sparks inside.
  if (!spent && r > 20) {
    const g = ctx.createRadialGradient(c.x, c.y, r * 0.1, c.x, c.y, r * 0.94);
    g.addColorStop(0, 'rgba(255,200,110,0.02)');
    g.addColorStop(0.78, 'rgba(255,180,80,0.05)');
    g.addColorStop(1, 'rgba(255,170,60,0.20)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(c.x, c.y, r * 0.94, 0, TAU); ctx.fill();
    for (let k = 0; k < 16; k++) {
      const a = hash(ring.id * 31 + k) * TAU + t * (0.2 + hash(k) * 0.3);
      const dd = r * (0.55 + hash(k * 7 + ring.id) * 0.38);
      ctx.fillStyle = `rgba(255,224,170,${0.35 + 0.6 * Math.abs(Math.sin(t * 2 + k * 2.1))})`;
      ctx.beginPath();
      ctx.arc(c.x + Math.cos(a) * dd, c.y + Math.sin(a) * dd, Math.max(1, 3.4 * c.s), 0, TAU);
      ctx.fill();
    }
    // The ring's number, painted on a hanging board at the top.
    if (r > 60) {
      const bw = 74 * c.s, bh = 40 * c.s, bx = c.x, by = c.y - r - 34 * c.s;
      ctx.strokeStyle = 'rgba(20,16,30,0.9)'; ctx.lineWidth = Math.max(1, 3 * c.s);
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.4, by + bh / 2); ctx.lineTo(c.x - r * 0.16, c.y - r * 0.985);
      ctx.moveTo(bx + bw * 0.4, by + bh / 2); ctx.lineTo(c.x + r * 0.16, c.y - r * 0.985);
      ctx.stroke();
      ctx.fillStyle = '#1c2c4a';
      ctx.beginPath(); ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 8 * c.s); ctx.fill();
      ctx.strokeStyle = '#e0b260'; ctx.lineWidth = Math.max(1.2, 3.4 * c.s); ctx.stroke();
      text(ctx, `Nº ${ring.id + 1}`, bx, by + 1, Math.max(10, 26 * c.s), INK.cream);
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- beacons
function drawBeacon(ctx, cam, b, plane, t) {
  const d = b.z - plane.z;
  if (d < -60) return;
  const base = cam.project(d, b.x, b.base);
  const s = base.s;
  if (s < 0.03) return;
  const side = Math.sign(b.x) || 1;
  const lit = b.lit;
  const flame = lit ? 1 : 0;
  const X = base.x, Y = base.y;
  const towerH = 315 * s, wBot = 92 * s, wTop = 62 * s;

  // The great rotating beam, drawn first so the tower stands in front.
  if (lit) {
    const ly = Y - towerH - 52 * s;
    const ang = Math.sin(t * 0.55 + b.id * 2.2) * 0.85 - side * 0.35;
    for (const dir of [ang, ang + Math.PI]) {
      const len = 760 * s + 130;
      const ex = X + Math.cos(dir) * len, ey = ly + Math.sin(dir) * len * 0.36 + 40 * s;
      const g = ctx.createLinearGradient(X, ly, ex, ey);
      g.addColorStop(0, 'rgba(255,226,170,0.72)');
      g.addColorStop(0.4, 'rgba(255,196,110,0.30)');
      g.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(X, ly);
      ctx.lineTo(ex, ey - (64 * s + 16));
      ctx.lineTo(ex, ey + (64 * s + 16));
      ctx.closePath(); ctx.fill();
    }
    glow(ctx, X, ly, 240 * s + 30, 'rgba(255,200,110,0.75)');
  }

  // Ledge the tower is rooted in, with a path of steps.
  poly(ctx, [
    { x: X - 190 * s, y: Y + 60 * s }, { x: X - 130 * s, y: Y - 6 * s },
    { x: X + 150 * s, y: Y - 10 * s }, { x: X + 210 * s, y: Y + 74 * s },
  ], side > 0 ? '#4c3450' : '#332d56');
  ctx.strokeStyle = 'rgba(255,210,160,0.4)'; ctx.lineWidth = Math.max(1, 3.5 * s);
  ctx.beginPath(); ctx.moveTo(X - 130 * s, Y - 6 * s); ctx.lineTo(X + 150 * s, Y - 10 * s); ctx.stroke();

  // Stone shaft: tapered, coursed, moonlit on the east face.
  const shaft = (x0, x1, col) => poly(ctx, [
    { x: X + x0 * wBot, y: Y }, { x: X + x0 * wTop, y: Y - towerH },
    { x: X + x1 * wTop, y: Y - towerH }, { x: X + x1 * wBot, y: Y },
  ], col);
  shaft(-1, -0.15, '#3c3a63');
  shaft(-0.15, 0.45, '#5a5583');
  shaft(0.45, 1, '#7a6a8a');
  // A painted keeper's band, different on every tower.
  const bandY = Y - towerH * 0.62, bandW = lerp(wBot, wTop, 0.62);
  ctx.fillStyle = ['#b83a5e', '#1f8a80', '#e4572e'][b.id];
  ctx.fillRect(X - bandW, bandY, bandW * 2, 30 * s);
  ctx.fillStyle = 'rgba(247,231,195,0.92)';
  ctx.fillRect(X - bandW, bandY - 6 * s, bandW * 2, 5 * s);
  ctx.fillRect(X - bandW, bandY + 30 * s, bandW * 2, 5 * s);
  // Masonry courses and staggered joints.
  if (s > 0.09) {
    ctx.strokeStyle = 'rgba(16,14,38,0.45)';
    for (let i = 1; i < 11; i++) {
      const u = i / 11, y = Y - towerH * u, w = lerp(wBot, wTop, u);
      ctx.lineWidth = Math.max(0.8, 2.6 * s);
      ctx.beginPath(); ctx.moveTo(X - w, y); ctx.lineTo(X + w, y); ctx.stroke();
      for (let k = -2; k <= 2; k++) {
        const jx = X + (k + (i % 2) * 0.5) * w * 0.38;
        ctx.beginPath(); ctx.moveTo(jx, y); ctx.lineTo(jx, y + towerH / 11); ctx.stroke();
      }
    }
  }
  // Door with a lamp over it, and two slit windows up the stair.
  const doorW = 30 * s, doorH = 62 * s;
  ctx.fillStyle = '#1c1428';
  ctx.beginPath();
  ctx.moveTo(X - doorW / 2, Y); ctx.lineTo(X - doorW / 2, Y - doorH * 0.72);
  ctx.arc(X, Y - doorH * 0.72, doorW / 2, Math.PI, 0);
  ctx.lineTo(X + doorW / 2, Y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = Math.max(1, 3 * s); ctx.stroke();
  for (const [u, off] of [[0.34, -0.3], [0.8, 0.22]]) {
    const wy = Y - towerH * u, wx = X + off * lerp(wBot, wTop, u);
    if (lit) glow(ctx, wx, wy, 40 * s, 'rgba(255,200,110,0.8)');
    ctx.fillStyle = lit ? '#ffd98c' : '#141b33';
    ctx.fillRect(wx - 9 * s, wy - 16 * s, 18 * s, 32 * s);
    ctx.strokeStyle = 'rgba(20,16,36,0.9)'; ctx.lineWidth = Math.max(1, 2.4 * s);
    ctx.strokeRect(wx - 9 * s, wy - 16 * s, 18 * s, 32 * s);
    ctx.beginPath(); ctx.moveTo(wx, wy - 16 * s); ctx.lineTo(wx, wy + 16 * s); ctx.stroke();
  }

  // Gallery: corbels, deck, iron railing.
  const gy = Y - towerH;
  poly(ctx, [{ x: X - wTop * 1.28, y: gy }, { x: X + wTop * 1.28, y: gy },
             { x: X + wTop * 0.92, y: gy + 26 * s }, { x: X - wTop * 0.92, y: gy + 26 * s }], '#2c2850');
  ctx.fillStyle = '#4a3560';
  ctx.fillRect(X - wTop * 1.34, gy - 10 * s, wTop * 2.68, 11 * s);
  ctx.strokeStyle = 'rgba(14,12,30,0.95)'; ctx.lineWidth = Math.max(1, 3 * s);
  for (let k = -6; k <= 6; k++) {
    const rx = X + k / 6 * wTop * 1.28;
    ctx.beginPath(); ctx.moveTo(rx, gy - 10 * s); ctx.lineTo(rx, gy - 46 * s); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(X - wTop * 1.3, gy - 46 * s); ctx.lineTo(X + wTop * 1.3, gy - 46 * s); ctx.stroke();

  // Lantern room: brass mullions around a great lens.
  const lw = 52 * s, lTop = gy - 118 * s, lBot = gy - 12 * s;
  ctx.fillStyle = lit ? '#ffca66' : '#16203c';
  ctx.fillRect(X - lw, lTop, lw * 2, lBot - lTop);
  if (lit) {
    const g = ctx.createRadialGradient(X, (lTop + lBot) / 2, 0, X, (lTop + lBot) / 2, lw * 1.15);
    g.addColorStop(0, '#fffbe8'); g.addColorStop(0.35, '#ffe09a');
    g.addColorStop(0.75, '#ffab3d'); g.addColorStop(1, '#d96f1e');
    ctx.fillStyle = g; ctx.fillRect(X - lw, lTop, lw * 2, lBot - lTop);
    // Fresnel prisms, and the flame dancing at the heart of them.
    ctx.strokeStyle = 'rgba(160,90,20,0.55)'; ctx.lineWidth = Math.max(1, 2.6 * s);
    for (let i = 1; i < 6; i++) {
      const y = lerp(lTop, lBot, i / 6);
      ctx.beginPath(); ctx.moveTo(X - lw, y); ctx.lineTo(X + lw, y); ctx.stroke();
    }
    const fl = 1 + Math.sin(t * 9 + b.id * 4) * 0.10;
    ctx.fillStyle = '#fffdf2';
    ctx.beginPath();
    ctx.ellipse(X, (lTop + lBot) / 2 + 8 * s, 15 * s * fl, 34 * s * fl, 0, 0, TAU);
    ctx.fill();
    void flame;
  } else {
    // Cold glass, one red keeper's lamp and a long wait.
    ctx.fillStyle = 'rgba(150,185,235,0.20)';
    poly(ctx, [{ x: X - lw * 0.8, y: lBot }, { x: X - lw * 0.25, y: lTop },
               { x: X + lw * 0.05, y: lTop }, { x: X - lw * 0.45, y: lBot }], 'rgba(150,185,235,0.20)');
    const blink = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.8 + b.id * 2));
    glow(ctx, X, (lTop + lBot) / 2, 60 * s + 8, `rgba(255,80,60,${0.8 * blink})`, 'rgba(255,60,40,0)');
    ctx.fillStyle = '#ff6a55';
    ctx.beginPath(); ctx.arc(X, (lTop + lBot) / 2, Math.max(2, 9 * s), 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = '#241a10'; ctx.lineWidth = Math.max(1.4, 6 * s);
  ctx.strokeRect(X - lw, lTop, lw * 2, lBot - lTop);
  ctx.lineWidth = Math.max(1, 4.5 * s);
  for (const k of [-0.5, 0, 0.5]) {
    ctx.beginPath(); ctx.moveTo(X + k * lw * 2 * 0.5 + k * lw * 0.0 + k * lw, lTop);
    ctx.lineTo(X + k * lw, lBot); ctx.stroke();
  }

  // Copper roof, weathervane, and the keeper's flag.
  poly(ctx, [{ x: X - lw * 1.35, y: lTop }, { x: X, y: lTop - 78 * s }, { x: X + lw * 1.35, y: lTop }], '#175e58');
  poly(ctx, [{ x: X, y: lTop - 78 * s }, { x: X + lw * 1.35, y: lTop }, { x: X + lw * 0.2, y: lTop }], '#1f7a70');
  ctx.strokeStyle = 'rgba(140,240,225,0.6)'; ctx.lineWidth = Math.max(1, 3 * s);
  ctx.beginPath(); ctx.moveTo(X, lTop - 78 * s); ctx.lineTo(X + lw * 1.35, lTop); ctx.stroke();
  ctx.strokeStyle = '#14102a'; ctx.lineWidth = Math.max(1.2, 4 * s);
  ctx.beginPath(); ctx.moveTo(X, lTop - 78 * s); ctx.lineTo(X, lTop - 138 * s); ctx.stroke();
  const wave = Math.sin(t * 4.2 + b.id * 3) * 8 * s;
  poly(ctx, [
    { x: X, y: lTop - 138 * s },
    { x: X + 66 * s, y: lTop - 128 * s + wave },
    { x: X + 58 * s, y: lTop - 106 * s + wave * 1.4 },
    { x: X, y: lTop - 112 * s },
  ], lit ? '#f2b138' : '#5a4a6b');
  ctx.fillStyle = '#e0b260';
  ctx.beginPath(); ctx.arc(X, lTop - 142 * s, Math.max(1.6, 7 * s), 0, TAU); ctx.fill();

  // Keeper's hut at the foot, chimney smoking, window warm.
  const hx = X - side * 165 * s, hy = Y + 16 * s;
  if (s > 0.07) {
    ctx.fillStyle = '#4a3a52';
    ctx.fillRect(hx - 62 * s, hy - 62 * s, 124 * s, 62 * s);
    poly(ctx, [{ x: hx - 76 * s, y: hy - 60 * s }, { x: hx, y: hy - 112 * s }, { x: hx + 76 * s, y: hy - 60 * s }], '#2c2340');
    poly(ctx, [{ x: hx, y: hy - 112 * s }, { x: hx + 76 * s, y: hy - 60 * s }, { x: hx + 10 * s, y: hy - 60 * s }], '#3a2c4e');
    ctx.fillStyle = '#33284a'; ctx.fillRect(hx + 34 * s, hy - 122 * s, 18 * s, 42 * s);
    for (let k = 0; k < 4; k++) {   // woodsmoke, drifting up-canyon
      const u = ((t * 0.24 + k / 4 + b.id * 0.3) % 1);
      ctx.fillStyle = `rgba(190,205,235,${0.34 * (1 - u)})`;
      ctx.beginPath();
      ctx.ellipse(hx + 43 * s + u * 90 * s, hy - 130 * s - u * 110 * s, (12 + u * 30) * s, (9 + u * 18) * s, 0, 0, TAU);
      ctx.fill();
    }
    glow(ctx, hx - 26 * s, hy - 34 * s, 52 * s, 'rgba(255,196,105,0.85)');
    ctx.fillStyle = '#ffd98c'; ctx.fillRect(hx - 40 * s, hy - 48 * s, 28 * s, 28 * s);
    ctx.strokeStyle = '#241a30'; ctx.lineWidth = Math.max(1, 3 * s);
    ctx.strokeRect(hx - 40 * s, hy - 48 * s, 28 * s, 28 * s);
    ctx.beginPath();
    ctx.moveTo(hx - 26 * s, hy - 48 * s); ctx.lineTo(hx - 26 * s, hy - 20 * s);
    ctx.moveTo(hx - 40 * s, hy - 34 * s); ctx.lineTo(hx - 12 * s, hy - 34 * s);
    ctx.stroke();
    ctx.fillStyle = '#241a30'; ctx.fillRect(hx + 16 * s, hy - 52 * s, 26 * s, 52 * s);
  }

  // Name board, for pilots who read.
  if (s > 0.16) {
    const bw = 190 * s, bh = 34 * s, by = Y + 44 * s;
    ctx.fillStyle = 'rgba(14,22,44,0.92)';
    ctx.beginPath(); ctx.roundRect(X - bw / 2, by - bh / 2, bw, bh, 7 * s); ctx.fill();
    ctx.strokeStyle = lit ? '#ffb648' : 'rgba(200,170,110,0.7)';
    ctx.lineWidth = Math.max(1.2, 3 * s); ctx.stroke();
    text(ctx, b.name, X, by + 1, Math.max(10, 21 * s), lit ? '#ffd98c' : INK.parchment, 'center', 'bold', 'Georgia, serif', 1.5);
  }
}
