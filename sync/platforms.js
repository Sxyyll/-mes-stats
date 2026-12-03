// Plateforme d'une écoute stats.fm : « s » Spotify ou « a » Apple Music.
//
// stats.fm ne la donne pas, mais chaque écoute porte un importId : son fichier d'import,
// ou la synchro automatique (-1 = Spotify, heures au millième de seconde ; -2 = Apple Music).
// Dans un fichier d'import, Apple Music range souvent plusieurs titres à la même minute,
// Spotify presque jamais (constaté le 2026-12-03 : 77 % des écoutes de l'import Apple
// partagent leur heure de fin avec une autre, 0 à 6 % pour les imports Spotify).
const SYNCS = new Map([
  [-1, "s"],
  [-2, "a"],
]);
const SHARED_MINUTE = 0.3;

export function importPlatforms(streams) {
  const times = new Map(); // importId → (endTime → nombre d'écoutes)
  for (const s of streams) {
    if (!times.has(s.importId)) times.set(s.importId, new Map());
    const m = times.get(s.importId);
    m.set(s.endTime, (m.get(s.endTime) || 0) + 1);
  }
  const out = new Map();
  for (const [id, m] of times) {
    if (SYNCS.has(id)) {
      out.set(id, SYNCS.get(id));
      continue;
    }
    let total = 0;
    let shared = 0;
    for (const n of m.values()) {
      total += n;
      if (n > 1) shared += n;
    }
    out.set(id, shared / total > SHARED_MINUTE ? "a" : "s");
  }
  return out;
}

// Écoute d'un import inconnu (ajoutée en direct par le site) : des secondes → Spotify.
export function platformOf(stream, imports = new Map()) {
  if (imports.has(stream.importId)) return imports.get(stream.importId);
  if (SYNCS.has(stream.importId)) return SYNCS.get(stream.importId);
  return Date.parse(stream.endTime) % 60000 ? "s" : "a";
}
