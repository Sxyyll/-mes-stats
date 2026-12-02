// @vitest-environment node
import { buildHistory } from "./history.js";

const ok = (body) => ({ ok: true, status: 200, json: async () => body });

// Faux réseau : 3 écoutes stats.fm (dont une après la coupure) et 1 écoute déjà dans ListenBrainz.
function fakeNet() {
  return vi.fn(async (url) => {
    if (url.includes("/users/sayyll/streams")) {
      return ok({ items: [
        { id: "late", endTime: "2026-12-02T23:00:00.000Z", playedMs: 60000, trackName: "Late", albumId: 1, artistIds: [1] },
        { id: "dup", endTime: "2026-12-02T21:12:00.000Z", playedMs: 60000, trackName: "Hold On Tight", albumId: 1, artistIds: [1] },
        { id: "new", endTime: "2026-12-02T20:00:00.000Z", playedMs: 60000, trackName: "Girls", albumId: 1, artistIds: [1] },
      ] });
    }
    if (url.includes("/albums/list")) return ok({ items: [{ id: 1, name: "Album" }] });
    if (url.includes("/artists/list")) return ok({ items: [{ id: 1, name: "aespa" }] });
    if (url.includes("/user/Sayyll/listens")) {
      return ok({ payload: { listens: [
        { listened_at: 1796245984, recording_msid: "m", track_metadata: { artist_name: "aespa", track_name: "Hold On Tight" } },
      ] } });
    }
    throw new Error(`unexpected ${url}`);
  });
}

test("buildHistory keeps stats.fm listens before the cut-off that ListenBrainz does not have", async () => {
  const until = Date.parse("2026-12-02T22:00:00.000Z") / 1000;
  const res = await buildHistory({ until, fetchImpl: fakeNet() });
  expect(res.kept).toBe(1);
  expect(res.duplicates).toBe(1);
  expect(res.dropped).toBe(0);
  const lines = res.text.trim().split("\n");
  expect(lines).toHaveLength(4);
  expect(lines[3]).toContain('"Girls"');
  expect(res.first).toBe(res.last);
});
