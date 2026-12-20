// camera.js — the chase camera that rides behind the lantern-plane and
// flattens the canyon onto the canvas. One honest pinhole projection:
// everything in the world goes through project(), so rings, towers and
// walls can never disagree about where they are.

import { centerAt } from './canyon-world.js';
import { W, clamp } from './painter.js';

const FOCAL = 470;   // longer lens, grander canyon

export function makeCamera(plane, shake = 0, t = 0) {
  const horizon = 284 - (plane.alt - 285) * 0.10 + plane.pitch * 26;
  const camH = plane.alt + 205;
  const camX = plane.x * 0.56;                 // the camera lags your turns
  const base = centerAt(plane.z);
  const jx = shake ? Math.sin(t * 71) * shake * 9 : 0;
  const jy = shake ? Math.cos(t * 83) * shake * 7 : 0;

  return {
    horizon, z: plane.z,
    // d: metres ahead · lateral: metres from the centreline · height: metres up
    project(d, lateral, height) {
      const s = FOCAL / (Math.max(d, -FOCAL + 60) + FOCAL);
      const bend = centerAt(plane.z + d) - base;
      return {
        x: W / 2 + (lateral + bend - camX) * s + jx,
        y: horizon + (camH - height) * s + jy,
        s,
      };
    },
    // Where the plane herself sits on screen — she is the one thing the
    // camera is bolted to, so she only drifts with the lag.
    planeScreen() {
      return {
        x: W / 2 + plane.x * 0.44 + jx * 0.4,
        y: 534 - plane.pitch * 34 + clamp((285 - plane.alt) * 0.05, -16, 16) + jy * 0.4,
      };
    },
  };
}
