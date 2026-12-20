// flight-model.js — how the little lantern-plane actually flies.
// Energy, not arcade teleporting: throttle buys speed, climbing spends
// it, banking is how you turn, and the walls always win an argument.

import { halfWidthAt, canyonHeading, COURSE } from './canyon-world.js';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const PLANE = {
  cruise: 232,        // canyon metres a second at a comfortable throttle
  boost: 362, brake: 132,
  stall: 108,         // below this the nose drops whether you like it or not
  minAlt: 55, maxAlt: 560,
};

export function createPlane() {
  return {
    z: 0, x: 0, alt: 285,
    vx: 0, vy: 0, speed: PLANE.cruise,
    bank: 0, pitch: 0, throttle: 0.62,
    scrape: 0,          // seconds of wall contact left to show sparks for
  };
}

// controls: { turn:-1..1, climb:-1..1, boost, brake }
// Returns the events the step produced (damage, stall…) for sound & sparks.
export function stepFlight(p, controls, dt, wind = 0, t = 0) {
  const events = [];

  // --- throttle & energy -------------------------------------------------
  const target = controls.boost ? PLANE.boost : controls.brake ? PLANE.brake : PLANE.cruise;
  p.throttle += ((controls.boost ? 1 : controls.brake ? 0.22 : 0.62) - p.throttle) * Math.min(1, dt * 3.2);
  p.speed += (target - p.speed) * Math.min(1, dt * (controls.brake ? 1.5 : 0.85));
  p.speed -= p.vy * 0.16 * dt * 10;            // climbing is paid for in speed
  p.speed = clamp(p.speed, 78, 390);

  // --- bank to turn, pitch to climb --------------------------------------
  const wantBank = controls.turn * 0.72;
  p.bank += (wantBank - p.bank) * Math.min(1, dt * 5.2);
  const wantPitch = controls.climb * 0.5;
  p.pitch += (wantPitch - p.pitch) * Math.min(1, dt * 4.4);

  const authority = clamp(p.speed / PLANE.cruise, 0.55, 1.35);
  p.vx += (Math.sin(p.bank) * 460 * authority - p.vx) * Math.min(1, dt * 2.6);
  p.vy += (p.pitch * 340 * authority - p.vy) * Math.min(1, dt * 2.8);

  // Canyon wind: slow gusts that shove you toward one wall, then relent.
  if (wind) p.vx += Math.sin(t * 0.45 + p.z / 900) * 46 * wind * dt * 4;

  // --- stall --------------------------------------------------------------
  if (p.speed < PLANE.stall) { p.vy -= 260 * dt; events.push({ type: 'stall' }); }

  p.x += p.vx * dt;
  p.alt += p.vy * dt;
  p.z += p.speed * dt;

  // --- the ground and the rim --------------------------------------------
  if (p.alt < PLANE.minAlt) {
    p.alt = PLANE.minAlt;
    if (p.vy < -70) events.push({ type: 'damage', amount: Math.min(16, -p.vy * 0.07), where: 'river' });
    p.vy = Math.max(p.vy, 26);
  }
  if (p.alt > PLANE.maxAlt) { p.alt = PLANE.maxAlt; p.vy = Math.min(p.vy, 0); }

  // --- walls ---------------------------------------------------------------
  const limit = halfWidthAt(p.z) - 38;
  if (Math.abs(p.x) > limit && p.alt < COURSE.wallTop - 60) {
    const side = Math.sign(p.x);
    const bite = clamp(Math.abs(p.vx) * 0.045 + p.speed * 0.012, 3, 18);
    if (p.scrape <= 0) events.push({ type: 'damage', amount: bite, where: side < 0 ? 'west wall' : 'east wall' });
    p.scrape = 0.55;
    p.x = side * limit;
    p.vx = -side * Math.max(70, Math.abs(p.vx) * 0.45);   // bounced back into the canyon
    p.speed *= 0.93;
    p.bank = -side * 0.35;
  }
  p.scrape = Math.max(0, p.scrape - dt);
  return events;
}

// Lamp-oil: the lantern and the engine drink from the same tank, and
// full throttle drinks three times as fast as a gentle cruise.
export const fuelBurn = (p, dt) => (0.70 + p.throttle * p.throttle * 2.25) * dt;

export const headingOf = p => (canyonHeading(p.z) + p.bank * 26 + 360) % 360;
export const knotsOf = p => Math.round(p.speed * 0.50);          // for the airspeed dial
export const feetOf = p => Math.round(1850 + p.alt * 4.6);       // canyon floor is high country
