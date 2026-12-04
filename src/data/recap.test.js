import { recap, years, defaultRecapYear } from "./recap.js";

const sec = (...args) => new Date(...args).getTime() / 1000; // heure locale
// Vendredi 4 décembre 2026, 15 h (heure locale).
const now = new Date(2026, 11, 4, 15);

// 4 artistes, 6 albums datés (l'un sort après l'écoute), des titres dont un sans album et un « Unknown track name ».
const TRACK = { girls: 0, supernova: 1, drama: 2, unknown: 3, palette: 4, richMan: 5, magnetic: 6, fresh: 7, future: 8 };
function ds(listens, extra = {}) {
  return {
    cutoff: 0,
    artists: [
      { name: "aespa", image: "aespa.jpg", genres: ["k-pop", "pop"] },
      { name: "nævis", image: "", genres: ["k-pop"] },
      { name: "IU", image: "iu.jpg", genres: ["k-ballad"] },
      { name: "ILLIT", image: "", genres: ["k-pop"] },
    ],
    albums: [
      { name: "Girls", image: "girls.jpg", artist: 0, year: 2022 },
      { name: "Palette", image: "palette.jpg", artist: 2, year: 2017 },
      { name: "Rich Man", image: "rich.jpg", artist: 0, year: 2025 },
      { name: "SUPER REAL ME", image: "", artist: 3, year: 2024 },
      { name: "New", image: "", artist: 3, year: 2026 },
      { name: "Future", image: "", artist: 3, year: 2027 },
    ],
    tracks: [
      { title: "Girls", artists: [0], album: 0 },
      { title: "Supernova", artists: [0, 1], album: 0 },
      { title: "Drama", artists: [0], album: -1 },
      { title: "Unknown track name", artists: [0], album: 2 },
      { title: "Palette", artists: [2], album: 1 },
      { title: "Rich Man", artists: [0], album: 2 },
      { title: "Magnetic", artists: [3], album: 3 },
      { title: "Fresh", artists: [3], album: 4 },
      { title: "Soon", artists: [3], album: 5 },
    ],
    at: listens.map(([at]) => at),
    track: listens.map(([, t]) => t),
    ...extra,
  };
}
// n écoutes du même titre, une par heure à partir de `at`.
const times = (n, at, track) => Array.from({ length: n }, (_, i) => [at + i * 3600, track]);
const sorted = (...groups) => groups.flat().sort((a, b) => a[0] - b[0]);

test("a listen at 23:59 on 31 December belongs to that year, one at 0:00 on 1 January to the next", () => {
  const d = ds([[sec(2025, 11, 31, 23, 59), TRACK.palette], [sec(2026, 0, 1, 0, 0), TRACK.palette]]);
  expect(recap(d, 2025, now).total).toBe(1);
  expect(recap(d, 2026, now).total).toBe(1);
});

test("counts, listening days and months, each month with its number one", () => {
  const d = ds(sorted(
    times(2, sec(2025, 0, 10, 10), TRACK.girls),
    [[sec(2025, 0, 11, 9), TRACK.supernova], [sec(2025, 2, 2, 9), TRACK.unknown]],
    times(2, sec(2025, 2, 3, 10), TRACK.palette),
  ));
  const r = recap(d, 2025, now);
  expect(r).toMatchObject({ year: 2025, partial: false, total: 6, tracks: 3, artists: 3, albums: 3, days: 4, daysInYear: 365 });
  expect(r.months).toHaveLength(12);
  expect(r.months[0]).toMatchObject({ month: 0, count: 3, artist: { kind: "artist", id: 0, name: "aespa" }, track: { kind: "track", id: TRACK.girls, name: "Girls" } });
  expect(r.months[1]).toEqual({ month: 1, count: 0, artist: null, track: null });
  // Mars : IU (2 écoutes de Palette) devant aespa (le titre inconnu ne compte pas dans les titres).
  expect(r.months[2]).toMatchObject({ count: 3, artist: { name: "IU" }, track: { name: "Palette" } });

  const current = recap(d, 2026, now);
  expect(current).toMatchObject({ partial: true, daysInYear: 338 });
  expect(current.months).toHaveLength(12);
  expect(recap(d, 2026, new Date(2026, 2, 15)).months).toHaveLength(3);
});

test("each month's song is the top artist's most played song that month, with the artist's listens", () => {
  // aespa : 4 écoutes sur deux titres ; IU : 3 écoutes d'un seul titre (le titre le plus écouté du mois).
  const d = ds(sorted(
    times(2, sec(2025, 4, 1, 8), TRACK.girls),
    times(2, sec(2025, 4, 2, 8), TRACK.drama),
    times(3, sec(2025, 4, 3, 8), TRACK.palette),
  ));
  const may = recap(d, 2025, now).months[4];
  expect(may.artist).toMatchObject({ name: "aespa", count: 4 });
  expect(may.track).toMatchObject({ name: "Girls", artist: "aespa", count: 2 });
  const row = years(d, now).rows.find((r) => r.year === 2025);
  expect(row.artist).toMatchObject({ name: "aespa", count: 4 });
  expect(row.track).toMatchObject({ name: "Girls", count: 2 });
});

