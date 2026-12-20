// renderer-plane.js — "Moth", the keeper's lantern biplane, seen from
// the chase camera: two fabric wings full of ribs and rigging, a brass
// cowl, mail sacks, a pilot in a long red scarf, and more oil lanterns
// than any airworthiness inspector would allow.

import { TAU, poly, glow, lerp, clamp } from './painter.js';

export function drawPlane(ctx, cam, plane, t, run) {
  const p = cam.planeScreen();
  const bob = Math.sin(t * 2.1) * 4 + Math.sin(t * 5.7) * 1.6;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(plane.bank * 0.62);
  const squash = 1 - plane.pitch * 0.10;
  ctx.scale(0.94, squash * 0.94);

  headlampBeam(ctx, t, run);
  propeller(ctx, t, plane);
  wing(ctx, { span: 296, y: -132, chord: 47, dihedral: 17, upper: true, t });
  rigging(ctx);
  wing(ctx, { span: 250, y: -30, chord: 42, dihedral: 11, upper: false, t });
  landingGear(ctx);
  fuselage(ctx, t, run);
  cockpit(ctx, t, plane);
  tail(ctx, plane);
  lanterns(ctx, t, run);
  navLights(ctx, t);
  ctx.restore();
}

// The great brass headlamp throws a road of light up the canyon.
function headlampBeam(ctx, t, run) {
  const strength = run && run.fuel < 14 ? 0.45 + Math.sin(t * 13) * 0.2 : 1;
  const g = ctx.createLinearGradient(0, -96, 0, -430);
  g.addColorStop(0, `rgba(255,224,170,${0.20 * strength})`);
  g.addColorStop(0.5, `rgba(255,196,110,${0.13 * strength})`);
  g.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-13, -98); ctx.lineTo(13, -98);
  ctx.lineTo(150, -430); ctx.quadraticCurveTo(0, -462, -150, -430);
  ctx.closePath(); ctx.fill();
  // Moths and river mist caught in the beam.
  for (let i = 0; i < 22; i++) {
    const u = ((t * 0.55 + i / 22) % 1);
    const y = -110 - u * 300;
    const x = Math.sin(i * 12.9 + t * 2) * (14 + u * 105);
    ctx.fillStyle = `rgba(255,236,195,${0.75 * (1 - u) * strength})`;
    ctx.beginPath(); ctx.arc(x, y, 1.4 + (1 - u) * 1.8, 0, TAU); ctx.fill();
  }
}

