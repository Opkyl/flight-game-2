// main.js — the keeper's night, start to finish: title board, the flight
// itself, and the logbook page afterwards. Every other module does one
// job; this one only conducts.

import { W, H, clamp, hash } from './painter.js';
import { MISSIONS, starRating } from './missions.js';
import { buildCourse, COURSE } from './canyon-world.js';
import { createPlane, stepFlight, fuelBurn } from './flight-model.js';
import { createRun, sweepObjectives, checkEnding, reachStrip } from './rings-and-beacons.js';
import { makeCamera } from './camera.js';
import { drawSky } from './renderer-sky.js';
import { drawCanyon } from './renderer-canyon.js';
import { drawObjects } from './renderer-objects.js';
import { drawPlane } from './renderer-plane.js';
import { drawHUD } from './hud-instruments.js';
import { drawTitle, drawEnd, drawPause, drawCountdown, cardRect, endButtons, inRect } from './screens.js';
import { createParticles, stepParticles, drawParticles, emitFlight, ringShockwave, beaconFireworks, scrapeSparks, burst } from './particles.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { loadLogbook, saveLogbook, recordRun } from './save.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  mode: 'title',            // title · flying · paused · ended
  selected: 0,
  plane: createPlane(),
  course: buildCourse(),
  run: createRun(MISSIONS[0]),
  particles: createParticles(),
  logbook: loadLogbook(),
  cam: null, shake: 0, countdown: 0, record: false, hover: null,
  stallBeep: 0,
};
state.plane.z = 3150;
state.course.beacons[0].lit = true;

const audio = createAudio();
state.audio = audio;
if (state.logbook.muted) audio.toggleMute();

const say = (message, seconds = 2.4) => { state.run.message = message; state.run.messageT = seconds; };

function startMission(index) {
  state.selected = clamp(index, 0, MISSIONS.length - 1);
  state.plane = createPlane();
  state.course = buildCourse();
  state.run = createRun(MISSIONS[state.selected]);
  state.particles = createParticles();
  state.mode = 'flying';
  state.countdown = 1.7;
  state.record = false;
  state.shake = 0;
  audio.unlock();
}

function toTitle() {
  state.mode = 'title';
  state.plane = createPlane();
  state.plane.z = 3150;
  state.course = buildCourse();
  state.course.beacons[0].lit = true;
  state.run = createRun(MISSIONS[state.selected]);
  state.particles = createParticles();
}

function endNight() {
  state.mode = 'ended';
  const { run } = state;
  state.record = recordRun(state.logbook, run.mission.id, run.score, starRating(run));
  audio.fanfare(run.won);
  if (run.won) {
    const p = state.cam?.planeScreen() ?? { x: W / 2, y: 460 };
    beaconFireworks(state.particles, p.x, p.y - 180);
    beaconFireworks(state.particles, 240, 300);
    beaconFireworks(state.particles, 1040, 280);
  }
}

// --------------------------------------------------------------- controls
const input = createInput(canvas, (action, detail) => {
  if (action === 'mute') {
    state.logbook.muted = audio.toggleMute();
    saveLogbook(state.logbook);
    return;
  }
  if (state.mode === 'title') {
    if (action === 'left') state.selected = (state.selected + 2) % 3;
    if (action === 'right' || action === 'tab') state.selected = (state.selected + 1) % 3;
    if (action.startsWith('mission')) startMission(Number(action.slice(-1)));
    if (action === 'confirm' || action === 'space') startMission(state.selected);
    if (action === 'click') {
      const i = MISSIONS.findIndex((_, k) => inRect(detail, cardRect(k)));
      if (i >= 0) startMission(i); else audio.unlock();
    }
    return;
  }
  if (state.mode === 'flying' || state.mode === 'paused') {
    if (action === 'pause') state.mode = state.mode === 'paused' ? 'flying' : 'paused';
    if (action === 'back') state.mode = state.mode === 'paused' ? 'flying' : 'paused';
    if (action === 'restart') startMission(state.selected);
    if (action === 'click') audio.unlock();
    return;
  }
  if (state.mode === 'ended') {
    if (action === 'confirm' || action === 'restart' || action === 'space') startMission(state.selected);
    if (action === 'back') toTitle();
    if (action === 'click') {
      const b = endButtons().find(btn => inRect(detail, btn));
      if (b?.id === 'again') startMission(state.selected);
      if (b?.id === 'title') toTitle();
    }
  }
});

