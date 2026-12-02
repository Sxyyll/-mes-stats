import { LB_USER, API_BASE, RANGES, DEFAULT_RANGE, TABS } from "./config.js";

test("uses the Sayyll ListenBrainz profile", () => {
  expect(LB_USER).toBe("Sayyll");
  expect(API_BASE).toBe("https://api.listenbrainz.org/1");
});

test("offers ListenBrainz ranges in order, defaulting to this month", () => {
  expect(RANGES.map((r) => r.id)).toEqual(["this_week", "this_month", "quarter", "half_yearly", "this_year", "all_time"]);
  expect(RANGES.map((r) => r.label)).toEqual(["Cette semaine", "Ce mois-ci", "3 mois", "6 mois", "Cette année", "Depuis toujours"]);
  expect(DEFAULT_RANGE).toBe("this_month");
});

test("has Titres, Artistes, Albums tabs mapped to ListenBrainz entities", () => {
  expect(TABS.map((t) => t.label)).toEqual(["Titres", "Artistes", "Albums"]);
  expect(TABS.map((t) => t.id)).toEqual(["recordings", "artists", "release-groups"]);
});

test("each range has a phrase for section subtitles", () => {
  expect(RANGES.map((r) => r.phrase)).toEqual(["cette semaine", "ce mois-ci", "ces 3 derniers mois", "ces 6 derniers mois", "cette année", "depuis toujours"]);
});