function propeller(ctx, t, plane) {
  const cx = 0, cy = -98, r = 104;
  // The disc: two translucent sweeps and a bright rim where the tips bite.
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
  g.addColorStop(0, 'rgba(230,205,170,0.05)');
  g.addColorStop(0.72, 'rgba(220,190,150,0.22)');
  g.addColorStop(0.94, 'rgba(255,226,180,0.46)');
  g.addColorStop(1, 'rgba(255,226,180,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.97, 0, 0, TAU); ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  for (let k = 0; k < 2; k++) {
    ctx.save();
    ctx.rotate(t * 34 * (0.5 + plane.throttle) + k * Math.PI);
    const bg = ctx.createLinearGradient(0, 0, 0, -r);
    bg.addColorStop(0, 'rgba(70,44,24,0.55)');
    bg.addColorStop(0.8, 'rgba(120,78,40,0.30)');
    bg.addColorStop(1, 'rgba(255,214,150,0.45)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-13, -r * 0.55, -5, -r);
    ctx.quadraticCurveTo(4, -r * 1.02, 8, -r * 0.9);
    ctx.quadraticCurveTo(11, -r * 0.45, 6, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,232,190,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.97, 0, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
}

// One fabric wing: teal dope, cream ribs, amber tips, a crescent-moon
// insignia, ailerons, and a scalloped trailing edge.
function wing(ctx, { span, y, chord, dihedral, upper }) {
  for (const side of [-1, 1]) {
    const tipY = y - dihedral;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(0, y - chord * 0.52);
      ctx.quadraticCurveTo(side * span * 0.55, y - chord * 0.58 - dihedral * 0.55,
                           side * (span - 26), tipY - chord * 0.46);
      ctx.quadraticCurveTo(side * (span + 8), tipY - chord * 0.30, side * span, tipY + chord * 0.06);
      ctx.quadraticCurveTo(side * (span - 6), tipY + chord * 0.40, side * (span - 44), tipY + chord * 0.46);
      // trailing edge, scalloped between the ribs
      const n = 9;
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        const x = side * lerp(span - 44, 6, u);
        const yy = lerp(tipY + chord * 0.46, y + chord * 0.52, u);
        ctx.quadraticCurveTo(x + side * span / n * 0.5, yy - 5.5, x, yy);
      }
      ctx.closePath();
    };
    const g = ctx.createLinearGradient(0, y - chord, 0, y + chord * 0.7);
    if (upper) { g.addColorStop(0, '#2a8a86'); g.addColorStop(0.45, '#1a6a6e'); g.addColorStop(1, '#11454e'); }
    else { g.addColorStop(0, '#226f70'); g.addColorStop(0.5, '#15545c'); g.addColorStop(1, '#0d3844'); }
    shape(); ctx.fillStyle = g; ctx.fill();

    ctx.save(); shape(); ctx.clip();
    // Sun-faded panels between the ribs, and warm lantern light inboard.
    for (let i = 0; i < 13; i++) {
      const x = side * (i / 13) * span;
      ctx.fillStyle = i % 2 ? 'rgba(255,240,205,0.07)' : 'rgba(4,20,28,0.13)';
      ctx.fillRect(Math.min(x, x + side * span / 13), y - chord - 24, span / 13, chord * 2 + 48);
    }
    const warm = ctx.createRadialGradient(side * 60, y + 30, 0, side * 60, y + 30, span * 0.85);
    warm.addColorStop(0, 'rgba(255,186,100,0.38)');
    warm.addColorStop(1, 'rgba(255,186,100,0)');
    ctx.fillStyle = warm; ctx.fillRect(-span - 20, y - chord - 30, span * 2 + 40, chord * 2 + 70);
    // Amber tip with a crimson stripe, the keeper's colours.
    ctx.fillStyle = '#d98a26';
    ctx.fillRect(side > 0 ? span - 62 : -span - 10, y - chord - 30, 72, chord * 2 + 70);
    ctx.fillStyle = '#a8324a';
    ctx.fillRect(side > 0 ? span - 76 : -span + 62, y - chord - 30, 13, chord * 2 + 70);
    ctx.fillStyle = '#f2ddae';
    ctx.fillRect(side > 0 ? span - 84 : -span + 76, y - chord - 30, 6, chord * 2 + 70);
    // Ribs and stitching.
    ctx.strokeStyle = 'rgba(8,30,38,0.55)'; ctx.lineWidth = 2;
    for (let i = 1; i < 14; i++) {
      const u = i / 14, x = side * u * span;
      const yy = y - dihedral * u;
      ctx.beginPath();
      ctx.moveTo(x + side * 5, yy - chord * 0.56);
      ctx.quadraticCurveTo(x, yy, x - side * 3, yy + chord * 0.54);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(240,222,180,0.30)'; ctx.lineWidth = 1.2;
    for (let i = 1; i < 14; i++) {
      const u = i / 14, x = side * u * span + side * 3;
      const yy = y - dihedral * u;
      ctx.beginPath(); ctx.moveTo(x, yy - chord * 0.5); ctx.lineTo(x - side * 6, yy + chord * 0.5); ctx.stroke();
    }
    // Spar line and the aileron hinge outboard.
    ctx.strokeStyle = 'rgba(6,26,34,0.65)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y - chord * 0.18);
    ctx.quadraticCurveTo(side * span * 0.5, y - chord * 0.2 - dihedral * 0.5, side * span, tipY - chord * 0.1);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * span * 0.56, y + chord * 0.16 - dihedral * 0.56);
    ctx.lineTo(side * (span - 30), tipY + chord * 0.14);
    ctx.moveTo(side * span * 0.56, y + chord * 0.16 - dihedral * 0.56);
    ctx.lineTo(side * span * 0.56, y + chord * 0.52 - dihedral * 0.56);
    ctx.stroke();
    ctx.restore();

    shape();
    ctx.strokeStyle = 'rgba(6,22,30,0.9)'; ctx.lineWidth = 2.4; ctx.stroke();
    // Moonlit leading edge.
    ctx.beginPath();
    ctx.moveTo(0, y - chord * 0.52);
    ctx.quadraticCurveTo(side * span * 0.55, y - chord * 0.58 - dihedral * 0.55,
                         side * (span - 26), tipY - chord * 0.46);
    ctx.strokeStyle = upper ? 'rgba(215,238,255,0.85)' : 'rgba(180,220,235,0.55)';
    ctx.lineWidth = upper ? 3.4 : 2.4; ctx.stroke();

    // Crescent-and-lantern insignia, hand-painted, slightly crooked.
    if (upper) {
      const ix = side * span * 0.70, iy = y - dihedral * 0.70 + 1;
      ctx.save();
      ctx.translate(ix, iy); ctx.scale(1, 0.62); ctx.rotate(side * 0.06);
      ctx.fillStyle = '#f2ddae';
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1a6a6e';
      ctx.beginPath(); ctx.arc(side * 10, -5, 23, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffb648';
      ctx.beginPath(); ctx.arc(side * 13, 8, 5.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(242,221,174,0.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 32, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }
  // Centre section and the gravity tank that feeds every lantern aboard.
  if (upper) {
    ctx.fillStyle = '#15545c';
    ctx.beginPath(); ctx.roundRect(-52, y - chord * 0.56, 104, chord * 1.08, 12); ctx.fill();
    const g = ctx.createLinearGradient(-34, 0, 34, 0);
    g.addColorStop(0, '#7a5a24'); g.addColorStop(0.35, '#e3b45e');
    g.addColorStop(0.55, '#fff0bc'); g.addColorStop(1, '#8a6528');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, y - 2, 35, 19, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,10,0.85)'; ctx.lineWidth = 2;
    for (const x of [-20, 0, 20]) {
      ctx.beginPath(); ctx.ellipse(x, y - 2, 5, 18.4, 0, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = '#3a2a12';
    ctx.beginPath(); ctx.arc(0, y - 16, 6.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e3b45e';
    ctx.beginPath(); ctx.arc(0, y - 17, 4, 0, TAU); ctx.fill();
  }
}

// Interplane struts in varnished spruce, and every flying wire.
function rigging(ctx) {
  const bays = [72, 178];
  ctx.strokeStyle = 'rgba(12,16,30,0.72)'; ctx.lineWidth = 1.3;
  for (const side of [-1, 1]) {
    for (const [a, b] of [[18, 72], [72, 178], [178, 262]]) {
      ctx.beginPath();
      ctx.moveTo(side * a, -118 - a * 0.05); ctx.lineTo(side * b, -18 - b * 0.03);
      ctx.moveTo(side * b, -118 - b * 0.05); ctx.lineTo(side * a, -18 - a * 0.03);
      ctx.stroke();
    }
  }
  for (const side of [-1, 1]) for (const x of bays) {
    for (const lean of [-9, 9]) {
      const g = ctx.createLinearGradient(side * x - 6, 0, side * x + 6, 0);
      g.addColorStop(0, '#5a3c1e'); g.addColorStop(0.5, '#c08d4e'); g.addColorStop(1, '#4a3018');
      ctx.strokeStyle = g; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * x + lean * 0.4, -122 - x * 0.05);
      ctx.lineTo(side * (x - 8) - lean * 0.4, -24 - x * 0.03);
      ctx.stroke();
    }
    // brass fittings
    ctx.fillStyle = '#e3b45e';
    for (const y of [-120 - x * 0.05, -26 - x * 0.03]) {
      ctx.beginPath(); ctx.arc(side * (x - 4), y, 4.6, 0, TAU); ctx.fill();
    }
  }
  // Cabane struts up from the fuselage to the centre section.
  ctx.strokeStyle = '#8a6528'; ctx.lineWidth = 5.5;
  for (const side of [-1, 1]) for (const [x0, y0] of [[16, -74], [24, -40]]) {
    ctx.beginPath(); ctx.moveTo(side * x0, y0); ctx.lineTo(side * 40, -122); ctx.stroke();
  }
}

function landingGear(ctx) {
  ctx.strokeStyle = '#2c2c3c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 26, -6); ctx.lineTo(side * 88, 52);
    ctx.moveTo(side * 40, -26); ctx.lineTo(side * 88, 52);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-88, 54); ctx.lineTo(88, 54); ctx.stroke();
  // Bungee wrapping on the axle.
  ctx.strokeStyle = '#a8324a'; ctx.lineWidth = 3;
  for (let x = -70; x <= 70; x += 9) {
    ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x + 5, 60); ctx.stroke();
  }
  for (const side of [-1, 1]) {
    const x = side * 94, y = 56;
    ctx.fillStyle = '#171724';
    ctx.beginPath(); ctx.ellipse(x, y, 17, 30, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#26263a';
    ctx.beginPath(); ctx.ellipse(x, y, 12.5, 24, 0, 0, TAU); ctx.fill();
    // Spoked wheel with a cream canvas cover and the keeper's crescent.
    ctx.fillStyle = '#e6d2a4';
    ctx.beginPath(); ctx.ellipse(x, y, 9.5, 19, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,40,0.7)'; ctx.lineWidth = 1.4;
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 18); ctx.stroke();
    }
    ctx.fillStyle = '#a8324a';
    ctx.beginPath(); ctx.ellipse(x, y, 4.5, 8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(220,235,255,0.5)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(x, y, 17, 30, 0, Math.PI * 1.15, Math.PI * 1.7); ctx.stroke();
  }
}

function fuselage(ctx, t, run) {
  // Brass cowl and the great headlamp at the nose.
  glow(ctx, 0, -94, 92, 'rgba(255,206,120,0.80)');
  const cowl = ctx.createRadialGradient(-12, -108, 4, 0, -94, 46);
  cowl.addColorStop(0, '#ffe9b0'); cowl.addColorStop(0.4, '#d9a44a');
  cowl.addColorStop(0.8, '#8a6528'); cowl.addColorStop(1, '#5a4016');
  ctx.fillStyle = cowl;
  ctx.beginPath(); ctx.ellipse(0, -94, 37, 33, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(50,34,10,0.9)'; ctx.lineWidth = 2.4; ctx.stroke();
  // Cylinder heads poking out, exhaust stacks trailing sparks.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#2c2c3c';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.roundRect(side * 30 - 7, -112 + k * 15, 15, 10, 3);
      ctx.fill();
    }
    ctx.strokeStyle = '#4a3428'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(side * 34, -78);
    ctx.quadraticCurveTo(side * 50, -44, side * 44, -6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,100,0.55)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * 34, -78);
    ctx.quadraticCurveTo(side * 50, -44, side * 44, -6);
    ctx.stroke();
  }
  const lamp = ctx.createRadialGradient(0, -94, 0, 0, -94, 19);
  lamp.addColorStop(0, '#fffdf0'); lamp.addColorStop(0.55, '#ffe09a'); lamp.addColorStop(1, '#e08a26');
  ctx.fillStyle = lamp;
  ctx.beginPath(); ctx.arc(0, -94, 18, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(58,42,18,0.8)';
  for (const a of [0, Math.PI / 3, 2 * Math.PI / 3]) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -18, -94 + Math.sin(a) * -18);
    ctx.lineTo(Math.cos(a) * 18, -94 + Math.sin(a) * 18);
    ctx.stroke();
  }

  // The body: cream fabric over spruce, teal decking, crimson cheatline.
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-30, -92);
    ctx.quadraticCurveTo(-46, -46, -43, 2);
    ctx.quadraticCurveTo(-38, 56, -17, 104);
    ctx.quadraticCurveTo(0, 118, 17, 104);
    ctx.quadraticCurveTo(38, 56, 43, 2);
    ctx.quadraticCurveTo(46, -46, 30, -92);
    ctx.quadraticCurveTo(0, -106, -30, -92);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(-46, 0, 46, 0);
  g.addColorStop(0, '#8d7a68'); g.addColorStop(0.22, '#d9c29a');
  g.addColorStop(0.48, '#f4e3ba'); g.addColorStop(0.74, '#cdb088'); g.addColorStop(1, '#77644f');
  body(); ctx.fillStyle = g; ctx.fill();
  ctx.save(); body(); ctx.clip();
  // Teal spine decking.
  const deck = ctx.createLinearGradient(-20, 0, 20, 0);
  deck.addColorStop(0, '#0f4049'); deck.addColorStop(0.5, '#1e7472'); deck.addColorStop(1, '#0d3844');
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(-17, -98); ctx.quadraticCurveTo(-21, 10, -8, 112);
  ctx.lineTo(8, 112); ctx.quadraticCurveTo(21, 10, 17, -98);
  ctx.closePath(); ctx.fill();
  // Formers showing through the fabric, and lacing down the spine.
  ctx.strokeStyle = 'rgba(96,74,48,0.5)'; ctx.lineWidth = 2;
  for (let y = -70; y <= 100; y += 17) {
    const w = 44 - Math.max(0, y - 10) * 0.26;
    ctx.beginPath();
    ctx.moveTo(-w, y); ctx.quadraticCurveTo(0, y + 9, w, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(240,222,180,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let y = -60; y <= 104; y += 11) {
    ctx.lineTo((y / 11 % 2 ? -6 : 6), y);
  }
  ctx.stroke();
  // Crimson cheatlines.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#a8324a'; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(side * 34, -84);
    ctx.quadraticCurveTo(side * 42, 0, side * 18, 100);
    ctx.stroke();
    ctx.strokeStyle = '#d98a26'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * 28, -84);
    ctx.quadraticCurveTo(side * 36, 0, side * 14, 100);
    ctx.stroke();
  }
  // Lantern warmth from below, moonlight from above.
  const warm = ctx.createRadialGradient(0, 66, 0, 0, 66, 130);
  warm.addColorStop(0, 'rgba(255,180,95,0.42)'); warm.addColorStop(1, 'rgba(255,180,95,0)');
  ctx.fillStyle = warm; ctx.fillRect(-50, -110, 100, 240);
  ctx.restore();
  body(); ctx.strokeStyle = 'rgba(40,28,20,0.9)'; ctx.lineWidth = 2.4; ctx.stroke();

  // Mail sacks and a spare oil can lashed to the flanks.
  for (const side of [-1, 1]) {
    const x = side * 52, y = 26;
    const sg = ctx.createRadialGradient(x - 6, y - 12, 3, x, y, 34);
    sg.addColorStop(0, '#a98a5e'); sg.addColorStop(1, '#66502f');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 30);
    ctx.quadraticCurveTo(x - 26, y - 8, x - 20, y + 24);
    ctx.quadraticCurveTo(x, y + 38, x + 20, y + 24);
    ctx.quadraticCurveTo(x + 26, y - 8, x + 8, y - 30);
    ctx.quadraticCurveTo(x, y - 38, x - 8, y - 30);
    ctx.fill();
    ctx.strokeStyle = 'rgba(50,38,18,0.85)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = '#3f2f16'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 10, y - 27); ctx.lineTo(x + 10, y - 27); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 21, y + 2); ctx.quadraticCurveTo(x, y + 10, x + 21, y + 2);
    ctx.stroke();
    // stencilled crescent on the canvas
    ctx.fillStyle = 'rgba(40,30,16,0.75)';
    ctx.beginPath(); ctx.arc(x, y + 12, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a6f45';
    ctx.beginPath(); ctx.arc(x + 3.5, y + 9, 7, 0, TAU); ctx.fill();
  }
  void run; void t;
}

