// Conversion d'une écoute stats.fm en écoute ListenBrainz, et retrait des doublons.

// Une écoute stats.fm → { listenedAt (début, secondes UTC), artists, artist, title, album, durationMs, streamId }.
// null si aucun nom d'artiste n'est connu ou s'il n'y a pas de titre (ListenBrainz refuserait l'envoi).
export function toListen(stream, names) {
  const artists = (stream.artistIds || []).map((id) => names.artists.get(id)).filter(Boolean);
  if (!artists.length || !String(stream.trackName ?? "").trim()) return null;
  return {
    listenedAt: Math.round((Date.parse(stream.endTime) - stream.playedMs) / 1000),
    artists,
    artist: artists.join(", "),
    title: stream.trackName,
    album: names.albums.get(stream.albumId) || "",
    durationMs: stream.playedMs,
    streamId: stream.id,
  };
}

const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();

// Écarte les écoutes déjà présentes dans ListenBrainz : même titre, artiste qui commence par le
// premier artiste, début à windowSec près. Un pour un : chaque écoute existante n'en annule qu'une.
export function dedupe(candidates, existing, windowSec = 600) {
  const pool = existing.map((e) => ({ at: e.listenedAt, artist: norm(e.artist), title: norm(e.title), used: false }));
  const byTitle = new Map();
  for (const e of pool) {
    if (!byTitle.has(e.title)) byTitle.set(e.title, []);
    byTitle.get(e.title).push(e);
  }
  const kept = [];
  const duplicates = [];
  for (const c of [...candidates].sort((a, b) => a.listenedAt - b.listenedAt)) {
    const first = norm(c.artists[0]);
    let best = null;
    for (const e of byTitle.get(norm(c.title)) || []) {
      const gap = Math.abs(e.at - c.listenedAt);
      if (e.used || gap > windowSec || !e.artist.startsWith(first)) continue;
      if (!best || gap < Math.abs(best.at - c.listenedAt)) best = e;
    }
    if (best) {
      best.used = true;
      duplicates.push(c);
    } else {
      kept.push(c);
    }
  }
  return { kept, duplicates };
}
