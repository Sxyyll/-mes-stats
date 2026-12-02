import { USER_NAME, STATSFM_USER, RANGES, DEFAULT_RANGE } from "./config.js";

test("uses the Sayyll stats.fm profile", () => {
  expect(USER_NAME).toBe("Sayyll");
  expect(STATSFM_USER).toBe("sayyll");
});

test("offers the periods in order, defaulting to this month", () => {
  expect(RANGES.map((r) => r.id)).toEqual(["this_week", "this_month", "quarter", "half_yearly", "this_year", "all_time"]);
  expect(RANGES.map((r) => r.label)).toEqual(["Cette semaine", "Ce mois-ci", "3 mois", "6 mois", "Cette année", "Depuis toujours"]);
  expect(DEFAULT_RANGE).toBe("this_month");
});

test("each range has a phrase for section subtitles", () => {
  expect(RANGES.map((r) => r.phrase)).toEqual(["cette semaine", "ce mois-ci", "ces 3 derniers mois", "ces 6 derniers mois", "cette année", "depuis toujours"]);
});