// ------------------------------------------------------------------ flight
function updateFlight(dt, t) {
  const { plane: p, run, course } = state;
  const controls = state.countdown > 0
    ? { turn: Math.sin(t * 0.8) * 0.12, climb: 0.08, boost: false, brake: false }
    : input.poll();
  if (state.countdown > 0) {
    state.countdown -= dt;
    if (state.countdown <= 0) say(run.mission.id === 'slalom' ? 'CHAIN THE FESTIVAL RINGS' : 'WAKE THE THREE TOWERS', 2.2);
  }

  const prevZ = p.z;
  const events = stepFlight(p, controls, dt, run.mission.wind, t);
  run.elapsed += dt;
  if (state.countdown <= 0) {
    run.fuel = Math.max(0, run.fuel - fuelBurn(p, dt));
    run.time -= dt;
  }
  run.messageT = Math.max(0, run.messageT - dt);
  state.shake = Math.max(0, state.shake - dt * 2.6);
  state.stallBeep -= dt;

  const screen = state.cam?.planeScreen() ?? { x: W / 2, y: 510 };
  for (const e of events) {
    if (e.type === 'damage') {
      run.hull = Math.max(0, run.hull - e.amount);
      run.combo = 1;
      state.shake = 1;
      scrapeSparks(state.particles, screen.x + Math.sign(p.x || 1) * 250, screen.y - 60, Math.sign(p.x || 1));
      audio.scrape();
      say(e.where === 'river' ? 'YOU KISSED THE RIVER' : `PAINT LEFT ON THE ${e.where.toUpperCase()}`, 1.7);
    }
    if (e.type === 'stall' && state.stallBeep <= 0) { audio.stall(); state.stallBeep = 0.42; }
  }

  for (const e of sweepObjectives(run, course, p, prevZ)) {
    if (e.type === 'ring') {
      ringShockwave(state.particles, screen.x, screen.y - 150, 120, e.verdict.centred ? '#ffd98c' : '#ffb648');
      audio.ring(run.combo - 1, e.verdict.centred);
      say(e.verdict.centred
        ? `DEAD CENTRE  +${e.points.toLocaleString('en-US')}`
        : `RING Nº ${e.ring.id + 1}  +${e.points.toLocaleString('en-US')}  ·  ×${run.combo}`, 1.8);
    }
    if (e.type === 'miss') { audio.miss(); say('THE CHAIN BREAKS', 1.4); }
    if (e.type === 'beacon') {
      const at = state.cam.project(Math.max(e.beacon.z - p.z, 40), e.beacon.x, e.beacon.base + 380);
      beaconFireworks(state.particles, clamp(at.x, 120, W - 120), clamp(at.y, 120, 460));
      audio.beacon();
      say(`${e.beacon.name} IS LIT  ·  ${run.beaconsLit} OF 3`, 2.6);
    }
    if (e.type === 'strip') {
      if (reachStrip(run, p) === 'loop') {
        // The canyon hairpins at Serpent's Tail and hands you another pass.
        p.z -= COURSE.loopBack;
        for (const r of course.rings) if (!r.taken) r.missed = false;
        say('WORK UNFINISHED — THE CANYON BENDS YOU ROUND', 2.6);
      } else { endNight(); return; }
    }
  }
  if (checkEnding(run, p)) { endNight(); return; }
  emitFlight(state.particles, p, screen, dt, t);
}

function updateTitle(dt, t) {
  const p = state.plane;
  p.z += 132 * dt;
  if (p.z > 7600) { p.z = 2900; state.course = buildCourse(); state.course.beacons[0].lit = true; }
  p.x = Math.sin(t * 0.34) * 95;
  p.alt = 288 + Math.sin(t * 0.5) * 34;
  p.bank = Math.cos(t * 0.34) * 0.30;
  p.pitch = Math.cos(t * 0.5) * 0.14;
  p.speed = 258; p.throttle = 0.68;
  const i = MISSIONS.findIndex((_, k) => inRect(input.hover, cardRect(k)));
  if (i >= 0) state.selected = i;
  if (state.cam) emitFlight(state.particles, p, state.cam.planeScreen(), dt, t);
}

