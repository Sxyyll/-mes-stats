import { normalize, search, detail } from "./search.js";
import { platformView } from "./dataset.js";

const sec = (...args) => new Date(...args).getTime() / 1000; // heure locale

// Jeu de données : at et track sont triés par début d'écoute.
function make({ artists, albums = [], tracks, listens }) {
  const sorted = [...listens].sort((a, b) => a[0] - b[0]);
  return { cutoff: 0, artists, albums, tracks, at: sorted.map(([at]) => at), track: sorted.map(([, t]) => t) };
}
const A = (name, image = "", genres = []) => ({ name, image, genres });
const times = (n, t, start = 1700000000) => Array.from({ length: n }, (_, i) => [start + i * 600, t]);

const ds = make({
  artists: [A("aespa", "aespa.jpg"), A("Beyoncé"), A("nævis"), A("(G)I-DLE"), A("에스파"), A("엑소")],
  albums: [{ name: "Armageddon", image: "arm.jpg", artist: 0 }, { name: "Renaissance", image: "ren.jpg", artist: 1 }],
  tracks: [
    { title: "Supernova", artists: [0], album: 0 }, // 0
    { title: "Drama", artists: [0], album: -1 }, // 1
    { title: "Melodrama", artists: [1], album: 1 }, // 2
    { title: "Unknown track name", artists: [0], album: 0 }, // 3
    { title: "Collab", artists: [0, 2], album: 0 }, // 4
    { title: "Queencard", artists: [3], album: -1 }, // 5
    { title: "Next Level", artists: [4], album: -1 }, // 6
    { title: "Growl", artists: [5], album: -1 }, // 7
  ],
  listens: [...times(3, 0), ...times(1, 1, 1710000000), ...times(5, 2, 1720000000), ...times(2, 3, 1730000000), [1740000000, 4], [1740000600, 5], [1740001200, 6], [1740001800, 7]],
});
const names = (hits) => hits.map((h) => h.name);

test("normalize lowercases, drops accents and extra spaces", () => {
  expect(normalize("  Beyoncé   KNOWLES ")).toBe("beyonce knowles");
});

test("search ignores case and accents and matches part of a name", () => {
  expect(search(ds, "BEYONCE").artists[0].name).toBe("Beyoncé");
  expect(search(ds, "nova").tracks[0]).toEqual({ kind: "track", id: 0, name: "Supernova", artist: "aespa", count: 3, cover: "arm.jpg" });
  expect(search(ds, "arma").albums[0]).toEqual({ kind: "album", id: 0, name: "Armageddon", artist: "aespa", count: 6, cover: "arm.jpg" });
  expect(search(ds, "aesp").artists[0]).toEqual({ kind: "artist", id: 0, name: "aespa", artist: null, count: 7, cover: "aespa.jpg" });
});

test("names starting with the text come first, then the most listened", () => {
  expect(names(search(ds, "drama").tracks)).toEqual(["Drama", "Melodrama"]);
});

test("at most 5 results per group", () => {
  const many = make({ artists: [A("x")], tracks: Array.from({ length: 7 }, (_, i) => ({ title: `Song ${i + 1}`, artists: [0], album: -1 })), listens: Array.from({ length: 7 }, (_, i) => [1700000000 + i, i]) });
  expect(search(many, "song").tracks).toHaveLength(5);
});

test("a blank query finds nothing", () => {
  expect(search(ds, "  ")).toEqual({ tracks: [], artists: [], albums: [] });
});

test("unknown titles are never found", () => {
  expect(search(ds, "unknown").tracks).toEqual([]);
});

test("symbols are matched literally", () => {
  expect(search(ds, "(g)i-dle").artists[0].name).toBe("(G)I-DLE");
  expect(() => search(ds, "+")).not.toThrow();
  expect(search(ds, "+").tracks).toEqual([]);
});

test("korean syllables stay whole", () => {
  expect(names(search(ds, "에").artists)).toEqual(["에스파"]);
});

// Fiches : écoutes datées en heure locale.
const may10 = sec(2024, 4, 10, 20);
const may20 = sec(2024, 4, 20, 9);
const jun5 = sec(2024, 5, 5, 12);
const jul3 = sec(2024, 6, 3, 18);
const aug15 = new Date(2024, 7, 15, 12);
const dd = make({
  artists: [A("aespa", "aespa.jpg"), A("nævis")],
  albums: [{ name: "Armageddon", image: "arm.jpg", artist: 0 }],
  tracks: [
    { title: "Supernova", artists: [0], album: 0 }, // 0
    { title: "Collab", artists: [0, 1], album: 0 }, // 1
    { title: "Drama", artists: [0], album: -1 }, // 2
  ],
  listens: [[may10, 0], [may20, 0], [jul3, 0], [jun5, 1], ...Array.from({ length: 11 }, (_, i) => [sec(2024, 5, 1, 8 + i), 2])],
});

test("detail of a track gives counts, first and last listen, months and latest listens", () => {
  expect(detail(dd, "track", 0, sec(2024, 6, 1), aug15)).toEqual({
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

test("a filtered search lists only what was played on that platform", () => {
  // Drama est la seule écoute Apple Music.
  const apple = platformView({ ...ds, platform: ds.track.map((t) => (t === 1 ? "a" : "s")) }, "a");
  expect(search(apple, "drama").tracks.map((h) => [h.name, h.count])).toEqual([["Drama", 1]]);
  expect(search(apple, "aespa").artists.map((h) => [h.name, h.count])).toEqual([["aespa", 1]]);
  expect(search(apple, "renais").albums).toEqual([]);
  expect(search(apple, "beyonce").artists).toEqual([]);
});

test("a track seen only on YouTube is not found among all platforms", () => {
  // Next Level n'a été vu que sur YouTube.
  const withYoutube = { ...ds, platform: ds.track.map((t) => (t === 6 ? "v" : "s")) };
  expect(search(platformView(withYoutube, "all"), "next level").tracks).toEqual([]);
  expect(search(platformView(withYoutube, "v"), "next level").tracks.map((h) => [h.name, h.count])).toEqual([["Next Level", 1]]);
});

test("detail counts only the listens before the end of a chosen period", () => {
  // Supernova : 10 et 20 mai, 3 juillet 2024 ; période du 1er mai au 31 mai.
  expect(detail(dd, "track", 0, sec(2024, 4, 1), aug15, sec(2024, 5, 1)).inPeriod).toBe(2);
  expect(detail(dd, "track", 0, sec(2024, 4, 1), aug15, sec(2024, 5, 1)).total).toBe(3);
});
