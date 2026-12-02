// Fichier Audioscrobbler (.scrobbler.log) importable par ListenBrainz → « Audioscrobbler/Rockbox ».
// Même format que tools/ytm_to_scrobblerlog.py (champs entre guillemets, séparés par des tabulations).

const field = (v) => `"${String(v ?? "").replace(/[\t\r\n]+/g, " ").trim().replace(/"/g, '""')}"`;

export function toScrobblerLog(listens) {
  const lines = [...listens]
    .sort((a, b) => a.listenedAt - b.listenedAt)
    .map((l) =>
      [l.artist, l.album, l.title, "", Math.round(l.durationMs / 1000), "L", l.listenedAt, ""].map(field).join("\t"),
    );
  return ["#AUDIOSCROBBLER/1.1", "#TZ/UTC", "#CLIENT/stats.fm", ...lines].join("\n") + "\n";
}
