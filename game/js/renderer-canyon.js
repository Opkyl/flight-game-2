// renderer-canyon.js — the Serpent Canyon in pseudo-3D. The world is cut
// into 90-metre slices pinned to an absolute grid (so the rock never
// swims), projected through the chase camera and painted far to near:
// strata walls, braided river, pines, lantern posts, the lit strip.

import { TAU, hash, poly, glow, clamp, lerp } from './painter.js';
import { halfWidthAt, riverAt, COURSE } from './canyon-world.js';

const SEG = 90;
const LEVELS = [0, 0.13, 0.29, 0.47, 0.65, 0.81, 0.92, 1];

// The moon stands over the east rim, so the east wall burns rust and
// ochre while the west keeps its blue shadow. Same rock, two lights.
const EAST = ['#50303c', '#75403a', '#975c3a', '#633e55', '#a97142', '#714759', '#423d68'];
const WEST = ['#2d294e', '#403154', '#584470', '#372f5e', '#6e4e68', '#443d70', '#2d3564'];
const HAZE = [46, 78, 104];

function fogged(hex, d, shade = 0) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = clamp((d - 250) / 3000, 0, 0.82);
  r = lerp(r * (1 - shade), HAZE[0], f); g = lerp(g * (1 - shade), HAZE[1], f); b = lerp(b * (1 - shade), HAZE[2], f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

// One wall cross-section at an absolute z: jagged peak, ledged strata.
function profile(z, side) {
  const id = Math.round(z / SEG);
  const hw = halfWidthAt(z);
  const peak = 545 + hash(id * 3 + (side > 0 ? 17 : 41)) * 118 + 58 * Math.sin(z / 720 + side * 2) + 30 * Math.sin(z / 263 + side * 5);
  return LEVELS.map((t, i) => ({
    lat: side * (hw + Math.pow(t, 1.22) * 460 + (i > 0 && i < 7 ? (hash(id * 13 + i * 7 + side) - 0.5) * 20 : 0)),
    h: t === 0 ? -14 : peak * t + (i > 0 && i < 7 ? (hash(id * 19 + i + side * 5) - 0.5) * 12 : 0),
  }));
}

export function drawCanyon(ctx, cam, plane, t) {
  const first = Math.floor((plane.z - 110) / SEG) * SEG;
  const slices = [];
  for (let z = first; z < plane.z + 3600; z += SEG) slices.push(z);

  for (let i = slices.length - 2; i >= 0; i--) {
    const z0 = slices[i], z1 = slices[i + 1];
    const d0 = z0 - plane.z, d1 = z1 - plane.z;
    drawFloor(ctx, cam, z0, z1, d0, d1, t);
    drawWall(ctx, cam, z0, z1, d0, d1, -1);
    drawWall(ctx, cam, z0, z1, d0, d1, 1);
    drawSliceLife(ctx, cam, z0, d0, t);
  }
}

function drawWall(ctx, cam, z0, z1, d0, d1, side) {
  const a = profile(z0, side), b = profile(z1, side);
  const pa = a.map(p => cam.project(d0, p.lat, p.h));
  const pb = b.map(p => cam.project(d1, p.lat, p.h));
  const palette = side > 0 ? EAST : WEST;
  const id = Math.round(z0 / SEG);

  for (let i = 0; i < LEVELS.length - 1; i++) {
    // Each stratum gets its own weather: some slices sun-baked, some damp.
    const shade = (hash(id * 7 + i * 3 + side) - 0.40) * 0.52;
    poly(ctx, [pa[i], pa[i + 1], pb[i + 1], pb[i]], fogged(palette[i], d0, shade));

    // Ledge lip catching the moon.
    if (d0 < 1900) {
      ctx.strokeStyle = side > 0 ? 'rgba(255,206,150,0.34)' : 'rgba(170,195,240,0.22)';
      ctx.lineWidth = Math.max(1, 3.2 * pa[i + 1].s);
      ctx.beginPath(); ctx.moveTo(pa[i + 1].x, pa[i + 1].y); ctx.lineTo(pb[i + 1].x, pb[i + 1].y); ctx.stroke();
    }
    // Rockfall scars and bedding cracks on the near walls.
    if (d0 < 2100 && pa[i].s > 0.10) {
      const n = 3;
      for (let k = 0; k < n; k++) {
        const u = hash(id * 29 + i * 11 + k * 5 + side);
        const top = { x: lerp(pa[i + 1].x, pb[i + 1].x, u), y: lerp(pa[i + 1].y, pb[i + 1].y, u) };
        const bot = { x: lerp(pa[i].x, pb[i].x, u + (hash(k + id) - 0.5) * 0.12), y: lerp(pa[i].y, pb[i].y, u) };
        ctx.strokeStyle = k === 0 ? 'rgba(255,214,170,0.20)' : 'rgba(12,8,24,0.36)';
        ctx.lineWidth = Math.max(1, 4.5 * pa[i].s * (k === 0 ? 0.6 : 1));
        ctx.beginPath(); ctx.moveTo(top.x, top.y);
        ctx.quadraticCurveTo((top.x + bot.x) / 2 + (hash(k * 3 + id) - 0.5) * 22 * pa[i].s, (top.y + bot.y) / 2, bot.x, bot.y);
        ctx.stroke();
      }
      // Scrub clinging to the ledge.
      if (i >= 2 && hash(id * 3 + i + side * 9) > 0.42) {
        const u = hash(id + i * 17);
        const x = lerp(pa[i + 1].x, pb[i + 1].x, u), y = lerp(pa[i + 1].y, pb[i + 1].y, u);
        const s = pa[i + 1].s;
        ctx.fillStyle = side > 0 ? '#1d4038' : '#16303c';
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          ctx.ellipse(x + (k - 2) * 13 * s, y - 6 * s - hash(k + id) * 9 * s, 15 * s, 9 * s, 0, 0, TAU);
          ctx.fill();
        }
      }
    }
  }
  // The rim itself: a bright torn edge against the sky.
  ctx.strokeStyle = side > 0 ? 'rgba(255,216,165,0.75)' : 'rgba(185,208,250,0.55)';
  ctx.lineWidth = Math.max(1.2, 4 * pa[7].s);
  ctx.beginPath(); ctx.moveTo(pa[7].x, pa[7].y); ctx.lineTo(pb[7].x, pb[7].y); ctx.stroke();

  // Pines standing on the rim, black against the moon haze.
  if (hash(id * 5 + side * 23) > 0.38 && d0 > -60) {
    const u = hash(id * 31 + side);
    const p = { x: lerp(pa[7].x, pb[7].x, u), y: lerp(pa[7].y, pb[7].y, u), s: pa[7].s };
    if (p.s > 0.05) pine(ctx, p.x, p.y + 4 * p.s, (68 + hash(id) * 48) * p.s, '#0e1a2e');
  }
}

