// @vitest-environment node
import { importPlatforms, platformOf } from "./platforms.js";

const at = (minute, ms = 0) => new Date(Date.UTC(2026, 0, 1, 12, minute, 0, ms)).toISOString();
const stream = (importId, endTime) => ({ importId, endTime });

test("live syncs: -1 is Spotify, -2 is Apple Music", () => {
  const imports = importPlatforms([stream(-1, at(1)), stream(-1, at(1)), stream(-2, at(2)), stream(-2, at(3))]);
  expect(imports.get(-1)).toBe("s");
  expect(imports.get(-2)).toBe("a");
  expect(platformOf(stream(-2, "2026-12-03T08:16:05.109Z"))).toBe("a");
  expect(platformOf(stream(-1, "2026-12-03T08:16:00.000Z"))).toBe("s");
});

test("an import where many listens share the same minute is Apple Music", () => {
  const imports = importPlatforms([
    // 7 : 2 écoutes sur 4 à la même minute (50 %)
    stream(7, at(1)), stream(7, at(1)), stream(7, at(2)), stream(7, at(3)),
    // 8 : toutes à des minutes différentes
    stream(8, at(1)), stream(8, at(2)), stream(8, at(3)), stream(8, at(4)),
    // 9 : 3 écoutes sur 10 à la même minute (30 %, pas plus)
    stream(9, at(1)), stream(9, at(1)), stream(9, at(1)),
    ...[2, 3, 4, 5, 6, 7, 8].map((m) => stream(9, at(m))),
  ]);
  expect(imports.get(7)).toBe("a");
  expect(imports.get(8)).toBe("s");
  expect(imports.get(9)).toBe("s");
  expect(platformOf(stream(7, at(5)), imports)).toBe("a");
  expect(platformOf(stream(8, at(5)), imports)).toBe("s");
});

test("an unknown import falls back on the seconds of its time", () => {
  expect(platformOf(stream(99, "2026-12-03T08:16:05.109Z"))).toBe("s");
  expect(platformOf(stream(99, "2026-12-03T08:16:00.000Z"))).toBe("a");
  expect(platformOf(stream(99, "2026-12-03T08:16:05.109Z"), new Map([[99, "a"]]))).toBe("a");
});
