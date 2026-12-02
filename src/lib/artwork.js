export function initials(name) {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return words.slice(0, 2).map((w) => Array.from(w)[0].toUpperCase()).join("");
}

// Pour chaque artiste, la pochette de son album le mieux classé (ListenBrainz n'a pas de photo d'artiste).
export function artistCoverMap(albums) {
  const map = new Map();
  for (const a of albums || []) {
    if (!a.cover || !a.artist) continue;
    const key = a.artist.toLowerCase();
    if (!map.has(key)) map.set(key, a.cover);
  }
  return map;
}