function drawFloor(ctx, cam, z0, z1, d0, d1, t) {
  const hw0 = halfWidthAt(z0) + 30, hw1 = halfWidthAt(z1) + 30;
  const id = Math.round(z0 / SEG);
  const L0 = cam.project(d0, -hw0, 0), R0 = cam.project(d0, hw0, 0);
  const L1 = cam.project(d1, -hw1, 0), R1 = cam.project(d1, hw1, 0);
  // Canyon floor: violet sand, banded by old flood lines.
  poly(ctx, [L0, R0, R1, L1], fogged(id % 2 ? '#37304e' : '#3e3450', d0, (hash(id) - 0.5) * 0.14));
  // Talus aprons at the foot of each wall.
  for (const side of [-1, 1]) {
    poly(ctx, [
      cam.project(d0, side * hw0, 26), cam.project(d0, side * (hw0 - 120), 0),
      cam.project(d1, side * (halfWidthAt(z1) - 90), 0), cam.project(d1, side * hw1, 26),
    ], fogged(side > 0 ? '#4c3450' : '#322c52', d0));
  }

  const onStrip = z1 > COURSE.runwayZ - 200 && z0 < COURSE.runwayEnd + 300;
  if (!onStrip || z0 < COURSE.runwayZ - 500) drawRiver(ctx, cam, z0, z1, d0, d1, t);
  if (z1 > COURSE.runwayZ && z0 < COURSE.runwayEnd) drawStrip(ctx, cam, z0, z1, d0, d1, t);
}

