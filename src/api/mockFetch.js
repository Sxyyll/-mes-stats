import fx from "./fixtures.js";

// Données d'exemple pour tester l'affichage sans internet (npm run dev:mock).
const GENRES = ["k-pop", "pop", "j-pop", "dance-pop", "k-ballad", "r&b", "alternative", "electropop", "soundtrack", "indie pop", "art pop", "j-rock"];
// Part de chaque heure dans une journée d'écoute.
const SHAPE = [3, 1, 0, 0, 0, 0, 1, 4, 9, 6, 5, 7, 11, 8, 6, 9, 14, 18, 22, 25, 28, 31, 26, 12];

// Petit fichier d'écoutes au même format que public/data/listens.json, fabriqué depuis fixtures.js.
export function mockDataset(now = Math.floor(Date.now() / 1000)) {
  let seed = 42;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const hourOf = (r) => {
    let left = r * SHAPE.reduce((a, b) => a + b);
    return SHAPE.findIndex((n) => (left -= n) < 0);
  };

  const artists = [];
  const artistIdx = new Map();
  const artist = (name) => {
    if (!artistIdx.has(name)) {
      const g = artists.length % GENRES.length;
      artistIdx.set(name, artists.push([name, "", GENRES.slice(g, g + 2), 0]) - 1);
    }
    return artistIdx.get(name);
  };
  // Années de sortie d'exemple, de 2015 à l'année en cours.
  const thisYear = new Date(now * 1000).getFullYear();
  const albums = fx.release_groups.map((r, i) => [r.release_group_name, "", artist(r.artist_name), 0, thisYear - (i % (thisYear - 2014))]);
  const albumOf = (name, a) => albums.findIndex(([n, , ai]) => n === name && ai === a);

  const tracks = [];
  const counts = [];
  for (const r of fx.recordings) {
    const a = artist(r.artist_name);
    tracks.push([r.track_name, [a], albumOf(r.track_name, a), 0]);
    counts.push(r.listen_count);
  }
  for (const r of fx.artists) {
    if (artistIdx.has(r.artist_name)) continue;
    tracks.push([`Titre de ${r.artist_name}`, [artist(r.artist_name)], -1, 0]);
    counts.push(Math.ceil(r.listen_count / 20));
  }

  // Écoutes réparties sur ~2 ans et demi, plus nombreuses récemment, surtout le soir.
  const listens = [];
  const today = now - (now % 86400);
  counts.forEach((n, ti) => {
    for (let i = 0; i < n; i++) {
      const at = today - Math.floor(rand() ** 2 * 900) * 86400 + hourOf(rand()) * 3600 + Math.floor(rand() * 3600);
      listens.push([Math.min(at, now - 3600), ti]);
    }
  });
  fx.listens.forEach((l, i) => {
    const m = l.track_metadata;
    const ti = tracks.push([m.track_name, [artist(m.artist_name)], -1, 0]) - 1;
    listens.push([now - 200 - i * 210, ti]);
  });
  listens.sort((a, b) => a[0] - b[0]);
  // Plateformes : Spotify 60 %, Apple Music 25 %, YouTube Music 10 %, YouTube 5 %.
  const p = listens.map(() => {
    const r = rand();
    return r < 0.6 ? "s" : r < 0.85 ? "a" : r < 0.95 ? "y" : "v";
  });

  return {
    v: 2,
    cutoff: now,
    artists,
    albums,
    tracks,
    t: listens.map(([at], i) => (i ? at - listens[i - 1][0] : at)),
    k: listens.map(([, ti]) => ti),
    p: p.join(""),
  };
}

export function installMockFetch() {
  const data = mockDataset();
  window.fetch = async (url) => {
    // Le fichier des écoutes, puis stats.fm qui n'a rien de plus.
    const body = String(url).endsWith("data/listens.json") ? data : { items: [] };
    return { status: 200, ok: true, json: async () => body };
  };
}
