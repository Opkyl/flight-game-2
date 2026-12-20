[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Opkyl/flight-game-2/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Opkyl/flight-game-2/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

# Canyon Lantern Run

Three beacon towers have gone dark in the Serpent Canyon, and the only way
to wake them is to fly a lantern to each one. You are the keeper, your
biplane *Moth* burns lamp-oil from the same tank as her lanterns, and the
river towns have hung seventeen festival rings through the narrows for
pilots who need a splash more.

A pseudo-3D night flight in one canvas: chase camera, a winding canyon of
rust and violet strata, a braided river carrying the moon, and a brass
instrument panel you actually fly by.

## How to fly

| Input | What it does |
| --- | --- |
| `←` `↑` `↓` `→` or `WASD` | Bank to turn, pitch to climb and dive |
| `Shift` / `E` | Full throttle — fast, and thirsty |
| `Space` / `Q` | Brake for the narrows (mind the stall) |
| Drag the mouse | The plane leans toward your hand |
| `P` pause · `R` restart · `M` mute | The usual courtesies |

Thread a ring and it pays score, lamp-oil and a few seconds of night;
dead centre pays double. Chain rings without a miss and the combo climbs
to ×8 — clip a wall or miss a hoop and the chain breaks. Fly close to a
dark tower and your belly lantern wakes its keeper. When the work is
done, put her down on the oil-lamp strip at Serpent's Tail: low, centred
and gentle is a feather touchdown, and the logbook knows the difference.
Reach the strip early and the canyon hairpins you round for another pass,
while the oil lasts.

## Three sorties

- **Relight the Beacons** — the keeper's round: three towers, then land.
- **Ring Slalom** — the festival dare: ten rings, big combos, ×1.5 score.
- **Dawn Deadline** — thin fuel, canyon wind, and the sky visibly
  brightening behind you; ×2 score if you beat the sun.

Energy flying, not teleporting: throttle buys speed, climbing spends it,
banking is how you turn, a stall drops the nose, gusts shove you at the
walls in the narrows, and every wall you kiss costs hull and combo. Stars,
best scores and the night count live in `localStorage`.

## Under the fabric

- **No assets, no network, no libraries.** Every strata band, lantern,
  gauge and scarf is drawn in code; the rotary engine, canyon wind, ring
  chimes (climbing a scale with your combo), tower chords and wall thuds
  are synthesized with WebAudio.
- The canyon is cut into 90-metre slices pinned to an absolute grid and
  projected through one honest pinhole camera, so walls, rings, towers
  and the strip can never disagree about where they are. East wall in
  moonlit rust, west in blue shadow, haze by distance, parallax sky with
  the Milky Way, cloud shelves and far mesas.
- One job per file under `game/js/`: `flight-model`, `canyon-world`,
  `rings-and-beacons`, `camera`, the sky / canyon / objects / plane
  renderers, `hud-instruments`, `screens`, `particles`, `audio`,
  `input`, `save`, `missions`, `painter`, and `main` to conduct.
- Deterministic stills for screenshots: `?shot=cover|beacon|title|victory`
  stages a real moment through the same simulation and renderers.

## Running it

Serve the folder statically and open `game/index.html`, or:

```sh
python3 -m http.server 8000   # then visit /game/
node tests/flight.test.mjs    # 26 logic tests, including an autopilot sortie
MAKEFUN_OUTPUT_DIR=out node main.ts   # pack game + screenshots + dossier
```
