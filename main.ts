// Canyon Lantern Run — entry packager.
//
// Hands the scorer exactly three things: the playable game, the four
// screenshots, and a dossier describing both. Everything is copied fresh
// from this repository each run, so what is judged is what is committed.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repo = dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps this bounty is scored under. Passing all of them means a local
// run refuses in exactly the places the scorer would.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function pack(): void {
  mkdirSync(destination, { recursive: true });
  for (const part of ['game', 'screenshots']) {
    // Clear last run's copy first: a deleted source file should not
    // linger in the entry like a lantern nobody remembered to trim.
    rmSync(join(destination, part), { recursive: true, force: true });
    cpSync(join(repo, part), join(destination, part), { recursive: true });
  }
  writeFileSync(join(destination, 'dossier.json'), buildDossier(destination, CAPS));
  console.log(`Canyon Lantern Run packed into ${destination} — game, screenshots, dossier.json`);
}

try {
  pack();
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`The dossier was refused${error.limit ? ` (${error.limit})` : ''}: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
