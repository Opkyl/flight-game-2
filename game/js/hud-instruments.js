// hud-instruments.js — brass, glass and lamp-black: the panel the keeper
// flies by. Airspeed, altimeter, compass tape, oil gauge, hull and
// throttle, score, combo, towers and the clock — all lit, all legible
// at a glance in a dark canyon.

import { W, H, TAU, INK, plate, rr, text, caption, numerals, fmt, clock, clamp, glow, poly } from './painter.js';
import { knotsOf, feetOf, headingOf } from './flight-model.js';
import { nextObjective } from './canyon-world.js';

export function drawHUD(ctx, state, t) {
  const { plane: p, run, course } = state;
  scorePlate(ctx, run, t);
  compassTape(ctx, p);
  clockPlate(ctx, run, t);
  flightGauges(ctx, p, t);
  engineGauges(ctx, p, run, t);
  objectiveMarker(ctx, state, t);
  if (run.messageT > 0) banner(ctx, run, t);
  warnings(ctx, run, p, t);
  void course;
}

// --------------------------------------------------------------- top left
function scorePlate(ctx, run, t) {
  plate(ctx, 18, 16, 316, 98, 16);
  caption(ctx, run.mission.name, 42, 40, 12.5, 'rgba(255,196,110,0.95)', 'left');
  caption(ctx, 'SCORE', 42, 66, 11, 'rgba(232,211,168,0.72)', 'left');
  numerals(ctx, fmt(run.score), 42, 92, 37, INK.cream, 'left');
  // Combo medallion, hotter the longer the chain.
  const cx = 282, cy = 65, hot = run.combo >= 3;
  if (hot) glow(ctx, cx, cy, 58 + Math.sin(t * 6) * 6, 'rgba(255,170,60,0.75)');
  const g = ctx.createRadialGradient(cx - 8, cy - 10, 2, cx, cy, 38);
  g.addColorStop(0, hot ? '#ffe09a' : '#3a4a74');
  g.addColorStop(0.6, hot ? '#e08a26' : '#22304f');
  g.addColorStop(1, hot ? '#9a5410' : '#141f38');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, 37, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#e0b260'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, 31, 0, TAU); ctx.stroke();
  text(ctx, `×${run.combo}`, cx, cy - 5, 31, hot ? '#fff6da' : INK.cream);
  caption(ctx, 'COMBO', cx, cy + 19, 8.5, hot ? 'rgba(255,240,205,0.95)' : 'rgba(232,211,168,0.7)');
  // Chain pips
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < run.combo ? '#ffb648' : 'rgba(232,211,168,0.22)';
    ctx.beginPath(); ctx.arc(196 + i * 11, 98, 3.4, 0, TAU); ctx.fill();
  }
}

