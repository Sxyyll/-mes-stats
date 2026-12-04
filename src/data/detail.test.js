import { detail } from "./detail.js";
import { top } from "./stats.js";

const sec = (...args) => new Date(...args).getTime() / 1000; // heure locale

// Jeu de données : at et track sont triés par début d'écoute.
function make({ artists, albums = [], tracks, listens }) {
  const sorted = [...listens].sort((a, b) => a[0] - b[0]);
  return { cutoff: 0, artists, albums, tracks, at: sorted.map(([at]) => at), track: sorted.map(([, t]) => t) };
}
const A = (name, image = "", genres = []) => ({ name, image, genres });
const times = (n, t, start = 1700000000) => Array.from({ length: n }, (_, i) => [start + i * 600, t]);

// Avec un titre « Unknown track name » (3).
const ds = make({
  artists: [A("aespa", "aespa.jpg"), A("Beyoncé")],
  albums: [{ name: "Armageddon", image: "arm.jpg", artist: 0 }],
  tracks: [
    { title: "Supernova", artists: [0], album: 0 }, // 0
    { title: "Drama", artists: [0], album: -1 }, // 1
    { title: "Melodrama", artists: [1], album: -1 }, // 2
    { title: "Unknown track name", artists: [0], album: 0 }, // 3
    { title: "Collab", artists: [0, 1], album: 0 }, // 4
  ],
  listens: [...times(3, 0), ...times(1, 1, 1710000000), ...times(5, 2, 1720000000), ...times(2, 3, 1730000000), [1740000000, 4]],
});

const may10 = sec(2024, 4, 10, 20);
const may20 = sec(2024, 4, 20, 9);
const jun5 = sec(2024, 5, 5, 12);
const jul3 = sec(2024, 6, 3, 18);
const aug15 = new Date(2024, 7, 15, 12);
const ddParts = {
  artists: [A("aespa", "aespa.jpg"), A("nævis")],
  albums: [{ name: "Armageddon", image: "arm.jpg", artist: 0, year: 2024 }],
  tracks: [
    { title: "Supernova", artists: [0], album: 0 }, // 0
    { title: "Collab", artists: [0, 1], album: 0 }, // 1
    { title: "Drama", artists: [0], album: -1 }, // 2
  ],
};
const dd = make({
  ...ddParts,
  listens: [[may10, 0], [may20, 0], [jul3, 0], [jun5, 1], ...Array.from({ length: 11 }, (_, i) => [sec(2024, 5, 1, 8 + i), 2])],
});

test("detail of a track gives counts, first and last listen, months and latest listens", () => {
  expect(detail(dd, "track", 0, sec(2024, 6, 1), aug15)).toMatchObject({
    kind: "track",
    id: 0,
    name: "Supernova",
    artist: "aespa",
    cover: "arm.jpg",
    total: 3,
    inPeriod: 1,
    first: may10,
    last: jul3,
    months: [
      { year: 2024, month: 4, count: 2 },
      { year: 2024, month: 5, count: 0 },
      { year: 2024, month: 6, count: 1 },
      { year: 2024, month: 7, count: 0 },
    ],
    recent: [{ at: jul3, track: "Supernova" }, { at: may20, track: "Supernova" }, { at: may10, track: "Supernova" }],
  });
});

test("detail of an artist counts listens of every track they are on, 10 latest at most", () => {
  const d = detail(dd, "artist", 0, null, aug15);
  expect(d.total).toBe(15);
  expect(d.inPeriod).toBe(15);
  expect(d.recent).toHaveLength(10);
  expect(d.recent[0]).toEqual({ at: jul3, track: "Supernova" });
  expect(d.recent[1]).toEqual({ at: jun5, track: "Collab" });
  expect(d.recent[2].track).toBe("Drama");
  expect(detail(dd, "artist", 1, null, aug15)).toMatchObject({ name: "nævis", artist: null, total: 1, cover: "arm.jpg" });
});

test("detail of an album", () => {
  expect(detail(dd, "album", 0, null, aug15)).toMatchObject({ name: "Armageddon", artist: "aespa", cover: "arm.jpg", total: 4, first: may10, last: jul3 });
});

test("a track without album shows its artist photo", () => {
  expect(detail(dd, "track", 2, null, aug15).cover).toBe("aespa.jpg");
});

test("inPeriod is 0 when nothing was listened in the period", () => {
  expect(detail(dd, "track", 0, sec(2024, 7, 1), aug15).inPeriod).toBe(0);
});