function drawRiver(ctx, cam, z0, z1, d0, d1, t) {
  const id = Math.round(z0 / SEG);
  const c0 = riverAt(z0), c1 = riverAt(z1);
  const w0 = 112 + hash(id) * 26, w1 = 112 + hash(id + 1) * 26;
  // Wet sand margin, then deep water, then the moon's road down the middle.
  poly(ctx, [cam.project(d0, c0 - w0 - 34, 1), cam.project(d0, c0 + w0 + 34, 1),
             cam.project(d1, c1 + w1 + 34, 1), cam.project(d1, c1 - w1 - 34, 1)], fogged('#5a4a58', d0));
  poly(ctx, [cam.project(d0, c0 - w0, 2), cam.project(d0, c0 + w0, 2),
             cam.project(d1, c1 + w1, 2), cam.project(d1, c1 - w1, 2)], fogged('#0f4a63', d0));
  poly(ctx, [cam.project(d0, c0 - w0 * 0.55, 3), cam.project(d0, c0 + w0 * 0.4, 3),
             cam.project(d1, c1 + w1 * 0.4, 3), cam.project(d1, c1 - w1 * 0.55, 3)], fogged('#17708a', d0));
  poly(ctx, [cam.project(d0, c0 + 6, 4), cam.project(d0, c0 + w0 * 0.34, 4),
             cam.project(d1, c1 + w1 * 0.34, 4), cam.project(d1, c1 + 6, 4)], fogged('#2b9db0', d0));

  // Moon glints and riffle foam, alive and shimmering.
  if (d0 < 1700) {
    for (let k = 0; k < 7; k++) {
      const u = hash(id * 37 + k * 13), v = hash(id * 41 + k * 7);
      const d = lerp(d0, d1, v), c = lerp(c0, c1, v);
      const p = cam.project(d, c + (u - 0.38) * w0 * 1.25, 5);
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.2 + id + k * 1.7));
      ctx.fillStyle = k < 4 ? `rgba(255,236,190,${0.75 * tw})` : `rgba(170,240,240,${0.6 * tw})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, Math.max(1.5, (16 + hash(k + id) * 30) * p.s), Math.max(0.8, 3.4 * p.s), 0, 0, TAU);
      ctx.fill();
    }
  }
}

// The lit strip at Serpent's Tail: graded gravel, painted threshold,
// centreline dashes and two rows of oil lamps burning all night.
function drawStrip(ctx, cam, z0, z1, d0, d1, t) {
  const id = Math.round(z0 / SEG);
  poly(ctx, [cam.project(d0, -150, 3), cam.project(d0, 150, 3),
             cam.project(d1, 150, 3), cam.project(d1, -150, 3)], fogged('#6b5a52', d0));
  poly(ctx, [cam.project(d0, -118, 5), cam.project(d0, 118, 5),
             cam.project(d1, 118, 5), cam.project(d1, -118, 5)], fogged(id % 2 ? '#2e3448' : '#333a52', d0));
  // Edge paint.
  for (const side of [-1, 1]) {
    poly(ctx, [cam.project(d0, side * 112, 6), cam.project(d0, side * 104, 6),
               cam.project(d1, side * 104, 6), cam.project(d1, side * 112, 6)], fogged('#e8d3a8', d0));
  }
  // Centreline dashes.
  if (id % 2 === 0) {
    poly(ctx, [cam.project(d0 + 8, -6, 6), cam.project(d0 + 8, 6, 6),
               cam.project(d1 - 8, 6, 6), cam.project(d1 - 8, -6, 6)], fogged('#f7e7c3', d0));
  }
  // Threshold piano keys.
  if (z0 < COURSE.runwayZ + SEG && z1 > COURSE.runwayZ) {
    for (let k = -3; k <= 3; k++) {
      if (!k) continue;
      poly(ctx, [cam.project(d0 + 6, k * 30 - 8, 7), cam.project(d0 + 6, k * 30 + 8, 7),
                 cam.project(d0 + 78, k * 30 + 8, 7), cam.project(d0 + 78, k * 30 - 8, 7)], '#f2e2bc');
    }
  }
  // Oil lamps down both edges, and green threshold lights.
  for (const side of [-1, 1]) {
    const p = cam.project(d0, side * 138, 16);
    if (p.s < 0.03) continue;
    const flick = 0.85 + Math.sin(t * 7 + id * 2 + side) * 0.15;
    glow(ctx, p.x, p.y, 46 * p.s * flick + 4, 'rgba(255,190,95,0.85)');
    ctx.fillStyle = '#ffe3a8';
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, 7 * p.s), 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,30,0.9)'; ctx.lineWidth = Math.max(1, 3 * p.s);
    const foot = cam.project(d0, side * 138, 0);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(foot.x, foot.y); ctx.stroke();
  }
}

// What lives in one slice: bank pines, boulders, a lantern post marking
// the keeper's path, now and then a tent with somebody awake inside.
function drawSliceLife(ctx, cam, z, d, t) {
  const id = Math.round(z / SEG);
  if (d < -120 || d > 2600) return;
  const hw = halfWidthAt(z), river = riverAt(z);

  for (const side of [-1, 1]) {
    const r = hash(id * 7 + (side > 0 ? 3 : 61));
    if (r > 0.30) {
      const lat = side * (hw - 55 - hash(id + side) * 90);
      const p = cam.project(d + hash(id * 3 + side) * SEG, lat, 0);
      if (p.s > 0.04) {
        pine(ctx, p.x, p.y, (130 + hash(id * 9 + side) * 110) * p.s, side > 0 ? '#12332f' : '#0f2a36');
        if (r > 0.72) pine(ctx, p.x + 46 * p.s * side, p.y + 6 * p.s, 95 * p.s, '#0d2630');
      }
    }
    if (hash(id * 11 + side * 7) > 0.55) {   // fallen boulder
      const p = cam.project(d + 40, side * (hw - 40 - hash(id) * 70), 0);
      if (p.s > 0.05) boulder(ctx, p.x, p.y, (34 + hash(id + 2) * 40) * p.s, side, id);
    }
  }
  // Mid-river rock with foam at its shoulders.
  if (hash(id * 13) > 0.62 && z < COURSE.runwayZ - 400) {
    const p = cam.project(d + 30, river + (hash(id) - 0.5) * 90, 4);
    if (p.s > 0.05) {
      ctx.fillStyle = 'rgba(190,245,245,0.5)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 4 * p.s, 44 * p.s, 8 * p.s, 0, 0, TAU); ctx.fill();
      boulder(ctx, p.x, p.y + 6 * p.s, 30 * p.s, 1, id + 7);
    }
  }
  // The keeper's lantern posts, every third slice, alternating banks.
  if (id % 3 === 0) {
    const side = (id / 3) % 2 ? 1 : -1;
    const lat = clamp(river + side * 165, -hw + 40, hw - 40);
    const top = cam.project(d, lat, 74), foot = cam.project(d, lat, 0);
    if (top.s > 0.035) {
      ctx.strokeStyle = '#1a1426'; ctx.lineWidth = Math.max(1.4, 6 * top.s);
      ctx.beginPath(); ctx.moveTo(foot.x, foot.y); ctx.lineTo(top.x, top.y);
      ctx.lineTo(top.x - side * 26 * top.s, top.y + 4 * top.s); ctx.stroke();
      const lx = top.x - side * 26 * top.s, ly = top.y + 18 * top.s;
      const flick = 0.88 + Math.sin(t * 6 + id * 3.1) * 0.12;
      glow(ctx, lx, ly, (74 * top.s + 5) * flick, 'rgba(255,186,92,0.90)');
      ctx.fillStyle = '#2a1c10';
      const w = Math.max(2.5, 17 * top.s), h = Math.max(3.5, 24 * top.s);
      ctx.fillRect(lx - w / 2 - 2, ly - h / 2 - 3, w + 4, 4);
      ctx.fillStyle = '#ffd98c'; ctx.fillRect(lx - w / 2, ly - h / 2, w, h);
      ctx.fillStyle = '#fff3d0'; ctx.fillRect(lx - w * 0.22, ly - h * 0.3, w * 0.44, h * 0.6);
      // its reflection trembling in the river
      const rp = cam.project(d, river + side * 40, 4);
      ctx.fillStyle = `rgba(255,190,100,${0.35 * flick})`;
      ctx.beginPath(); ctx.ellipse(rp.x, rp.y, 26 * rp.s + 2, 4.5 * rp.s + 1, 0, 0, TAU); ctx.fill();
    }
  }
  // A prospector's tent, lamp lit, mule asleep. Rare, and worth it.
  if (hash(id * 17) > 0.93 && d < 1500) {
    const side = hash(id) > 0.5 ? 1 : -1;
    const p = cam.project(d, side * (hw - 130), 0);
    if (p.s > 0.07) {
      const s = p.s;
      glow(ctx, p.x, p.y - 26 * s, 90 * s, 'rgba(255,180,90,0.55)');
      poly(ctx, [{ x: p.x - 62 * s, y: p.y }, { x: p.x, y: p.y - 66 * s }, { x: p.x + 62 * s, y: p.y }], '#8a6a4a');
      poly(ctx, [{ x: p.x, y: p.y - 66 * s }, { x: p.x + 62 * s, y: p.y }, { x: p.x + 8 * s, y: p.y }], '#6e543c');
      poly(ctx, [{ x: p.x - 16 * s, y: p.y }, { x: p.x, y: p.y - 44 * s }, { x: p.x + 16 * s, y: p.y }], '#ffd98c');
    }
  }
}

export function pine(ctx, x, y, h, col) {
  if (h < 4) return;
  ctx.strokeStyle = '#241820'; ctx.lineWidth = Math.max(1, h * 0.045);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h * 0.3); ctx.stroke();
  ctx.fillStyle = col;
  for (let i = 0; i < 4; i++) {
    const ty = y - h * (0.16 + i * 0.21), w = h * (0.34 - i * 0.065);
    ctx.beginPath();
    ctx.moveTo(x - w, ty);
    ctx.quadraticCurveTo(x - w * 0.4, ty - h * 0.05, x, ty - h * 0.30);
    ctx.quadraticCurveTo(x + w * 0.4, ty - h * 0.05, x + w, ty);
    ctx.quadraticCurveTo(x, ty + h * 0.055, x - w, ty);
    ctx.fill();
  }
  // moonlight caught on the east needles
  ctx.strokeStyle = 'rgba(160,220,205,0.35)'; ctx.lineWidth = Math.max(1, h * 0.02);
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x + h * 0.16, y - h * 0.55, x + h * 0.3, y - h * 0.18); ctx.stroke();
}

function boulder(ctx, x, y, r, side, seed) {
  const pts = [];
  for (let i = 0; i <= 7; i++) {
    const a = Math.PI + i / 7 * Math.PI;
    pts.push({ x: x + Math.cos(a) * r * (0.85 + hash(seed + i) * 0.3), y: y + Math.sin(a) * r * 0.78 });
  }
  poly(ctx, pts, side > 0 ? '#5d4050' : '#3a3560');
  poly(ctx, [pts[2], pts[3], pts[4], { x, y: y - r * 0.2 }], side > 0 ? '#7d5660' : '#4c4780');
  ctx.strokeStyle = 'rgba(255,214,170,0.5)'; ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.beginPath(); ctx.moveTo(pts[3].x, pts[3].y); ctx.lineTo(pts[5].x, pts[5].y); ctx.stroke();
}