// ------------------------------------------------------------ compass tape
function compassTape(ctx, p) {
  const x = W / 2 - 196, y = 14, w = 392, h = 72;
  plate(ctx, x, y, w, h, 16);
  const heading = headingOf(p);
  ctx.save();
  rr(ctx, x + 12, y + 10, w - 24, h - 20, 10); ctx.clip();
  ctx.fillStyle = '#0a1428'; ctx.fillRect(x, y, w, h);
  const pxPerDeg = 4.6;
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = Math.floor((heading - 46) / 5) * 5; d <= heading + 46; d += 5) {
    const deg = ((d % 360) + 360) % 360;
    const sx = W / 2 + (d - heading) * pxPerDeg;
    const major = deg % 45 === 0, mid = deg % 15 === 0;
    ctx.strokeStyle = major ? '#ffb648' : mid ? 'rgba(247,231,195,0.9)' : 'rgba(232,211,168,0.42)';
    ctx.lineWidth = major ? 2.6 : 1.6;
    ctx.beginPath();
    ctx.moveTo(sx, y + h - 12);
    ctx.lineTo(sx, y + h - 12 - (major ? 17 : mid ? 12 : 7));
    ctx.stroke();
    if (major) text(ctx, names[deg], sx, y + 24, deg % 90 === 0 ? 21 : 15, deg === 0 ? '#ff8a6a' : INK.cream);
    else if (deg % 30 === 0) text(ctx, String(deg / 10).padStart(2, '0'), sx, y + 25, 13, 'rgba(232,211,168,0.8)', 'center', 'bold', 'Verdana, sans-serif');
  }
  // Lubber line and the little plane that is you.
  ctx.fillStyle = '#ffb648';
  poly(ctx, [{ x: W / 2 - 9, y: y + 8 }, { x: W / 2 + 9, y: y + 8 }, { x: W / 2, y: y + 21 }], '#ffb648');
  ctx.strokeStyle = 'rgba(255,182,72,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W / 2, y + 21); ctx.lineTo(W / 2, y + h - 10); ctx.stroke();
  ctx.restore();
  // Heading readout in its own brass window.
  rr(ctx, W / 2 - 52, y + h - 6, 104, 34, 9);
  ctx.fillStyle = '#0d1830'; ctx.fill();
  ctx.strokeStyle = '#e0b260'; ctx.lineWidth = 1.8; ctx.stroke();
  numerals(ctx, `${String(Math.round(heading) % 360).padStart(3, '0')}°`, W / 2, y + h + 11, 24, '#ffd98c');
  caption(ctx, 'HEADING', x + 52, y + h + 11, 9.5);
}

// -------------------------------------------------------------- top right
function clockPlate(ctx, run, t) {
  const x = W - 334;
  plate(ctx, x, 16, 316, 98, 16);
  caption(ctx, run.mission.id === 'dawn' ? 'UNTIL DAWN' : 'NIGHT LEFT', x + 24, 40, 11.5, 'rgba(232,211,168,0.78)', 'left');
  const urgent = run.time < 25;
  numerals(ctx, clock(run.time), x + 24, 78, 42, urgent && Math.sin(t * 7) > 0 ? '#ff8a6a' : INK.cream, 'left');
  // A moon sliding toward the rim as the night burns down.
  const u = clamp(1 - run.time / run.mission.time, 0, 1);
  ctx.strokeStyle = 'rgba(232,211,168,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 62, 108, 46, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  const a = Math.PI * (1.08 + u * 0.84);
  const mx = x + 62 + Math.cos(a) * 46, my = 108 + Math.sin(a) * 46;
  ctx.fillStyle = '#f7e7c3';
  ctx.beginPath(); ctx.arc(mx, my, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#16233f';
  ctx.beginPath(); ctx.arc(mx + 2.6, my - 1.6, 5.2, 0, TAU); ctx.fill();

  // Towers: three little lighthouses, lit or dark.
  caption(ctx, 'BEACONS', x + 196, 40, 11.5, 'rgba(232,211,168,0.78)');
  for (let i = 0; i < 3; i++) {
    const tx = x + 158 + i * 38, lit = i < run.beaconsLit;
    if (lit) glow(ctx, tx, 66, 30, 'rgba(255,196,105,0.9)');
    poly(ctx, [{ x: tx - 8, y: 98 }, { x: tx - 5.5, y: 72 }, { x: tx + 5.5, y: 72 }, { x: tx + 8, y: 98 }],
      lit ? '#8a7a9a' : '#33405e');
    ctx.fillStyle = lit ? '#b83a5e' : '#26324c';
    ctx.fillRect(tx - 7, 84, 14, 4.5);
    ctx.fillStyle = lit ? '#ffe09a' : '#1a2742';
    ctx.fillRect(tx - 6.5, 59, 13, 12);
    ctx.strokeStyle = '#0d1830'; ctx.lineWidth = 1.6; ctx.strokeRect(tx - 6.5, 59, 13, 12);
    poly(ctx, [{ x: tx - 9, y: 59 }, { x: tx, y: 49 }, { x: tx + 9, y: 59 }], '#175e58');
    if (lit) {
      ctx.strokeStyle = 'rgba(255,220,160,0.85)'; ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(tx + s * 8, 65); ctx.lineTo(tx + s * 17, 60); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tx + s * 8, 65); ctx.lineTo(tx + s * 17, 70); ctx.stroke();
      }
    }
  }
  numerals(ctx, `${run.beaconsLit}/3`, x + 196, 108, 17, '#ffd98c');
  // Rings
  caption(ctx, 'RINGS', x + 282, 40, 11.5, 'rgba(232,211,168,0.78)');
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,60,0.9)'; ctx.shadowBlur = 10;
  ctx.strokeStyle = '#ffb648'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x + 282, 70, 17, 0, TAU); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x + 282, 70, 13.5, 0, TAU); ctx.stroke();
  numerals(ctx, String(run.ringsHit), x + 282, 71, 20, INK.cream);
  caption(ctx, 'OF 17', x + 282, 103, 8.5);
}

