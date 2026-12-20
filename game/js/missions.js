// missions.js — the three sorties the lantern keeper can fly tonight.
// Pure data: the flight model and the objectives read these, nothing here
// knows about canvas.

export const MISSIONS = [
  {
    id: 'beacons',
    name: 'RELIGHT THE BEACONS',
    sub: 'The keeper\u2019s round',
    brief: ['Three canyon beacons have gone dark.', 'Thread the amber rings for lamp-oil,', 'wake every tower, then land on the', 'lit strip at Serpent\u2019s Tail.'],
    goal: '3 towers + land',
    fuel: 100, time: 86, hull: 100, ringsNeeded: 0, beaconsNeeded: 3,
    wind: 0.25, scoreMul: 1, accent: '#ffb648',
  },
  {
    id: 'slalom',
    name: 'RING SLALOM',
    sub: 'The festival dare',
    brief: ['The river towns have hung twelve', 'festival rings through the narrows.', 'Chain them without a miss and the', 'combo will make you rich.'],
    goal: '10 rings chained',
    fuel: 88, time: 80, hull: 100, ringsNeeded: 10, beaconsNeeded: 0,
    wind: 0.45, scoreMul: 1.5, accent: '#2dd4c4',
  },
  {
    id: 'dawn',
    name: 'DAWN DEADLINE',
    sub: 'Home before the sun',
    brief: ['First light is coming up the canyon', 'and the mail must be down before it.', 'Full throttle, thin fuel, no dawdling', 'at the towers.'],
    goal: '3 towers, beat dawn',
    fuel: 76, time: 64, hull: 85, ringsNeeded: 0, beaconsNeeded: 3,
    wind: 0.7, scoreMul: 2, accent: '#ff7a2f',
  },
];

export const missionById = id => MISSIONS.find(m => m.id === id) ?? MISSIONS[0];

// Three stars, judged the way a keeper would: work done, plane intact,
// oil left in the tank.
export function starRating(state) {
  if (!state.won) return 0;
  let stars = 1;
  if (state.hull >= 62) stars++;
  if (state.fuel >= 22 && state.ringsHit >= 6) stars++;
  return stars;
}
