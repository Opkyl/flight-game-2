// Logic tests for Canyon Lantern Run — run with: node tests/flight.test.mjs
import assert from 'node:assert/strict';
import { MISSIONS, starRating } from '../game/js/missions.js';
import { buildCourse, centerAt, halfWidthAt, canyonHeading, COURSE } from '../game/js/canyon-world.js';
import { createPlane, stepFlight, fuelBurn, headingOf, knotsOf, feetOf, PLANE } from '../game/js/flight-model.js';
import { createRun, judgeRing, awardRing, missRing, wakesBeacon, awardBeacon, judgeLanding, sweepObjectives, checkEnding, reachStrip } from '../game/js/rings-and-beacons.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log(`ok ${n} - ${name}`); };
const fly = (p, controls, seconds, wind = 0) => {
  const events = [];
  for (let t = 0; t < seconds; t += 1 / 60) events.push(...stepFlight(p, controls, 1 / 60, wind, t));
  return events;
};
const level = { turn: 0, climb: 0, boost: false, brake: false };

test('the canyon bends but never teleports', () => {
  for (let z = 0; z < COURSE.length; z += 50) assert.ok(Math.abs(centerAt(z + 50) - centerAt(z)) < 40);
});
test('the narrows really are narrower', () => assert.ok(halfWidthAt(6200) < halfWidthAt(2000) - 60));
test('the strip sits in a wide basin', () => assert.ok(halfWidthAt(13450) > halfWidthAt(6200)));
test('headings stay on the compass', () => {
  for (let z = 0; z < COURSE.length; z += 300) {
    const h = canyonHeading(z); assert.ok(h >= 0 && h < 360);
  }
});
test('course has 17 rings and 3 dark towers', () => {
  const c = buildCourse();
  assert.equal(c.rings.length, 17);
  assert.equal(c.beacons.length, 3);
  assert.ok(c.beacons.every(b => !b.lit));
  assert.ok(c.rings.every((r, i) => i === 0 || r.z > c.rings[i - 1].z));
});
test('cruise flight covers ground at a sane speed', () => {
  const p = createPlane(); fly(p, level, 5);
  assert.ok(p.z > 900 && p.z < 1400, p.z);
  assert.ok(Math.abs(p.speed - PLANE.cruise) < 25);
});
test('boost is faster and thirstier than cruise', () => {
  const a = createPlane(), b = createPlane();
  fly(a, level, 4); fly(b, { ...level, boost: true }, 4);
  assert.ok(b.z > a.z + 150);
  assert.ok(fuelBurn(b, 1) > fuelBurn(a, 1) * 1.5);
});
test('the brake hauls her back', () => {
  const p = createPlane(); fly(p, { ...level, brake: true }, 4);
  assert.ok(p.speed < PLANE.cruise - 60);
});
test('banking right moves you right and swings the compass', () => {
  const p = createPlane(); const h0 = headingOf(p);
  fly(p, { ...level, turn: 1 }, 1.2);
  assert.ok(p.x > 60 && p.bank > 0.3);
  assert.notEqual(Math.round(headingOf(p)), Math.round(h0));
});
test('climbing gains altitude and costs speed', () => {
  const p = createPlane(); fly(p, { ...level, climb: 1 }, 2);
  assert.ok(p.alt > 340);
});
test('altitude is fenced between river and rim', () => {
  const p = createPlane(); fly(p, { ...level, climb: 1 }, 12);
  assert.ok(p.alt <= PLANE.maxAlt);
  const q = createPlane(); fly(q, { ...level, climb: -1 }, 12);
  assert.ok(q.alt >= PLANE.minAlt);
});
test('walls damage and bounce you back into the canyon', () => {
  const p = createPlane(); p.x = 430; p.vx = 300;
  const events = fly(p, { ...level, turn: 1 }, 0.6);
  assert.ok(events.some(e => e.type === 'damage'));
  assert.ok(Math.abs(p.x) <= halfWidthAt(p.z));
});
test('a stalled plane sinks', () => {
  const p = createPlane(); p.speed = 85;
  const events = stepFlight(p, { ...level, brake: true }, 1 / 60);
  assert.ok(events.some(e => e.type === 'stall'));
});
test('instruments read plausible numbers', () => {
  const p = createPlane();
  assert.ok(knotsOf(p) > 90 && knotsOf(p) < 150);
  assert.ok(feetOf(p) > 2500 && feetOf(p) < 4500);
});
test('dead centre beats clipping the hoop', () => {
  const ring = buildCourse().rings[4];
  const centre = judgeRing(ring, { x: ring.x, alt: ring.y });
  const edge = judgeRing(ring, { x: ring.x + ring.r * 0.9, alt: ring.y });
  assert.ok(centre.centred && !edge.centred && centre.closeness > edge.closeness);
  assert.equal(judgeRing(ring, { x: ring.x + ring.r + 5, alt: ring.y }), null);
});
test('rings pay score, oil, time and combo', () => {
  const run = createRun(MISSIONS[0]); run.fuel = 50;
  const pts = awardRing(run, { centred: true, closeness: 1 });
  assert.ok(pts > 900 && run.fuel > 50 && run.combo === 2 && run.time > MISSIONS[0].time);
});
test('combo multiplies and a miss breaks the chain', () => {
  const run = createRun(MISSIONS[0]);
  const first = awardRing(run, { centred: false, closeness: 0.5 });
  const second = awardRing(run, { centred: false, closeness: 0.5 });
  assert.ok(second > first);
  missRing(run); assert.equal(run.combo, 1);
});
test('flying near a tower wakes it; far away does not', () => {
  const b = buildCourse().beacons[0];
  assert.ok(wakesBeacon(b, { x: b.x * 0.62, alt: b.base + 235 }));
  assert.ok(!wakesBeacon(b, { x: -420, alt: 70 }));
});
test('a lit tower pays well and refuels', () => {
  const run = createRun(MISSIONS[0]); run.fuel = 40;
  const b = buildCourse().beacons[0];
  assert.ok(awardBeacon(run, b) >= 2500 && b.lit && run.fuel > 40 && run.beaconsLit === 1);
});
test('sweeping catches exactly what you crossed', () => {
  const course = buildCourse(), run = createRun(MISSIONS[0]);
  const ring = course.rings[0];
  const p = { z: ring.z + 10, x: ring.x, alt: ring.y, speed: 230 };
  const events = sweepObjectives(run, course, p, ring.z - 10);
  assert.equal(events.filter(e => e.type === 'ring').length, 1);
  assert.equal(sweepObjectives(run, course, p, ring.z - 10).length, 0);
});
test('a feather landing outscores a fast, high, crooked one', () => {
  const good = judgeLanding({ x: 0, alt: 70, speed: 150 });
  const bad = judgeLanding({ x: 280, alt: 430, speed: 350 });
  assert.ok(good.bonus > bad.bonus + 2000 && /FEATHER/.test(good.word));
});
test('the strip loops you round until the work is done', () => {
  const run = createRun(MISSIONS[0]);
  assert.equal(reachStrip(run, { x: 0, alt: 100, speed: 180 }), 'loop');
  run.beaconsLit = 3;
  assert.equal(reachStrip(run, { x: 0, alt: 100, speed: 180 }), 'won');
  assert.ok(run.won && run.landing.bonus > 0);
});
test('slalom is won on rings alone', () => {
  const run = createRun(MISSIONS[1]); run.ringsHit = 10;
  assert.equal(checkEnding(run, { x: 0, alt: 200, speed: 220 }), 'won');
});
test('empty tank, broken hull and dawn all end the night', () => {
  for (const spoil of [r => r.fuel = 0, r => r.hull = 0, r => r.time = 0]) {
    const run = createRun(MISSIONS[2]); spoil(run);
    assert.equal(checkEnding(run, { x: 0, alt: 200, speed: 220 }), 'lost');
    assert.ok(run.lost.length > 10);
  }
});
test('stars reward a clean, frugal night', () => {
  assert.equal(starRating({ won: true, hull: 90, fuel: 40, ringsHit: 11 }), 3);
  assert.equal(starRating({ won: true, hull: 30, fuel: 4, ringsHit: 3 }), 1);
  assert.equal(starRating({ won: false, hull: 90, fuel: 40, ringsHit: 11 }), 0);
});
test('a whole sortie is flyable end to end', () => {
  // Autopilot: steer for the next ring or tower, like a careful keeper.
  const course = buildCourse(), run = createRun(MISSIONS[0]), p = createPlane();
  for (let t = 0; t < 240 && !run.won && !run.lost; t += 1 / 30) {
    const targets = [
      ...course.rings.filter(r => !r.taken && !r.missed && r.z > p.z).map(r => ({ z: r.z, x: r.x, y: r.y })),
      ...course.beacons.filter(b => !b.lit && b.z > p.z).map(b => ({ z: b.z, x: b.x * 0.62, y: b.base + 235 })),
      { z: COURSE.runwayZ + 420, x: 0, y: 110 },
    ].sort((a, b) => a.z - b.z);
    const goal = targets[0];
    const prevZ = p.z;
    stepFlight(p, {
      turn: Math.max(-1, Math.min(1, (goal.x - p.x) / 130)),
      climb: Math.max(-1, Math.min(1, (goal.y - p.alt) / 110)),
      boost: false, brake: false,
    }, 1 / 30, 0, t);
    run.fuel -= fuelBurn(p, 1 / 30); run.time -= 1 / 30; run.elapsed += 1 / 30;
    for (const e of sweepObjectives(run, course, p, prevZ)) {
      if (e.type === 'strip' && reachStrip(run, p) === 'loop') {
        p.z -= COURSE.loopBack;
        course.rings.forEach(r => { if (!r.taken) r.missed = false; });
      }
    }
    checkEnding(run, p);
  }
  assert.ok(run.beaconsLit >= 2, `beacons ${run.beaconsLit}`);
  assert.ok(run.ringsHit >= 6, `rings ${run.ringsHit}`);
  console.log(`   autopilot: won=${run.won} score=${run.score} rings=${run.ringsHit} beacons=${run.beaconsLit} fuel=${run.fuel.toFixed(0)} t=${run.elapsed.toFixed(0)}s`);
});

console.log(`\n${n} tests passed`);