// ------------------------------------------------------------- the dials
function dial(ctx, cx, cy, r, { label, ticks, needle, readout, unit, arcs = [], sub }) {
  // Wood-and-brass case
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  const case_ = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r * 1.12);
  case_.addColorStop(0, '#f0cd82'); case_.addColorStop(0.55, '#c9973f');
  case_.addColorStop(0.85, '#7a5a24'); case_.addColorStop(1, '#4a3714');
  ctx.fillStyle = case_;
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.10, 0, TAU); ctx.fill();
  ctx.restore();
  const face = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#22355c'); face.addColorStop(0.7, '#13223f'); face.addColorStop(1, '#0a1428');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  // Lamp glow inside the glass, from the panel light below.
  glow(ctx, cx, cy + r * 0.72, r * 1.05, 'rgba(255,186,100,0.34)');

  for (const [a0, a1, col] of arcs) {
    ctx.strokeStyle = col; ctx.lineWidth = r * 0.10;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.845, a0, a1); ctx.stroke();
  }
  for (const tick of ticks) {
    const { a, major, text: labelText, danger } = tick;
    ctx.strokeStyle = danger ? '#ff7a62' : major ? '#f7e7c3' : 'rgba(232,211,168,0.5)';
    ctx.lineWidth = major ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.97, cy + Math.sin(a) * r * 0.97);
    ctx.lineTo(cx + Math.cos(a) * r * (major ? 0.80 : 0.88), cy + Math.sin(a) * r * (major ? 0.80 : 0.88));
    ctx.stroke();
    if (labelText !== undefined) {
      text(ctx, labelText, cx + Math.cos(a) * r * 0.66, cy + Math.sin(a) * r * 0.66,
        r * 0.21, danger ? '#ff9a80' : INK.cream, 'center', 'bold', 'Verdana, sans-serif');
    }
  }
  caption(ctx, label, cx, cy - r * 0.34, Math.max(9, r * 0.135), 'rgba(255,206,140,0.92)');
  if (sub) caption(ctx, sub, cx, cy - r * 0.17, Math.max(7.5, r * 0.10), 'rgba(232,211,168,0.6)');

  // Needle, counterweight and hub.
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(needle);
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 3;
  poly(ctx, [{ x: -r * 0.20, y: r * 0.045 }, { x: r * 0.86, y: 0 }, { x: -r * 0.20, y: -r * 0.045 }], '#ffb648');
  ctx.restore();
  const hub = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, r * 0.14);
  hub.addColorStop(0, '#ffe9b0'); hub.addColorStop(1, '#7a5a24');
  ctx.fillStyle = hub;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.13, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 1.6; ctx.stroke();

  // Digital window — the number you actually read at speed.
  const ww = r * 1.18, wh = r * 0.42;
  rr(ctx, cx - ww / 2, cy + r * 0.40, ww, wh, 8);
  ctx.fillStyle = 'rgba(6,10,22,0.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(224,178,96,0.9)'; ctx.lineWidth = 1.6; ctx.stroke();
  numerals(ctx, readout, cx - (unit ? r * 0.10 : 0), cy + r * 0.40 + wh / 2 + 1, r * 0.34, '#ffd98c');
  if (unit) caption(ctx, unit, cx + ww / 2 - r * 0.17, cy + r * 0.40 + wh / 2 + 2, r * 0.13, 'rgba(232,211,168,0.85)');

  // Glass: one moonlit slash, one soft bloom.
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  poly(ctx, [
    { x: cx - r * 0.95, y: cy + r * 0.25 }, { x: cx - r * 0.28, y: cy - r * 1.05 },
    { x: cx + r * 0.10, y: cy - r * 1.05 }, { x: cx - r * 0.62, y: cy + r * 0.42 },
  ], 'rgba(210,235,255,0.13)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,240,205,0.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.03, 0, TAU); ctx.stroke();
}