test("detail counts only the listens before the end of a chosen period", () => {
  // Supernova : 10 et 20 mai, 3 juillet 2024 ; période du 1er mai au 31 mai.
  expect(detail(dd, "track", 0, sec(2024, 4, 1), aug15, sec(2024, 5, 1)).inPeriod).toBe(2);
  expect(detail(dd, "track", 0, sec(2024, 4, 1), aug15, sec(2024, 5, 1)).total).toBe(3);
});

test("an artist's fiche ranks its tracks and albums, with its place and years", () => {
  const d = detail(dd, "artist", 0, null, aug15);
  expect(d.topTracks.map((t) => [t.name, t.count, t.rank])).toEqual([["Drama", 11, 1], ["Supernova", 3, 2], ["Collab", 1, 3]]);
  expect(d.topAlbums).toEqual([expect.objectContaining({ kind: "album", id: 0, name: "Armageddon", year: 2024, count: 4, rank: 1 })]);
  expect(d).toMatchObject({ rank: 1, distinct: 3, years: [{ year: 2024, count: 15 }], year: null, album: null });
  expect(detail(dd, "artist", 1, null, aug15).rank).toBe(top(dd, "artists", null, null, Infinity).items.find((it) => it.id === 1).rank);
});

test("a track gives its album, release year and place among its artist's tracks", () => {
  expect(detail(dd, "track", 0, null, aug15)).toMatchObject({
    album: { id: 0, name: "Armageddon" },
    year: 2024,
    rank: 2,
    distinct: null,
    artistRank: { id: 0, name: "aespa", rank: 2 },
    topTracks: [],
    topAlbums: [],
  });
});

test("an album lists every track heard on it", () => {
  const d = detail(dd, "album", 0, null, aug15);
  expect(d.topTracks.map((t) => [t.name, t.count])).toEqual([["Supernova", 3], ["Collab", 1]]);
  expect(d).toMatchObject({ year: 2024, distinct: 2, topAlbums: [] });
});

test("days, record day and the longest streak (the latest one on a tie)", () => {
  // Supernova les 10, 11, 12 mai puis 20, 21, 22 mai (deux fois le 21).
  const s = make({ ...ddParts, listens: [10, 11, 12, 20, 21, 21, 22].map((day, i) => [sec(2024, 4, day, 8 + i), 0]) });
  expect(detail(s, "track", 0, null, aug15)).toMatchObject({
    days: 6,
    record: { at: sec(2024, 4, 21), count: 2 },
    streak: { days: 3, from: sec(2024, 4, 20), to: sec(2024, 4, 22) },
  });
});

test("the period limits counts, lists and latest listens, not the months", () => {
  const june = detail(dd, "artist", 0, sec(2024, 5, 1), aug15, sec(2024, 6, 1));
  expect(june).toMatchObject({ inPeriod: 12, from: sec(2024, 5, 1), to: sec(2024, 6, 1) });
  expect(june.topTracks.map((t) => t.name)).toEqual(["Drama", "Collab"]);
  expect(june.recent[0]).toEqual({ at: jun5, track: "Collab" });
  expect(june.months).toHaveLength(4);
});

test("hours and platforms of the period", () => {
  const d = detail({ ...dd, platform: dd.track.map((t) => (t === 2 ? "a" : "s")) }, "artist", 0, null, aug15);
  expect(d.platforms).toEqual([{ id: "s", count: 4 }, { id: "a", count: 11 }]);
  expect(d.hours).toHaveLength(24);
  expect(d.hours.reduce((a, b) => a + b)).toBe(15);
  expect(d.hours[18]).toBe(2);
  expect(detail(dd, "artist", 0, null, aug15).platforms).toEqual([]); // fichier sans lettres
});

test("nothing in the period: no place, no record", () => {
  expect(detail(dd, "track", 0, sec(2024, 7, 1), aug15)).toMatchObject({ inPeriod: 0, rank: null, days: 0, record: null, streak: null, topTracks: [] });
});

test("an unknown title has no place and is left out of the lists", () => {
  expect(detail(ds, "track", 3, null)).toMatchObject({ rank: null, artistRank: null });
  const a = detail(ds, "artist", 0, null);
  expect(a.topTracks.some((t) => t.name === "Unknown track name")).toBe(false);
  expect(a.distinct).toBe(3); // Supernova, Drama, Collab
});
