// canyon-world.js — the Serpent Canyon itself: one winding centreline,
// and everything hung along it (rings, beacon towers, the landing strip).
// Distances are in "canyon metres"; the camera turns them into pixels.

export const COURSE = {
  length: 14200,     // mouth of the canyon to the far end of the strip
  loopBack: 11800,   // overshoot the strip and the canyon bends you round
  halfWidth: 478,    // river centre to the foot of either wall
  wallTop: 580,      // nominal rim height before the jagged peaks
  runwayZ: 12950,    // threshold of the lit strip at Serpent's Tail
  runwayEnd: 13950,
};

// The centreline. Two slow sines: a long serpent bend plus a shorter
// wriggle, so no two straights ever feel the same.
export const centerAt = z => 240 * Math.sin(z / 1300) + 80 * Math.sin(z / 520);

// Heading of the canyon here, in degrees — what the compass tape reads
// when you are flying straight down the middle.
export function canyonHeading(z) {
  const slope = (centerAt(z + 60) - centerAt(z - 60)) / 120;
  return (38 + Math.atan(slope) * 180 / Math.PI + 360) % 360;
}

// How tight the canyon is at z: the Narrows pinch in around z 6200 and
// again before the strip, which is where careless pilots lose paint.
export function halfWidthAt(z) {
  const pinch = (c, w, d) => d * Math.exp(-((z - c) ** 2) / (2 * w * w));
  return COURSE.halfWidth - pinch(6200, 700, 110) - pinch(10200, 550, 84) + pinch(13450, 500, 130);
}

// The river does not sit politely in the middle; it braids from wall to wall.
export const riverAt = z => 105 * Math.sin(z / 640 + 1.7) + 40 * Math.sin(z / 231);

// Festival rings: hand-placed so the line through them asks for real
// flying — high, low, tucked against a wall, never two the same.
const RING_LINE = [
  [950, 0, 300], [1700, -150, 360], [2450, 170, 250], [3100, -60, 410],
  [3650, 25, 335], [4450, -190, 280], [5200, 140, 430], [5950, 0, 300],
  [6700, -130, 240], [7450, 180, 390], [8200, -40, 320], [8950, 150, 260],
  [9700, -170, 420], [10450, 60, 290], [11200, -90, 370], [11950, 120, 270],
  [12280, 0, 240],
];

// The three beacon towers, each on a ledge with a keeper's hut.
const TOWERS = [
  { z: 4250, x: 428, base: 105, name: 'MOTH TOWER' },
  { z: 8000, x: -432, base: 130, name: 'HERON TOWER' },
  { z: 12720, x: -418, base: 80, name: 'TAIL TOWER' },
];

export function buildCourse() {
  return {
    rings: RING_LINE.map(([z, x, y], i) => ({ z, x, y, r: 198, id: i, taken: false, missed: false })),
    beacons: TOWERS.map((t, i) => ({ ...t, id: i, lit: false, flame: 0 })),
  };
}

export const nextObjective = (course, z) => {
  const ahead = [
    ...course.beacons.filter(b => !b.lit).map(b => ({ kind: 'beacon', z: b.z, x: b.x, y: b.base + 240, label: b.name })),
    { kind: 'runway', z: COURSE.runwayZ, x: 0, y: 60, label: 'LIT STRIP' },
  ].filter(o => o.z > z - 100).sort((a, b) => a.z - b.z);
  return ahead[0] ?? null;
};
