// Historique YouTube Music : importé une fois dans ListenBrainz depuis Google Takeout, il ne grandit plus.
export const YTM_CLIENT = "YouTube Music (Google Takeout)";

// Écoutes ListenBrainz → [[début, artiste, titre]] YouTube Music seulement, de la plus ancienne à la plus récente.
export function ytmFromListens(listens) {
  return listens
    .filter((l) => l.client === YTM_CLIENT)
    .sort((a, b) => a.listenedAt - b.listenedAt)
    .map((l) => [l.listenedAt, l.artist, l.title]);
}
