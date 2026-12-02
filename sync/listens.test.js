// @vitest-environment node
import { toListen, dedupe } from "./listens.js";

const names = {
  albums: new Map([[7, "The Secret of Us"]]),
  artists: new Map([[1, "Gracie Abrams"], [2, "X"]]),
};
const stream = {
  id: "s1",
  endTime: "2026-12-02T22:13:00.000Z",
  playedMs: 225960,
  trackName: "Close To You",
  albumId: 7,
  artistIds: [1, 2],
};

test("toListen converts a stats.fm stream, starting time = end minus played time", () => {
  expect(toListen(stream, names)).toEqual({
    listenedAt: 1796249354,
    artists: ["Gracie Abrams", "X"],
    artist: "Gracie Abrams, X",
    title: "Close To You",
    album: "The Secret of Us",
    durationMs: 225960,
    streamId: "s1",
  });
});

test("toListen returns null when no artist name is known", () => {
  expect(toListen({ ...stream, artistIds: [99] }, names)).toBeNull();
  expect(toListen({ ...stream, artistIds: [] }, names)).toBeNull();
});

test("toListen returns null without a title (ListenBrainz would refuse the whole batch)", () => {
  expect(toListen({ ...stream, trackName: "" }, names)).toBeNull();
  expect(toListen({ ...stream, trackName: "  " }, names)).toBeNull();
  expect(toListen({ ...stream, trackName: null }, names)).toBeNull();
});

test("toListen leaves the album empty when unknown", () => {
  expect(toListen({ ...stream, albumId: 42 }, names).album).toBe("");
});

const cand = (listenedAt, title = "Hold On Tight", artists = ["aespa"]) => ({
  listenedAt, artists, artist: artists.join(", "), title, album: "", durationMs: 1, streamId: `s${listenedAt}`,
});

test("dedupe drops a listen already in ListenBrainz within 10 minutes, ignoring case and spaces", () => {
  const existing = [{ listenedAt: 1000, artist: "AESPA", title: "hold on  tight" }];
  expect(dedupe([cand(1100)], existing)).toEqual({ kept: [], duplicates: [cand(1100)] });
  expect(dedupe([cand(1700)], existing)).toEqual({ kept: [cand(1700)], duplicates: [] });
});

test("dedupe matches one for one: a real repeat is kept", () => {
  const existing = [{ listenedAt: 1000, artist: "aespa", title: "Hold On Tight" }];
  const res = dedupe([cand(1000), cand(1300)], existing);
  expect(res.duplicates).toEqual([cand(1000)]);
  expect(res.kept).toEqual([cand(1300)]);
});

test("dedupe accepts a ListenBrainz artist credit that starts with the first artist", () => {
  const existing = [{ listenedAt: 500, artist: "Gracie Abrams & X", title: "Close To You" }];
  const res = dedupe([cand(520, "Close To You", ["Gracie Abrams", "X"])], existing);
  expect(res.kept).toEqual([]);
});

test("dedupe keeps a different song at the same time", () => {
  const existing = [{ listenedAt: 1000, artist: "aespa", title: "Girls" }];
  expect(dedupe([cand(1000)], existing).kept).toHaveLength(1);
});
