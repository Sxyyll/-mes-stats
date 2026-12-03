import { rangeStart, rangeBounds, top, clock, genres, recent } from "./stats.js";
import { platformView } from "./dataset.js";

const sec = (...args) => new Date(...args).getTime() / 1000; // heure locale
// Mercredi 2 décembre 2026, 15 h (heure locale).
const now = new Date(2026, 11, 2, 15, 0, 0);

test("rangeStart follows the period labels, in local time", () => {
  expect(rangeStart("this_week", now)).toBe(sec(2026, 10, 30)); // lundi 30 novembre 0 h
  expect(rangeStart("four_weeks", now)).toBe(sec(2026, 10, 4, 15)); // 28 jours avant, comme stats.fm
  expect(rangeStart("this_month", now)).toBe(sec(2026, 11, 1));
  expect(rangeStart("quarter", now)).toBe(sec(2026, 8, 2, 15));
  expect(rangeStart("half_yearly", now)).toBe(sec(2026, 5, 2, 15));
  expect(rangeStart("this_year", now)).toBe(sec(2026, 0, 1));
  expect(rangeStart("all_time", now)).toBeNull();
});

test("on a Sunday the week still starts on the previous Monday", () => {
  expect(rangeStart("this_week", new Date(2026, 11, 6, 23))).toBe(sec(2026, 10, 30));
});

// Petit jeu de données : 2 artistes, 1 album, 3 titres (dont un à 2 artistes, un sans album).
function ds(listens) {
  return {
    cutoff: 0,
    artists: [
      { name: "aespa", image: "aespa.jpg", genres: ["k-pop", "pop"] },
      { name: "nævis", image: "", genres: ["k-pop"] },
    ],
    albums: [{ name: "Girls", image: "girls.jpg", artist: 0 }],
    tracks: [
      { title: "Girls", artists: [0], album: 0 },
      { title: "Supernova", artists: [0, 1], album: 0 },
      { title: "Drama", artists: [0], album: -1 },
    ],
    at: listens.map(([at]) => at),
    track: listens.map(([, t]) => t),
  };
}
const monday = sec(2026, 10, 30);
const data = ds([
  [monday - 60, 2], // dimanche 23 h 59 : semaine précédente
  [monday, 0], // lundi 0 h 00 pile : cette semaine
  [monday + 3600, 1],
  [monday + 7200, 0],
]);

test("a listen at Monday 0:00 counts for this week, Sunday 23:59 does not", () => {
  const res = top(data, "recordings", monday);
  expect(res.items.map((i) => [i.name, i.count])).toEqual([["Girls", 2], ["Supernova", 1]]);
  expect(res.total).toBe(2);
});

test("top tracks are ranked by count then name, with artist and album cover", () => {
  const res = top(data, "recordings", null);
  expect(res).toEqual({
    status: "ok",
    lastUpdated: monday + 7200,
    firstListen: monday - 60,
    total: 3,
    items: [
      { rank: 1, kind: "track", id: 0, name: "Girls", artist: "aespa", count: 2, cover: "girls.jpg" },
      { rank: 2, kind: "track", id: 2, name: "Drama", artist: "aespa", count: 1, cover: null },
      { rank: 3, kind: "track", id: 1, name: "Supernova", artist: "aespa, nævis", count: 1, cover: "girls.jpg" },
    ],
  });
});

test("a listen with two artists counts once for each artist, once in the total", () => {
  const artists = top(data, "artists", null);
  expect(artists.items).toEqual([
    { rank: 1, kind: "artist", id: 0, name: "aespa", artist: null, count: 4, cover: "aespa.jpg" },
    { rank: 2, kind: "artist", id: 1, name: "nævis", artist: null, count: 1, cover: null },
  ]);
  expect(artists.total).toBe(2);
  expect(clock(data, null).total).toBe(4);
});

test("top albums ignore listens without an album", () => {
  const albums = top(data, "release-groups", null);
  expect(albums.items).toEqual([{ rank: 1, kind: "album", id: 0, name: "Girls", artist: "aespa", count: 3, cover: "girls.jpg" }]);
  expect(albums.total).toBe(1);
});

