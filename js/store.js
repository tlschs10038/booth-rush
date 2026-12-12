/* Booth Rush — local leaderboard.
   Stored in localStorage so the booth keeps working with no Wi-Fi, and broadcast to
   a second monitor through the storage event (same origin, another tab/window). */

const KEY = "boothrush.scores.v2";
const MAX = 20;

export function loadScores() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter(valid).sort(byScore).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function valid(s) {
  return s && typeof s.score === "number" && typeof s.name === "string";
}
function byScore(a, b) {
  return b.score - a.score || (a.at || 0) - (b.at || 0);
}

export function saveScore({ name, score, combo, perfects }) {
  const entry = {
    name: (name || "YOU").toUpperCase().slice(0, 3).padEnd(3, " ").trim() || "YOU",
    score: Math.round(score),
    combo: combo || 0,
    perfects: perfects || 0,
    at: Date.now(),
  };
  const list = loadScores();
  list.push(entry);
  const trimmed = list.sort(byScore).slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(trimmed));
  return { entry, rank: trimmed.findIndex((s) => s.at === entry.at) + 1, list: trimmed };
}

export function clearScores() {
  localStorage.removeItem(KEY);
}

export function isHighScore(score) {
  const list = loadScores();
  return list.length < MAX || score > (list[list.length - 1]?.score ?? 0);
}

export function rankOf(score) {
  const list = loadScores();
  return list.filter((s) => s.score > score).length + 1;
}

export function onScoresChanged(fn) {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) fn(loadScores());
  });
  // same-tab updates
  window.addEventListener("boothrush:scores", () => fn(loadScores()));
}

export function notify() {
  window.dispatchEvent(new Event("boothrush:scores"));
}