const sweep = u => Math.PI * 0.75 + clamp(u, 0, 1) * Math.PI * 1.5;

function flightGauges(ctx, p, t) {
  plate(ctx, 14, H - 188, 352, 174, 20);
  const kt = knotsOf(p);
  const speedTicks = [];
  for (let v = 0; v <= 180; v += 10) {
    speedTicks.push({ a: sweep(v / 180), major: v % 20 === 0, danger: v < 55 || v > 165, text: v % 40 === 0 ? String(v) : undefined });
  }
  dial(ctx, 102, H - 102, 76, {
    label: 'AIRSPEED', sub: 'KNOTS', ticks: speedTicks,
    needle: sweep(kt / 180) + Math.sin(t * 23) * 0.006,
    readout: String(kt), unit: 'KT',
    arcs: [[sweep(55 / 180), sweep(150 / 180), 'rgba(45,212,196,0.55)'],
           [sweep(150 / 180), sweep(1), 'rgba(255,122,47,0.7)'],
           [sweep(0), sweep(52 / 180), 'rgba(255,90,78,0.75)']],
  });
  const ft = feetOf(p);
  const altTicks = [];
  for (let v = 0; v < 50; v++) {
    altTicks.push({ a: -Math.PI / 2 + v / 50 * TAU, major: v % 5 === 0, text: v % 5 === 0 ? String(v / 5) : undefined });
  }
  dial(ctx, 272, H - 102, 76, {
    label: 'ALTITUDE', sub: '× 1,000 FT', ticks: altTicks,
    needle: -Math.PI / 2 + (ft % 10000) / 10000 * TAU,
    readout: fmt(ft), unit: 'FT',
  });
  // Vertical-speed ribbon between the dials.
  const x = 187, y0 = H - 168, y1 = H - 38;
  caption(ctx, 'V/S', x, y0 - 8, 8.5);
  ctx.strokeStyle = 'rgba(232,211,168,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
  for (let i = 0; i <= 8; i++) {
    const y = y0 + i / 8 * (y1 - y0);
    ctx.beginPath(); ctx.moveTo(x - (i === 4 ? 9 : 5), y); ctx.lineTo(x + (i === 4 ? 9 : 5), y); ctx.stroke();
  }
  const vy = clamp(p.vy / 190, -1, 1);
  const my = (y0 + y1) / 2 - vy * (y1 - y0) / 2;
  ctx.fillStyle = vy >= 0 ? '#2dd4c4' : '#ffb648';
  poly(ctx, [{ x: x - 13, y: my }, { x: x - 3, y: my - 7 }, { x: x - 3, y: my + 7 }], vy >= 0 ? '#2dd4c4' : '#ffb648');
  poly(ctx, [{ x: x + 13, y: my }, { x: x + 3, y: my - 7 }, { x: x + 3, y: my + 7 }], vy >= 0 ? '#2dd4c4' : '#ffb648');
}

