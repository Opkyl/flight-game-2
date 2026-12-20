// painter.js — the small box of brushes every renderer shares.
// No game knowledge lives here: just shapes, gradients, glow and type.

export const W = 1280;
export const H = 720;

export const INK = {
  cream: '#f7e7c3', parchment: '#e8d3a8', amber: '#ffb648', ember: '#ff7a2f',
  brass: '#c9973f', teal: '#2dd4c4', river: '#7fe7dc', navy: '#0d1830',
  panel: 'rgba(10,18,36,0.86)', red: '#ff5a4e', green: '#5ef0a0',
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

// Deterministic hash so the canyon looks identical on every visit.
export function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function poly(ctx, pts, fill) {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

export function line(ctx, a, b, style, width = 1) {
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = style; ctx.lineWidth = width; ctx.stroke();
}

// A soft radial bloom — lantern light, moon halo, beacon fire.
export function glow(ctx, x, y, r, inner, outer = 'rgba(255,150,40,0)') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.38)'));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}

// Brass-rimmed instrument plate, the HUD's one piece of furniture.
export function plate(ctx, x, y, w, h, r = 14) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = vgrad(ctx, y, y + h, [[0, 'rgba(24,38,66,0.92)'], [0.5, 'rgba(11,20,40,0.92)'], [1, 'rgba(7,12,26,0.94)']]);
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, r); ctx.strokeStyle = 'rgba(224,178,96,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
  rr(ctx, x + 3.5, y + 3.5, w - 7, h - 7, r - 3); ctx.strokeStyle = 'rgba(255,220,160,0.18)'; ctx.lineWidth = 1; ctx.stroke();
  // corner screws
  ctx.fillStyle = '#d9b06a';
  for (const [sx, sy] of [[x + 10, y + 10], [x + w - 10, y + 10], [x + 10, y + h - 10], [x + w - 10, y + h - 10]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,10,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(sx - 1.8, sy + 1.8); ctx.lineTo(sx + 1.8, sy - 1.8); ctx.stroke();
  }
}

export function text(ctx, s, x, y, size, color = INK.cream, align = 'center', weight = 'bold', family = 'Georgia, serif', spacing = 0) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = spacing ? 'left' : align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (!spacing) { ctx.fillText(s, x, y); ctx.restore(); return; }
  const widths = [...s].map(ch => ctx.measureText(ch).width + spacing);
  const total = widths.reduce((a, b) => a + b, 0) - spacing;
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  [...s].forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += widths[i]; });
  ctx.restore();
}

// Small engraved caption under a dial or a number.
export const caption = (ctx, s, x, y, size = 11, color = 'rgba(232,211,168,0.78)', align = 'center') =>
  text(ctx, s, x, y, size, color, align, 'bold', 'Verdana, sans-serif', 2.2);

export const numerals = (ctx, s, x, y, size, color = INK.cream, align = 'center') => {
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,60,0.45)'; ctx.shadowBlur = 9;
  text(ctx, s, x, y, size, color, align, 'bold', 'Georgia, serif');
  ctx.restore();
};

export const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
