// rings-and-beacons.js — the work of the night: what counts as threading
// a ring, waking a tower, landing well, and when the sortie is over.

import { COURSE } from './canyon-world.js';
import { clamp } from './flight-model.js';

export function createRun(mission) {
  return {
    mission, score: 0, combo: 1, bestCombo: 1, ringsHit: 0, ringsMissed: 0,
    beaconsLit: 0, fuel: mission.fuel, hull: mission.hull, time: mission.time,
    won: false, lost: null, landing: null, message: '', messageT: 0, elapsed: 0,
  };
}

// A ring is threaded when you cross its plane inside the hoop; dead
// centre pays a keeper's bonus and a splash of lamp-oil.
export function judgeRing(ring, p) {
  const d = Math.hypot(p.x - ring.x, p.alt - ring.y);
  if (d > ring.r) return null;
  return { centred: d < ring.r * 0.34, closeness: 1 - d / ring.r };
}

export function awardRing(run, verdict) {
  run.ringsHit++;
  const base = verdict.centred ? 900 : 550;
  const points = Math.round((base + verdict.closeness * 250) * run.combo * run.mission.scoreMul);
  run.score += points;
  run.fuel = clamp(run.fuel + (verdict.centred ? 3.6 : 2.2), 0, 100);
  run.time += verdict.centred ? 2.4 : 1.4;
  run.combo = clamp(run.combo + 1, 1, 8);
  run.bestCombo = Math.max(run.bestCombo, run.combo);
  return points;
}

export function missRing(run) {
  run.ringsMissed++;
  run.combo = 1;                       // the chain is only as good as its last link
}

// Fly close enough to a dark tower and your lantern wakes its keeper.
export const wakesBeacon = (b, p) =>
  Math.hypot(p.x - b.x * 0.62, p.alt - (b.base + 235)) < 330;

export function awardBeacon(run, b) {
  b.lit = true;
  run.beaconsLit++;
  const points = Math.round(2500 * run.mission.scoreMul);
  run.score += points;
  run.fuel = clamp(run.fuel + 6, 0, 100);   // the keeper throws you a can of oil
  run.time += 5;
  return points;
}

// Crossing the strip: low, centred and gentle is a landing to brag about.
export function judgeLanding(p) {
  const centre = 1 - clamp(Math.abs(p.x) / 300, 0, 1);
  const height = 1 - clamp((p.alt - 60) / 380, 0, 1);
  const gentle = 1 - clamp((p.speed - 145) / 230, 0, 1);
  const quality = centre * 0.42 + height * 0.38 + gentle * 0.2;
  return {
    quality,
    word: quality > 0.8 ? 'A FEATHER TOUCHDOWN' : quality > 0.58 ? 'A TIDY LANDING'
        : quality > 0.36 ? 'A BOUNCY ARRIVAL' : 'MORE ARRIVAL THAN LANDING',
    bonus: Math.round(quality * 4000),
  };
}

// Sweep everything the plane crossed between prevZ and now.
export function sweepObjectives(run, course, p, prevZ) {
  const events = [];
  for (const ring of course.rings) {
    if (ring.taken || ring.missed || ring.z <= prevZ || ring.z > p.z) continue;
    const verdict = judgeRing(ring, p);
    if (verdict) { ring.taken = true; events.push({ type: 'ring', ring, verdict, points: awardRing(run, verdict) }); }
    else { ring.missed = true; missRing(run); events.push({ type: 'miss', ring }); }
  }
  for (const b of course.beacons) {
    if (b.lit || b.z <= prevZ - 60 || b.z > p.z + 60) continue;
    if (wakesBeacon(b, p)) events.push({ type: 'beacon', beacon: b, points: awardBeacon(run, b) });
  }
  if (prevZ < COURSE.runwayZ + 420 && p.z >= COURSE.runwayZ + 420) {
    events.push({ type: 'strip' });
  }
  return events;
}

export function checkEnding(run, p) {
  if (run.won || run.lost) return null;
  if (run.hull <= 0) { run.lost = 'The little plane came apart against the canyon wall.'; return 'lost'; }
  if (run.fuel <= 0) { run.lost = 'The lantern guttered, sighed, and went out over the river.'; return 'lost'; }
  if (run.time <= 0) {
    run.lost = run.mission.id === 'dawn'
      ? 'Dawn poured over the rim and found you still flying.'
      : 'The night ran out before the work was done.';
    return 'lost';
  }
  const m = run.mission;
  if (m.ringsNeeded && run.ringsHit >= m.ringsNeeded) { finish(run, p); return 'won'; }
  return null;
}

// Reaching the strip with the work done ends the sortie; without it, the
// canyon bends you round for another pass while the oil lasts.
export function reachStrip(run, p) {
  const m = run.mission;
  const done = run.beaconsLit >= m.beaconsNeeded && run.ringsHit >= m.ringsNeeded;
  if (!done) return 'loop';
  finish(run, p);
  return 'won';
}

function finish(run, p) {
  run.landing = judgeLanding(p);
  run.score += run.landing.bonus + Math.round(run.fuel * 28) + Math.round(run.hull * 18);
  run.won = true;
}
