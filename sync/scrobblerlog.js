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

// Lecture d'un fichier .log (champs entre guillemets, "" pour un guillemet) → écoutes { artist, album, title, listenedAt }.
export function fromScrobblerLog(text) {
  const out = [];
  for (const line of text.split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const fields = [];
    let cur = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') quoted = false;
        else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === "\t") {
        fields.push(cur);
        cur = "";
      } else cur += ch;
    }
    fields.push(cur);
    out.push({ artist: fields[0], album: fields[1], title: fields[2], listenedAt: Number(fields[6]) });
  }
  return out;
}
