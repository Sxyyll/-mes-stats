// Historique YouTube Music : importé dans ListenBrainz depuis Google Takeout, figé dans data/youtube-music.json ;
// un nouvel export Google Takeout ne fait qu'ajouter ce qui suit la dernière écoute (sync/add-ytm.js).
export const YTM_CLIENT = "YouTube Music (Google Takeout)";

// Écoutes ListenBrainz → [[début, artiste, titre]] YouTube Music seulement, de la plus ancienne à la plus récente.
export function ytmFromListens(listens) {
  return listens
    .filter((l) => l.client === YTM_CLIENT)
    .sort((a, b) => a.listenedAt - b.listenedAt)
    .map((l) => [l.listenedAt, l.artist, l.title]);
}

// Ajoute à l'historique figé [[début, artiste, titre]] les écoutes d'un nouvel export plus récentes que sa dernière.
// Les écoutes déjà couvertes ne sont pas reprises : l'historique figé ne change pas.
export function appendNewer(frozen, listens) {
  const last = frozen.length ? frozen[frozen.length - 1][0] : -Infinity;
  const fresh = listens
    .filter((l) => l.listenedAt > last)
    .sort((a, b) => a.listenedAt - b.listenedAt)
    .map((l) => [l.listenedAt, l.artist, l.title]);
  return { listens: [...frozen, ...fresh], added: fresh.length };
}

// Contenu de data/youtube-music.json : une écoute par ligne, pour des différences lisibles dans git.
export function ytmFileText(listens) {
  return `{"listens":[\n${listens.map((l) => JSON.stringify(l)).join(",\n")}\n]}\n`;
}