test("the current year is compared with the same dates last year, past years with the whole year before", () => {
  const d = ds(sorted(
    times(4, sec(2024, 4, 1), TRACK.girls),
    [[sec(2025, 1, 1), TRACK.girls], [sec(2025, 2, 1), TRACK.girls], [sec(2025, 5, 1), TRACK.girls]],
    times(3, sec(2026, 0, 5), TRACK.girls),
  ));
  const march = new Date(2026, 2, 4, 12);
  // 2026 jusqu'au 4 mars : 3 écoutes, contre 2 du 1er janvier au 4 mars 2025.
  expect(recap(d, 2026, march)).toMatchObject({ change: 50, previousYear: 2025 });
  // 2025 entière (3) contre 2024 entière (4).
  expect(recap(d, 2025, march).change).toBe(-25);
  // Rien en 2023 : pas de comparaison.
  expect(recap(d, 2024, march).change).toBeNull();
});

test("tops show last year's place and when the number one was first heard", () => {
  const d = ds(sorted(
    times(3, sec(2024, 3, 1), TRACK.palette),
    times(2, sec(2024, 4, 1), TRACK.girls),
    times(3, sec(2025, 3, 1), TRACK.girls),
    times(2, sec(2025, 4, 1), TRACK.supernova),
    [[sec(2025, 5, 1), TRACK.palette]],
  ));
  const r = recap(d, 2025, now);
  expect(r.tops.compare).toBe(true);
  expect(r.tops.artists.map((a) => [a.name, a.count, a.before])).toEqual([["aespa", 5, 2], ["nævis", 2, null], ["IU", 1, 1]]);
  expect(r.tops.tracks.map((t) => [t.name, t.before])).toEqual([["Girls", 2], ["Supernova", null], ["Palette", 1]]);
  expect(r.tops.albums[0]).toMatchObject({ name: "Girls", count: 5, before: 2 });
  expect(r.tops.artists[0].discovered).toBe(sec(2024, 4, 1));
  expect(r.tops.tracks[0].discovered).toBe(sec(2024, 4, 1));

  const first = recap(d, 2024, now);
  expect(first.tops.compare).toBe(false);
  expect(first.tops.artists.every((a) => a.before === null)).toBe(true);
});

test("last year's place is the real one, even beyond the top 100", () => {
  // 2024 : 101 titres d'IU écoutés 2 fois chacun, puis Girls une fois → Girls 102ᵉ en 2024.
  const extra = Array.from({ length: 101 }, (_, i) => ({ title: `Titre ${String(i).padStart(3, "0")}`, artists: [2], album: -1 }));
  const first = Object.keys(TRACK).length;
  const d = ds(sorted(
    extra.flatMap((_, i) => times(2, sec(2024, 1, 1 + (i % 28), i % 24), first + i)),
    [[sec(2024, 5, 1), TRACK.girls]],
    times(3, sec(2025, 3, 1), TRACK.girls),
  ));
  d.tracks.push(...extra);
  const { tracks } = recap(d, 2025, now).tops;
  expect(tracks[0]).toMatchObject({ name: "Girls", before: 102, isNew: false });
});

test("something missing last year is new only if never heard before, otherwise it is back", () => {
  const d = ds(sorted(
    times(2, sec(2023, 3, 1), TRACK.magnetic), // ILLIT, écouté en 2023, pas en 2024
    times(2, sec(2024, 3, 1), TRACK.palette),
    times(3, sec(2025, 3, 1), TRACK.magnetic),
    times(2, sec(2025, 4, 1), TRACK.supernova), // aespa et nævis : jamais écoutés avant
  ));
  const { artists, tracks, albums } = recap(d, 2025, now).tops;
  expect(artists.map((a) => [a.name, a.before, a.isNew])).toEqual([["ILLIT", null, false], ["aespa", null, true], ["nævis", null, true]]);
  expect(tracks.map((t) => [t.name, t.isNew])).toEqual([["Magnetic", false], ["Supernova", true]]);
  expect(albums.map((a) => [a.name, a.isNew])).toEqual([["SUPER REAL ME", false], ["Girls", true]]);
});

test("tops keep five of each", () => {
  const d = ds(Object.values(TRACK).map((t, i) => [sec(2025, 0, 1 + i), t]));
  const { tops } = recap(d, 2025, now);
  expect(tops.tracks).toHaveLength(5);
  expect(tops.albums.length).toBeLessThanOrEqual(5);
  expect(tops.tracks.some((t) => t.name === "Unknown track name")).toBe(false);
});

