import { decode } from "./dataset.js";
import { fanRange, decodeFans, fanPlace, bestPlaces } from "./fans.js";

const ds = decode({
  v: 2,
  cutoff: 1796000000,
  artists: [["aespa", "a.jpg", [], 178478], ["Trevor Jones", "", [], 11], ["WINTER", "", [], 12]],
  albums: [["Whiplash", "w.jpg", 0, 7, 2024]],
  tracks: [["Dirty Work", [0], 0, 21]],
  t: [],
  k: [],
});
const file = {
  v: 1,
  at: "2026-12-07T04:20:00.000Z",
  ranges: {
    lifetime: {
      artists: [[178478, 61, 1000, 111111, 729092, 9974], [11, 1, 1000, 4613, 4613, 99], [12, 12, 1000, 10336, 55725, 275], [999, 3, 1000, 5, 5, 1]],
      tracks: [[21, 12, 1000, 10336, 32681, 102]],
      albums: [[7, 1, 1000, 7106, 7106, 78]],
    },
    weeks: { artists: [[178478, 369, 1000, 538, 19655, 300], [11, 0, 1000, 3, 900, 40]], tracks: [], albums: [] },
  },
};

test("fanRange maps the site periods to stats.fm ones", () => {
  expect(fanRange("four_weeks")).toEqual({ key: "weeks", exact: true, phrase: "ces 4 dernières semaines" });
  expect(fanRange("half_yearly")).toEqual({ key: "months", exact: true, phrase: "ces 6 derniers mois" });
  expect(fanRange("all_time")).toEqual({ key: "lifetime", exact: true, phrase: "depuis toujours" });
  expect(fanRange("this_year")).toEqual({ key: "lifetime", exact: false, phrase: "depuis toujours" });
  expect(fanRange({ from: "2025-01-01", to: "2025-12-31" })).toEqual({ key: "lifetime", exact: false, phrase: "depuis toujours" }); // fiche ouverte depuis le récap
});

test("decodeFans links stats.fm ids to the dataset and skips unknown ones", () => {
  const fans = decodeFans(file, ds);
  expect(fans.at).toBe(Date.parse("2026-12-07T04:20:00.000Z") / 1000);
  expect(fans.ranges.lifetime.artist.get(0)).toEqual({ place: 61, size: 1000, mine: 111111, first: 729092, last: 9974 });
  expect(fans.ranges.lifetime.track.get(0).place).toBe(12);
  expect(fans.ranges.lifetime.album.get(0).place).toBe(1);
  expect(fans.ranges.lifetime.artist.size).toBe(3); // 999 n'est pas dans le jeu de données
});

test("decodeFans returns null for a missing or foreign file", () => {
  expect(decodeFans({ items: [] }, ds)).toBeNull(); // réponse des données d'exemple (npm run dev:mock)
  expect(decodeFans(null, ds)).toBeNull();
  expect(decodeFans({ v: 1, at: "x", ranges: "?" }, ds)).toBeNull();
});

test("fanPlace gives the row of the matching range, or null", () => {
  const fans = decodeFans(file, ds);
  expect(fanPlace(fans, "artist", 0, "all_time")).toEqual({ place: 61, size: 1000, mine: 111111, first: 729092, last: 9974, phrase: "depuis toujours" });
  expect(fanPlace(fans, "artist", 0, "four_weeks")).toMatchObject({ place: 369, phrase: "ces 4 dernières semaines" });
  expect(fanPlace(fans, "artist", 0, "this_month")).toMatchObject({ place: 61, phrase: "depuis toujours" });
  expect(fanPlace(fans, "artist", 2, "four_weeks")).toBeNull(); // pas calculé sur 4 semaines
  expect(fanPlace(fans, "artist", 0, "half_yearly")).toBeNull(); // période absente du fichier
  expect(fanPlace(null, "artist", 0, "all_time")).toBeNull();
});

test("bestPlaces sorts by place, then listens, then kind, and keeps 10", () => {
  const fans = decodeFans(file, ds);
  const best = bestPlaces(fans, "all_time");
  expect(best.at).toBe(fans.at);
  expect(best.phrase).toBe("depuis toujours");
  expect(best.items.map((it) => [it.kind, it.id, it.place])).toEqual([
    ["album", 0, 1], // 7 106 écoutes
    ["artist", 1, 1], // 4 613 écoutes
    ["artist", 2, 12], // à égalité avec le titre : l'artiste d'abord
    ["track", 0, 12],
    ["artist", 0, 61],
  ]);
  expect(best.items[0]).toEqual({ kind: "album", id: 0, place: 1, size: 1000, mine: 7106 });
  expect(bestPlaces(fans, "all_time", 2).items).toHaveLength(2);
  expect(bestPlaces(fans, "four_weeks").items.map((it) => it.place)).toEqual([369]); // les places 0 sont écartées
  expect(bestPlaces(null, "all_time")).toBeNull();
});