function engineGauges(ctx, p, run, t) {
  const x = W - 366;
  plate(ctx, x, H - 188, 352, 174, 20);
  const fuelTicks = [];
  const marks = [[0, 'E'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, 'F']];
  for (let v = 0; v <= 20; v++) {
    const m = marks.find(([u]) => Math.abs(u - v / 20) < 0.01);
    fuelTicks.push({ a: sweep(v / 20), major: !!m, danger: v <= 3, text: m ? m[1] : undefined });
  }
  dial(ctx, x + 88, H - 102, 76, {
    label: 'LAMP-OIL', sub: 'OIL', ticks: fuelTicks,
    needle: sweep(run.fuel / 100) + Math.sin(t * 17) * 0.008,
    readout: `${Math.round(run.fuel)}%`,
    arcs: [[sweep(0), sweep(0.16), 'rgba(255,90,78,0.85)'],
           [sweep(0.16), sweep(0.38), 'rgba(255,182,72,0.65)'],
           [sweep(0.38), sweep(1), 'rgba(45,212,196,0.45)']],
  });

  // Hull and throttle as riveted bar gauges.
  const bx = x + 188, bw = 142;
  bar(ctx, bx, H - 158, bw, 'HULL', run.hull / 100, `${Math.round(run.hull)}%`,
    run.hull > 55 ? ['#1f8a80', '#2dd4c4'] : run.hull > 28 ? ['#c97a1e', '#ffb648'] : ['#a8322a', '#ff6a55'], t, run.hull <= 28);
  bar(ctx, bx, H - 102, bw, 'THROTTLE', p.throttle,
    p.throttle > 0.9 ? 'FULL' : p.throttle < 0.32 ? 'IDLE' : 'CRUISE',
    ['#c95f16', '#ffb648'], t, false);
  // Oil pressure and magneto tell-tales, because a panel should chatter.
  caption(ctx, 'MAG', bx + 16, H - 52, 8.5);
  caption(ctx, 'OIL', bx + 58, H - 52, 8.5);
  caption(ctx, 'LAMP', bx + 104, H - 52, 8.5);
  const lamps = [
    [bx + 16, '#5ef0a0', true],
    [bx + 58, run.fuel > 16 ? '#5ef0a0' : '#ff5a4e', run.fuel > 16 || Math.sin(t * 8) > 0],
    [bx + 104, '#ffb648', true],
  ];
  for (const [lx, col, on] of lamps) {
    if (on) glow(ctx, lx, H - 34, 20, 'rgba(255,200,110,0.55)');
    ctx.fillStyle = '#0a1428';
    ctx.beginPath(); ctx.arc(lx, H - 34, 8.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = on ? col : 'rgba(120,130,150,0.4)';
    ctx.beginPath(); ctx.arc(lx, H - 34, 5.5, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(lx - 1.8, H - 36, 1.8, 0, TAU); ctx.fill();
  }
}

function bar(ctx, x, y, w, label, u, value, [dark, bright], t, alarm) {
  caption(ctx, label, x, y, 10, 'rgba(255,206,140,0.92)', 'left');
  numerals(ctx, value, x + w, y, 15, alarm && Math.sin(t * 8) > 0 ? '#ff8a6a' : INK.cream, 'right');
  rr(ctx, x, y + 12, w, 17, 8);
  ctx.fillStyle = 'rgba(6,10,22,0.95)'; ctx.fill();
  ctx.strokeStyle = 'rgba(224,178,96,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
  const fw = clamp(u, 0, 1) * (w - 6);
  if (fw > 3) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, dark); g.addColorStop(1, bright);
    ctx.save();
    ctx.shadowColor = bright; ctx.shadowBlur = 9;
    rr(ctx, x + 3, y + 15, fw, 11, 5.5);
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    rr(ctx, x + 3, y + 15, fw, 4, 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(10,18,36,0.75)'; ctx.lineWidth = 1.6;
  for (let i = 1; i < 10; i++) {
    const sx = x + i / 10 * w;
    ctx.beginPath(); ctx.moveTo(sx, y + 13); ctx.lineTo(sx, y + 28); ctx.stroke();
  }
}

// -------------------------------------------------------- guidance & news
function objectiveMarker(ctx, state, t) {
  const { plane: p, course, cam, run } = state;
  const obj = nextObjective(course, p.z);
  if (!obj || !cam) return;
  const showDiamond = obj.z - p.z < 2600;
  const d = obj.z - p.z;
  const at = cam.project(Math.max(d, 60), obj.x, obj.y + 130);
  const mx = clamp(at.x, 70, W - 70), my = clamp(at.y - 26, 128, 430);
  const bob = Math.sin(t * 3.2) * 5;
  const col = obj.kind === 'runway' ? '#2dd4c4' : '#ffb648';
  if (showDiamond) {
  ctx.save();
  ctx.translate(mx, my + bob);
  ctx.shadowColor = col; ctx.shadowBlur = 14;
  poly(ctx, [{ x: 0, y: 16 }, { x: -11, y: -2 }, { x: 0, y: -16 }, { x: 11, y: -2 }], col);
  ctx.restore();
  ctx.fillStyle = '#0d1830';
  poly(ctx, [{ x: mx, y: my + bob + 8 }, { x: mx - 5.5, y: my + bob - 2 }, { x: mx, y: my + bob - 9 }, { x: mx + 5.5, y: my + bob - 2 }], '#0d1830');
  }

  // The keeper's chit, pinned at the foot of the panel.
  const label = run.mission.ringsNeeded && obj.kind !== 'runway'
    ? `NEXT · ${obj.label} · ${Math.max(0, Math.round(d))} m`
    : `NEXT · ${obj.label} · ${Math.max(0, Math.round(d))} m`;
  const w = 356;
  plate(ctx, W / 2 - w / 2, H - 44, w, 34, 10);
  ctx.fillStyle = col;
  poly(ctx, [{ x: W / 2 - w / 2 + 26, y: H - 27 + 8 }, { x: W / 2 - w / 2 + 18, y: H - 27 },
             { x: W / 2 - w / 2 + 26, y: H - 27 - 8 }, { x: W / 2 - w / 2 + 34, y: H - 27 }], col);
  text(ctx, label, W / 2 + 12, H - 26, 16.5, INK.cream, 'center', 'bold', 'Georgia, serif', 1.2);
}

function banner(ctx, run, t) {
  const a = clamp(run.messageT / 0.35, 0, 1) * clamp((2.6 - run.messageT) / 0.2 + 1, 0, 1);
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  const y = 150;
  glow(ctx, W / 2, y, 240, 'rgba(255,180,90,0.35)');
  ctx.font = 'bold 34px Georgia, serif';
  const w = ctx.measureText(run.message).width + 92;
  plate(ctx, W / 2 - w / 2, y - 30, w, 60, 14);
  text(ctx, run.message, W / 2, y + 1, 32, '#ffd98c', 'center', 'bold', 'Georgia, serif', 1.5);
  for (const s of [-1, 1]) {
    const lx = W / 2 + s * (w / 2 - 26);
    glow(ctx, lx, y, 30 + Math.sin(t * 8 + s) * 4, 'rgba(255,196,105,0.9)');
    ctx.fillStyle = '#ffe09a';
    ctx.beginPath(); ctx.ellipse(lx, y, 6.5, 9.5, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function warnings(ctx, run, p, t) {
  const notes = [];
  if (run.fuel < 16) notes.push(['LAMP-OIL LOW — THREAD A RING', '#ff8a6a']);
  if (p.speed < 118) notes.push(['STALL — NOSE DOWN, THROTTLE UP', '#ff8a6a']);
  if (run.hull < 30) notes.push(['HULL FAILING — MIND THE WALLS', '#ffb648']);
  notes.slice(0, 1).forEach(([s, col]) => {
    if (Math.sin(t * 6) < -0.55) return;
    const w = 430;
    rr(ctx, W / 2 - w / 2, 196, w, 36, 10);
    ctx.fillStyle = 'rgba(60,14,14,0.88)'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, `⚠  ${s}`, W / 2, 215, 16.5, '#ffd9c9', 'center', 'bold', 'Verdana, sans-serif', 1);
  });
}
