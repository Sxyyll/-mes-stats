// @vitest-environment node
import { buildDataset } from "./dataset.js";

const cutoff = Date.parse("2026-12-02T22:00:00.000Z") / 1000;
const iso = (s) => new Date(s * 1000).toISOString();
const catalog = {
  albums: new Map([[7, { name: "Girls", image: "g.jpg", artists: [{ id: 1, name: "aespa" }] }]]),
  artists: new Map([
    [1, { name: "aespa", image: "aespa.jpg", genres: ["k-pop"] }],
    [2, { name: "nævis", image: "", genres: [] }],
  ]),
};
// Débuts : 1000 s et 4000 s avant la coupure.
const streams = [
  { id: "late", importId: -2, endTime: iso(cutoff + 60), playedMs: 60000, trackId: 50, trackName: "Late", albumId: 7, artistIds: [1] },
  { id: "s2", importId: -1, endTime: iso(cutoff - 1000 + 120), playedMs: 120000, trackId: 11, trackName: "Girls", albumId: 7, artistIds: [1, 2] },
  { id: "s1", importId: -1, endTime: iso(cutoff - 4000 + 200), playedMs: 200000, trackId: 10, trackName: "Drama", albumId: 7, artistIds: [1] },
  { id: "noartist", importId: -2, endTime: iso(cutoff - 500), playedMs: 1000, trackId: 12, trackName: "X", albumId: 7, artistIds: [99] },
];
const ytm = [
  [cutoff - 4000 + 180, "AESPA", "drama"], // même écoute que s1, 3 min plus tard : doublon
  [cutoff - 9000, "Aespa", "Savage"], // nouvelle, artiste connu sous une autre casse
];

test("buildDataset merges stats.fm and YouTube Music listens into compact tables", () => {
  const { data, report } = buildDataset({ streams, catalog, ytm, cutoff });
  expect(report).toEqual({ listens: 3, ytmDuplicates: 1, dropped: 1, platforms: { s: 2, a: 0, y: 1 } });
  expect(data.v).toBe(2);
  expect(data.cutoff).toBe(cutoff);
  const a = (name) => data.artists.findIndex((x) => x[0] === name);
  expect(data.artists[a("aespa")]).toEqual(["aespa", "aespa.jpg", ["k-pop"], 1]);
  expect(data.artists).toHaveLength(2);
  expect(data.albums).toEqual([["Girls", "g.jpg", a("aespa"), 7]]);
  const tr = (title) => data.tracks.findIndex((x) => x[0] === title);
  expect(data.tracks[tr("Girls")]).toEqual(["Girls", [a("aespa"), a("nævis")], 0, 11]);
  expect(data.tracks[tr("Savage")]).toEqual(["Savage", [a("aespa")], -1, 0]);
  // Écoutes triées par début : Savage (−9000), Drama (−4000), Girls (−1000), en écarts.
  expect(data.t).toEqual([cutoff - 9000, 5000, 3000]);
  expect(data.k).toEqual([tr("Savage"), tr("Drama"), tr("Girls")]);
  // Plateforme de chaque écoute, dans le même ordre : YouTube Music, Spotify, Spotify.
  expect(data.p).toBe("yss");
});

test("a YouTube Music listen joins the stats.fm track with the same title and first artist", () => {
  const { data } = buildDataset({ streams, catalog, ytm: [[cutoff - 20000, "aespa", "Girls"]], cutoff });
  expect(data.tracks.filter((x) => x[0] === "Girls")).toHaveLength(1);
  expect(data.k).toHaveLength(3);
});

test("each listen keeps its platform after sorting", () => {
  const apple = { id: "old", importId: -2, endTime: iso(cutoff - 20000 + 60), playedMs: 60000, trackId: 10, trackName: "Drama", albumId: 7, artistIds: [1] };
  const { data } = buildDataset({ streams: [...streams, apple], catalog, ytm: [], cutoff });
  // Débuts : Apple (−20000), Drama (−4000), Girls (−1000).
  expect(data.p).toBe("ass");
  expect(data.p).toHaveLength(data.k.length);
});