function cockpit(ctx, t, plane) {
  // Windscreen catching the ring-light.
  ctx.fillStyle = 'rgba(170,225,240,0.42)';
  poly(ctx, [{ x: -19, y: -52 }, { x: -14, y: -74 }, { x: 14, y: -74 }, { x: 19, y: -52 }], 'rgba(170,225,240,0.42)');
  ctx.strokeStyle = 'rgba(220,245,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-14, -74); ctx.lineTo(14, -74); ctx.stroke();
  poly(ctx, [{ x: -12, y: -52 }, { x: -4, y: -74 }, { x: 2, y: -74 }, { x: -4, y: -52 }], 'rgba(255,255,255,0.5)');

  // Leather-rimmed cockpit, instrument glow spilling out.
  ctx.fillStyle = '#4a2f1c';
  ctx.beginPath(); ctx.ellipse(0, -30, 26, 30, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#141020';
  ctx.beginPath(); ctx.ellipse(0, -30, 21, 25, 0, 0, TAU); ctx.fill();
  glow(ctx, 0, -48, 34, 'rgba(255,190,100,0.65)');
  // The little dashboard: three lit dials, readable even from behind.
  for (const [x, y, r] of [[-11, -50, 6.5], [0, -54, 7.5], [11, -50, 6.5]]) {
    ctx.fillStyle = '#f2ddae';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = '#a8324a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(-2.4 + plane.throttle * 2.6) * r * 0.8, y + Math.sin(-2.4 + plane.throttle * 2.6) * r * 0.8);
    ctx.stroke();
  }

  // The pilot: sheepskin collar, leather helmet, goggles up, and a red
  // scarf doing most of the flying.
  const sway = Math.sin(t * 3.1) * 3 - plane.bank * 12;
  ctx.fillStyle = '#3d4a3a';   // flying coat
  ctx.beginPath(); ctx.ellipse(sway * 0.3, -14, 21, 17, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e6d2a4';   // sheepskin collar
  ctx.beginPath(); ctx.ellipse(sway * 0.3, -24, 17, 10, 0, 0, TAU); ctx.fill();
  for (let k = 0; k < 9; k++) {
    ctx.beginPath();
    ctx.arc(sway * 0.3 + (k - 4) * 4, -24 + Math.abs(k - 4) * 1.4, 4.4, 0, TAU);
    ctx.fill();
  }
  const hx = sway * 0.55, hy = -36;
  const hg = ctx.createRadialGradient(hx - 5, hy - 7, 2, hx, hy, 17);
  hg.addColorStop(0, '#9a6a3e'); hg.addColorStop(0.6, '#6e4725'); hg.addColorStop(1, '#472c14');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(hx, hy, 14.5, 0, TAU); ctx.fill();
  // Helmet seams, ear flaps, goggle strap.
  ctx.strokeStyle = 'rgba(40,24,10,0.8)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(hx, hy - 14.5); ctx.quadraticCurveTo(hx + 3, hy, hx, hy + 14); ctx.stroke();
  ctx.fillStyle = '#5a3a1e';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(hx + side * 13, hy + 5, 5, 9, side * 0.2, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = '#2c1c0e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(hx, hy, 14.8, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  // Goggle strap buckle at the back of the helmet, and a wisp of hair.
  ctx.fillStyle = '#c9973f';
  ctx.beginPath(); ctx.roundRect(hx - 6, hy - 15.5, 12, 7, 2.5); ctx.fill();
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath(); ctx.moveTo(hx + k * 4, hy + 12);
    ctx.quadraticCurveTo(hx + k * 6, hy + 19, hx + k * 8 + Math.sin(t * 7 + k) * 3, hy + 24);
    ctx.stroke();
  }
  // The scarf: two ribbons of crimson, alive in the slipstream.
  for (const [off, col, len] of [[0, '#c23a52', 1], [7, '#96283e', 0.78]]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    const sx = hx + 8 + off * 0.4, sy = hy + 10 + off;
    ctx.moveTo(sx, sy - 6);
    const pts = [];
    for (let i = 1; i <= 6; i++) {
      const u = i / 6;
      pts.push({
        x: sx + u * 118 * len + Math.sin(t * 6 - u * 5 + off) * 9 * u,
        y: sy + u * 58 * len + Math.sin(t * 7.3 - u * 6.5 + off) * 13 * u - plane.bank * 30 * u,
      });
    }
    pts.forEach(p => ctx.lineTo(p.x, p.y - 6 * (1 - 0.4)));
    [...pts].reverse().forEach((p, i) => ctx.lineTo(p.x, p.y + 8 - i * 0.6));
    ctx.closePath(); ctx.fill();
    // fringe
    const end = pts[5];
    ctx.strokeStyle = col; ctx.lineWidth = 2.2;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath(); ctx.moveTo(end.x, end.y + k * 3);
      ctx.lineTo(end.x + 15, end.y + k * 5 + Math.sin(t * 9 + k) * 4); ctx.stroke();
    }
  }
  ctx.fillStyle = '#c23a52';   // the knot
  ctx.beginPath(); ctx.ellipse(hx + 6, hy + 13, 10, 7, 0.4, 0, TAU); ctx.fill();
}

function tail(ctx, plane) {
  // Tailplane with elevators, teal and amber like the wings.
  for (const side of [-1, 1]) {
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(0, 84);
      ctx.quadraticCurveTo(side * 80, 78, side * 132, 84);
      ctx.quadraticCurveTo(side * 150, 88, side * 144, 102);
      ctx.quadraticCurveTo(side * 138, 118, side * 104, 120);
      ctx.quadraticCurveTo(side * 50, 124, 0, 122);
      ctx.closePath();
    };
    const g = ctx.createLinearGradient(0, 76, 0, 126);
    g.addColorStop(0, '#237878'); g.addColorStop(1, '#0f4049');
    shape(); ctx.fillStyle = g; ctx.fill();
    ctx.save(); shape(); ctx.clip();
    ctx.fillStyle = '#d98a26';
    ctx.fillRect(side > 0 ? 112 : -152, 70, 42, 62);
    ctx.fillStyle = '#a8324a';
    ctx.fillRect(side > 0 ? 102 : -112, 70, 9, 62);
    ctx.strokeStyle = 'rgba(8,30,38,0.6)'; ctx.lineWidth = 2;
    for (let x = 16; x < 140; x += 15) {
      ctx.beginPath(); ctx.moveTo(side * x, 76); ctx.lineTo(side * (x - 4), 126); ctx.stroke();
    }
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(side * 8, 104); ctx.quadraticCurveTo(side * 80, 100, side * 146, 102); ctx.stroke();
    const warm = ctx.createRadialGradient(0, 60, 0, 0, 60, 170);
    warm.addColorStop(0, 'rgba(255,186,100,0.36)'); warm.addColorStop(1, 'rgba(255,186,100,0)');
    ctx.fillStyle = warm; ctx.fillRect(-160, 66, 320, 70);
    ctx.restore();
    shape(); ctx.strokeStyle = 'rgba(6,22,30,0.9)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 84); ctx.quadraticCurveTo(side * 80, 78, side * 132, 84);
    ctx.strokeStyle = 'rgba(215,238,255,0.7)'; ctx.lineWidth = 2.6; ctx.stroke();
  }
  // Fin and rudder, seen from behind-above: a crimson sail with the
  // keeper's crescent and the registration every tower knows her by.
  const lean = clamp(plane.bank, -0.7, 0.7) * 14;
  const fin = () => {
    ctx.beginPath();
    ctx.moveTo(-4, 118);
    ctx.quadraticCurveTo(-13 + lean * 0.3, 66, -6 + lean, 30);
    ctx.quadraticCurveTo(0 + lean, 16, 9 + lean, 26);
    ctx.quadraticCurveTo(16 + lean * 0.5, 64, 10, 118);
    ctx.quadraticCurveTo(2, 126, -4, 118);
    ctx.closePath();
  };
  const fg = ctx.createLinearGradient(-14, 0, 16, 0);
  fg.addColorStop(0, '#6e1f30'); fg.addColorStop(0.45, '#c23a52'); fg.addColorStop(1, '#7e2438');
  fin(); ctx.fillStyle = fg; ctx.fill();
  ctx.save(); fin(); ctx.clip();
  ctx.fillStyle = '#f2ddae';
  ctx.fillRect(-18, 30, 40, 9);
  ctx.fillStyle = '#d98a26';
  ctx.fillRect(-18, 96, 40, 12);
  ctx.strokeStyle = 'rgba(60,12,22,0.7)'; ctx.lineWidth = 2;
  for (let y = 44; y < 118; y += 13) {
    ctx.beginPath(); ctx.moveTo(-16, y); ctx.lineTo(18, y + 4); ctx.stroke();
  }
  ctx.restore();
  fin(); ctx.strokeStyle = 'rgba(50,10,20,0.9)'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = '#f7e7c3';
  ctx.beginPath(); ctx.arc(2 + lean * 0.7, 62, 8.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b8324a';
  ctx.beginPath(); ctx.arc(6 + lean * 0.7, 58, 7.5, 0, TAU); ctx.fill();
  // Tailskid and a little white stern lamp.
  ctx.strokeStyle = '#5a3c1e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 112); ctx.lineTo(0, 138); ctx.stroke();
  glow(ctx, 0, 124, 26, 'rgba(255,246,220,0.9)', 'rgba(255,240,200,0)');
  ctx.fillStyle = '#fff8e2';
  ctx.beginPath(); ctx.arc(0, 124, 4.5, 0, TAU); ctx.fill();
}

// The lanterns she is named for: a great one slung under the fuselage,
// a pair under the lower wing, and paper globes at the struts.
function lanterns(ctx, t, run) {
  const low = run && run.fuel < 14;
  const swing = Math.sin(t * 2.3) * 5;
  // Belly lantern on its gimbal — the light that wakes the towers.
  ctx.strokeStyle = '#2c1c0e'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-14, 34); ctx.lineTo(swing, 48);
  ctx.moveTo(14, 34); ctx.lineTo(swing, 48);
  ctx.stroke();
  drawLantern(ctx, swing, 66, 23, t, low, '#ffb648');
  for (const side of [-1, 1]) {
    const x = side * 182, y = -2 + Math.sin(t * 2.8 + side * 2) * 4;
    ctx.strokeStyle = 'rgba(30,22,14,0.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x, -22); ctx.lineTo(x + swing * 0.5, y + 8); ctx.stroke();
    drawLantern(ctx, x + swing * 0.5, y + 30, 20, t + side * 2, low, '#ffc14d');
    // paper globes strung along the rear spar
    for (let k = 0; k < 4; k++) {
      const gx = side * (58 + k * 52);
      const gy = -2 - Math.abs(gx) * 0.03 + Math.sin(k / 3 * Math.PI) * 10 + Math.sin(t * 3 + k * 1.7 + side) * 2.5;
      if (Math.abs(gx) > 160) continue;
      drawGlobe(ctx, gx, gy + 14, 10.5, ['#ffb648', '#ff7a5e', '#2dd4c4', '#ffd98c'][(k + (side > 0 ? 1 : 0)) % 4], t + k);
    }
  }
}

