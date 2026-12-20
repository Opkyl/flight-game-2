// save.js — the keeper's logbook, kept in localStorage: best score and
// stars for every sortie, and whether the engine is allowed to make noise.

const KEY = 'canyon-lantern-run/v1';

export function loadLogbook() {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : {};
    return { best: data.best ?? {}, stars: data.stars ?? {}, nights: data.nights ?? 0, muted: !!data.muted };
  } catch {
    return { best: {}, stars: {}, nights: 0, muted: false };
  }
}

export function saveLogbook(book) {
  try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { /* a private window keeps no log */ }
}

// Returns true when tonight beat the logbook.
export function recordRun(book, missionId, score, stars) {
  const record = score > (book.best[missionId] ?? 0);
  if (record) book.best[missionId] = score;
  book.stars[missionId] = Math.max(book.stars[missionId] ?? 0, stars);
  book.nights++;
  saveLogbook(book);
  return record;
}