test("discoveries are artists first heard that year, the most played first", () => {
  const d = ds(sorted(
    times(2, sec(2024, 4, 1), TRACK.girls),
    times(3, sec(2025, 3, 1), TRACK.girls),
    times(2, sec(2025, 4, 1), TRACK.supernova),
    times(4, sec(2025, 5, 1), TRACK.palette),
  ));
  const { discoveries } = recap(d, 2025, now);
  expect(discoveries.count).toBe(2);
  expect(discoveries.top.map((a) => [a.name, a.count])).toEqual([["IU", 4], ["nævis", 2]]);
});

test("records: best day, best month, longest streak with the top artist (the latest one on a tie)", () => {
  const d = ds(sorted(
    [1, 2, 3, 10, 11].map((day) => [sec(2025, 0, day, 12), TRACK.girls]),
    [[sec(2025, 1, 1, 12), TRACK.girls], [sec(2025, 1, 3, 12), TRACK.girls]],
    times(4, sec(2025, 1, 2, 8), TRACK.supernova),
  ));
  const { records } = recap(d, 2025, now);
  expect(records.day).toEqual({ at: sec(2025, 1, 2), count: 4 });
  expect(records.month).toEqual({ month: 1, count: 6 });
  expect(records.streak).toMatchObject({ artist: { name: "aespa" }, days: 3, from: sec(2025, 1, 1), to: sec(2025, 1, 3) });
});

test("the age of the music: average, era, releases of the year, oldest song", () => {
  const d = ds(sorted(
    times(4, sec(2026, 0, 5), TRACK.girls), // 2022 : 4 ans
    times(4, sec(2026, 1, 5), TRACK.richMan), // 2025 : 1 an
    times(2, sec(2026, 2, 5), TRACK.fresh), // 2026 : 0 an
    times(3, sec(2026, 3, 5), TRACK.palette), // 2017 : 9 ans
    [[sec(2026, 4, 5), TRACK.future]], // sortie en 2027 : 0 an
    times(5, sec(2026, 5, 5), TRACK.drama), // sans album : ignoré
  ));
  const { age } = recap(d, 2026, now);
  expect(age).toEqual({
    average: 3.4, // 47 ans / 14 écoutes
    era: [2022, 2026],
    fresh: 14, // 2 écoutes sur 14
    oldest: { name: "Palette", artist: "IU", year: 2017, cover: "palette.jpg" },
    counted: 14,
  });
});

test("the age of the music needs at least 10 dated listens", () => {
  const d = ds(sorted(times(9, sec(2026, 0, 5), TRACK.girls), times(20, sec(2026, 1, 5), TRACK.drama)));
  expect(recap(d, 2026, now).age).toBeNull();
});

test("an empty year gives zeros, not errors", () => {
  const r = recap(ds([[sec(2025, 3, 1), TRACK.girls]]), 2019, now);
  expect(r).toMatchObject({ total: 0, tracks: 0, artists: 0, days: 0, change: null, genres: [], discoveries: { count: 0, top: [] }, records: null, age: null });
  expect(r.months.every((m) => m.count === 0)).toBe(true);
  expect(r.tops.artists).toEqual([]);
});

test("genres keep the 10 most played of the year", () => {
  const r = recap(ds(times(3, sec(2025, 3, 1), TRACK.supernova)), 2025, now);
  expect(r.genres).toEqual([{ name: "k-pop", count: 3 }, { name: "pop", count: 3 }]);
});

test("years lists each year newest first with its top artist and track", () => {
  const d = ds(
    sorted(times(3, sec(2024, 3, 1), TRACK.palette), times(2, sec(2024, 4, 1), TRACK.girls), times(3, sec(2025, 3, 1), TRACK.girls)),
    { whole: { at: [sec(2018, 6, 28)] } },
  );
  const { firstYear, rows } = years(d, now);
  expect(firstYear).toBe(2018);
  expect(rows.map((r) => [r.year, r.total, r.partial])).toEqual([[2026, 0, true], [2025, 3, false], [2024, 5, false]]);
  expect(rows[1]).toMatchObject({ artist: { name: "aespa" }, track: { name: "Girls" } });
  expect(rows[2]).toMatchObject({ artist: { name: "IU" }, track: { name: "Palette" } });
  expect(rows[0]).toMatchObject({ artist: null, track: null });
});

test("years of an empty view is an empty list", () => {
  expect(years(ds([]), now)).toEqual({ firstYear: 2026, rows: [] });
});

test("the recap opens on the current year, except in January", () => {
  expect(defaultRecapYear(new Date(2026, 11, 4))).toBe(2026);
  expect(defaultRecapYear(new Date(2027, 0, 15))).toBe(2026);
  expect(defaultRecapYear(new Date(2027, 1, 1))).toBe(2027);
});