function drawLantern(ctx, x, y, r, t, low, hue) {
  const flick = (low ? 0.55 + Math.sin(t * 15) * 0.25 : 0.92 + Math.sin(t * 8.5 + x) * 0.08);
  glow(ctx, x, y, r * 4.4 * flick, 'rgba(255,190,95,0.85)');
  // Brass cage: cap, ribs, base ring, tassel.
  ctx.fillStyle = '#3a2a12';
  poly(ctx, [{ x: x - r * 0.55, y: y - r * 0.92 }, { x, y: y - r * 1.3 }, { x: x + r * 0.55, y: y - r * 0.92 }], '#3a2a12');
  const g = ctx.createRadialGradient(x, y + r * 0.1, 0, x, y, r * 1.05);
  g.addColorStop(0, '#fffbe8'); g.addColorStop(0.38, '#ffe09a');
  g.addColorStop(0.78, hue); g.addColorStop(1, '#c95f16');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0, 0, TAU); ctx.fill();
  // The flame herself.
  ctx.fillStyle = '#fffdf2';
  ctx.beginPath();
  ctx.ellipse(x + Math.sin(t * 11 + x) * 2, y + r * 0.12, r * 0.20 * flick, r * 0.44 * flick, Math.sin(t * 7) * 0.12, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58,42,18,0.95)'; ctx.lineWidth = Math.max(1.6, r * 0.09);
  for (const k of [-1, -0.55, 0, 0.55, 1]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(k) * r * 0.82 + 0.6, r, 0, k < 0 ? Math.PI / 2 : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : Math.PI / 2);
    ctx.stroke();
  }
  for (const u of [-0.62, 0, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(x, y + u * r, r * 0.82 * Math.sqrt(1 - u * u) + 2, r * 0.13, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2a12';
  ctx.beginPath(); ctx.ellipse(x, y + r * 1.02, r * 0.5, r * 0.16, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#c23a52'; ctx.lineWidth = 2.6;
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 1.1);
    ctx.quadraticCurveTo(x + k * 3, y + r * 1.42, x + k * 5 + Math.sin(t * 6 + k) * 3, y + r * 1.72);
    ctx.stroke();
  }
}

function drawGlobe(ctx, x, y, r, col, t) {
  glow(ctx, x, y, r * 3.4, 'rgba(255,196,110,0.55)');
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#fff6da'); g.addColorStop(0.55, col); g.addColorStop(1, 'rgba(120,60,30,0.9)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.9, r, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(90,55,25,0.55)'; ctx.lineWidth = 1.2;
  for (const u of [-0.55, 0, 0.55]) {
    ctx.beginPath(); ctx.ellipse(x, y + u * r, r * 0.9 * Math.sqrt(1 - u * u), r * 0.16, 0, 0, TAU); ctx.stroke();
  }
  void t;
}

function navLights(ctx, t) {
  const blink = 0.6 + 0.4 * Math.sin(t * 4.4);
  for (const [x, col, glowCol] of [[-298, '#ff5a4e', 'rgba(255,80,65,0.9)'], [298, '#5ef0a0', 'rgba(80,240,160,0.9)']]) {
    glow(ctx, x, -140, 44 * blink + 12, glowCol, 'rgba(0,0,0,0)');
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, -140, 6.5, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(x - 2, -142, 2.4, 0, TAU); ctx.fill();
  }
}