test("an empty period gives empty lists and zero totals", () => {
  expect(top(data, "recordings", monday + 99999)).toEqual({ status: "ok", lastUpdated: monday + 7200, firstListen: monday - 60, total: 0, items: [] });
  expect(clock(data, monday + 99999)).toEqual({ status: "ok", hours: Array(24).fill(0), total: 0 });
});

test("genres count each listen once per genre of its artists", () => {
  expect(genres(data, null)).toEqual({ status: "ok", genres: [{ name: "k-pop", count: 4 }, { name: "pop", count: 4 }] });
});

test("the clock uses the local hour of each listen", () => {
  const hours = clock(data, null).hours;
  expect(hours[23]).toBe(1);
  expect(hours[0]).toBe(1);
  expect(hours[1]).toBe(1);
  expect(hours[2]).toBe(1);
});

test("recent lists the latest listens first", () => {
  expect(recent(data, 2)).toEqual([
    { at: monday + 7200, track: "Girls", artist: "aespa", cover: "girls.jpg" },
    { at: monday + 3600, track: "Supernova", artist: "aespa, nævis", cover: "girls.jpg" },
  ]);
});

test("listens stats.fm could not name stay out of top tracks but count for artists and albums", () => {
  const d = ds([[monday, 0], [monday + 60, 0]]);
  d.tracks[0] = { title: "Unknown track name", artists: [0], album: 0 };
  expect(top(d, "recordings", null)).toMatchObject({ total: 0, items: [] });
  expect(top(d, "artists", null).items[0]).toMatchObject({ name: "aespa", count: 2 });
  expect(top(d, "release-groups", null).items[0]).toMatchObject({ name: "Girls", count: 2 });
});

test("the last listen date ignores the platform filter", () => {
  // La dernière écoute (lundi 2 h) est sur Spotify ; la vue YouTube Music garde cette date en bas de page.
  const all = { ...data, platform: ["y", "y", "y", "s"] };
  const view = platformView(all, "y");
  expect(view.at).toHaveLength(3);
  expect(top(view, "recordings", null).lastUpdated).toBe(monday + 7200);
});

test("rangeBounds gives the start and end of a period, chosen days included whole", () => {
  expect(rangeBounds({ from: "2025-03-01", to: "2025-04-15" }, now)).toEqual({ from: sec(2025, 2, 1), to: sec(2025, 3, 16) });
  expect(rangeBounds("this_month", now)).toEqual({ from: sec(2026, 11, 1), to: null });
  expect(rangeBounds("all_time", now)).toEqual({ from: null, to: null });
});

test("a listen at 23:59 on the last day counts, one at 0:00 the next day does not", () => {
  const { from, to } = rangeBounds({ from: "2025-04-15", to: "2025-04-15" });
  const d = ds([[sec(2025, 3, 14, 23, 59), 0], [sec(2025, 3, 15, 23, 59), 0], [sec(2025, 3, 16), 2]]);
  expect(top(d, "recordings", from, to).items.map((i) => [i.name, i.count])).toEqual([["Girls", 1]]);
  expect(clock(d, from, to).total).toBe(1);
  expect(genres(d, from, to).genres).toEqual([{ name: "k-pop", count: 1 }, { name: "pop", count: 1 }]);
  expect(recent(d, 50, to).map((l) => l.at)).toEqual([sec(2025, 3, 15, 23, 59), sec(2025, 3, 14, 23, 59)]);
});

test("a period without listens gives zeros", () => {
  const { from, to } = rangeBounds({ from: "2017-01-01", to: "2017-12-31" });
  expect(top(data, "artists", from, to)).toMatchObject({ total: 0, items: [] });
  expect(clock(data, from, to).total).toBe(0);
  expect(recent(data, 50, to)).toEqual([]);
});

test("top gives the first listen of all platforms", () => {
  const view = platformView({ ...data, platform: ["s", "y", "y", "y"] }, "y");
  expect(top(view, "recordings", null).firstListen).toBe(monday - 60);
  expect(top(ds([]), "recordings", null).firstListen).toBeNull();
});
