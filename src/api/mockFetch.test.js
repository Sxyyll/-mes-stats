import { mockDataset } from "./mockFetch.js";
import { decode } from "../data/dataset.js";
import { top, recent, genres } from "../data/stats.js";

test("the offline sample is a valid listens file, aespa on top, latest listens a few minutes ago", () => {
  const now = 1796000000;
  const ds = decode(mockDataset(now));
  expect(ds.at.every((t, i) => i === 0 || ds.at[i - 1] <= t)).toBe(true);
  expect(top(ds, "artists", null).items[0].name).toBe("aespa");
  expect(top(ds, "recordings", now - 30 * 86400).items.length).toBeGreaterThan(10);
  expect(genres(ds, null).genres.length).toBeGreaterThan(5);
  expect(recent(ds, 1)[0]).toMatchObject({ at: now - 200, track: "Midnight Hold", artist: "Bục Music" });
});

test("the offline sample spreads its listens over the four platforms", () => {
  const data = mockDataset(1796000000);
  expect(data.v).toBe(2);
  expect(data.p).toHaveLength(data.k.length);
  expect(new Set(data.p)).toEqual(new Set(["s", "a", "y", "v"]));
});

test("the offline sample albums have a release year", () => {
  const data = mockDataset(1796000000);
  const thisYear = new Date(1796000000 * 1000).getFullYear();
  expect(data.albums.length).toBeGreaterThan(0);
  for (const album of data.albums) {
    expect(album[4]).toBeGreaterThanOrEqual(2015);
    expect(album[4]).toBeLessThanOrEqual(thisYear);
  }
});