// ------------------------------------------------------------------ render
function drawScene(t, { planeLift = 0 } = {}) {
  const { plane: p, run } = state;
  state.cam = makeCamera(p, state.shake, t);
  const dawn = run.mission.id === 'dawn' && state.mode !== 'title'
    ? clamp(1 - run.time / run.mission.time, 0, 1) : 0;
  drawSky(ctx, p, t, dawn);
  drawCanyon(ctx, state.cam, p, t);
  drawObjects(ctx, state.cam, state.course, p, t);
  ctx.save();
  ctx.translate(0, planeLift);
  drawPlane(ctx, state.cam, p, t, run);
  ctx.restore();
  drawParticles(ctx, state.particles);
  // Vignette: the canyon closes in at the corners of your goggles.
  const v = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.36, W / 2, H * 0.52, H * 0.98);
  v.addColorStop(0, 'rgba(4,7,18,0)');
  v.addColorStop(0.78, 'rgba(4,7,18,0.10)');
  v.addColorStop(1, 'rgba(3,5,14,0.46)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

function render(t) {
  state.hover = input.hover;
  if (state.mode === 'title') {
    drawScene(t, { planeLift: -64 });
    drawTitle(ctx, state, t);
    return;
  }
  drawScene(t);
  if (state.mode === 'ended') { drawEnd(ctx, state, t); return; }
  drawHUD(ctx, state, t);
  if (state.countdown > 0) drawCountdown(ctx, state.countdown, t);
  if (state.mode === 'paused') drawPause(ctx, state, t);
}

// ------------------------------------------------- deterministic stills
// ?shot=cover|beacon|title|victory stages a real moment of the game —
// same simulation, same renderers — so the screenshots are honest frames.
function stageShot(name) {
  const set = (plane, run, course) => {
    Object.assign(state.plane, plane);
    Object.assign(state.run, run);
    course?.(state.course);
  };
  state.plane = createPlane();
  state.course = buildCourse();
  state.run = createRun(MISSIONS[0]);
  state.particles = createParticles();

  const embers = (cx, cy, n, spread, cols) => {
    for (let i = 0; i < n; i++) {
      state.particles.list.push({
        x: cx + (hash(i * 7 + 1) - 0.5) * spread * 2,
        y: cy + (hash(i * 7 + 2) - 0.5) * spread,
        vx: (hash(i + 3) - 0.5) * 260, vy: (hash(i + 4) - 0.5) * 260,
        life: 1, age: hash(i + 5) * 0.55, r: 1.6 + hash(i + 6) * 3,
        col: cols[i % cols.length], gravity: 0, kind: 'spark',
      });
    }
  };

  if (name === 'title') {
    state.mode = 'title'; state.selected = 0;
    set({ z: 2740, x: 6, alt: 282, bank: 0.20, pitch: 0.10, speed: 272, throttle: 0.78 },
        {}, c => { c.beacons[0].lit = true; c.rings.slice(0, 3).forEach(r => r.taken = true); });
  } else if (name === 'beacon') {
    state.mode = 'flying';
    set({ z: 12260, x: -128, alt: 306, bank: -0.14, pitch: -0.06, speed: 208, throttle: 0.46, vy: -34 },
        { score: 28640, combo: 5, bestCombo: 6, ringsHit: 9, ringsMissed: 2, beaconsLit: 3,
          fuel: 36, hull: 79, time: 43, elapsed: 112, message: 'TAIL TOWER IS LIT — LAND AHEAD', messageT: 2.2 },
        c => {
          c.beacons.forEach(b => b.lit = true);
          c.rings.slice(0, 13).forEach((r, i) => { if (i % 6 === 5) r.missed = true; else r.taken = true; });
        });
    embers(400, 210, 90, 230, ['#ffd98c', '#ffb648', '#2dd4c4', '#fff3d0', '#ff7a5e']);
    embers(700, 560, 26, 190, ['#ffca66', '#ffd98c']);
  } else if (name === 'victory') {
    state.mode = 'ended'; state.record = true;
    set({ z: 12520, x: 30, alt: 226, bank: 0.08, pitch: -0.04, speed: 184, throttle: 0.34 },
        { score: 41980, combo: 6, bestCombo: 7, ringsHit: 12, ringsMissed: 2, beaconsLit: 3,
          fuel: 38, hull: 88, time: 31, elapsed: 124, won: true,
          landing: { quality: 0.86, word: 'A FEATHER TOUCHDOWN', bonus: 3440 } },
        c => { c.beacons.forEach(b => b.lit = true); c.rings.forEach(r => r.taken = true); });
    embers(180, 180, 60, 170, ['#ffd98c', '#2dd4c4', '#fff3d0']);
    embers(1100, 160, 60, 170, ['#ffb648', '#ff7a5e', '#ffd98c']);
  } else {   // cover: banking for ring Nº 5, Moth Tower burning beyond
    state.mode = 'flying';
    set({ z: 3110, x: 8, alt: 268, bank: 0.21, pitch: 0.13, speed: 292, throttle: 0.87, vy: 58 },
        { score: 12450, combo: 3, bestCombo: 3, ringsHit: 4, ringsMissed: 0, beaconsLit: 1,
          fuel: 68, hull: 92, time: 77, elapsed: 48 },
        c => { c.beacons[0].lit = true; c.rings.slice(0, 4).forEach(r => r.taken = true); });
    embers(640, 590, 34, 240, ['#ffca66', '#ffd98c', '#ff9a3d']);
    for (let i = 0; i < 15; i++) {
      const edge = i % 2 ? 1 : -1;
      state.particles.streaks.push({
        x: W / 2 + edge * (260 + hash(i * 3) * 340), y: 90 + hash(i * 3 + 1) * 430,
        len: 34 + hash(i) * 46, age: 0.05, life: 0.34, vx: edge * 230, vy: 315,
      });
    }
  }
}

// -------------------------------------------------------------------- loop
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot);
  render(7.3);
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = now => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    const t = now / 1000;
    if (state.mode === 'flying') updateFlight(dt, t);
    else if (state.mode === 'title') updateTitle(dt, t);
    else if (state.mode === 'ended') {
      state.plane.z += 40 * dt;
      if (Math.random() < dt * 1.4 && state.run.won) {
        burst(state.particles, 160 + Math.random() * 960, 120 + Math.random() * 180, 34,
          ['#ffd98c', '#2dd4c4', '#ffb648', '#fff3d0'], 260, 1.3, 190);
      }
    }
    if (state.mode !== 'paused') stepParticles(state.particles, dt);
    render(t);
    audio.flight(state.plane, state.mode === 'flying');
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// A small handle for automated checks: never used by the game itself.
window.__canyonLantern = { state, startMission, stageShot, render };
