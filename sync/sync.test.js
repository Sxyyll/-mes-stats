// @vitest-environment node
import { runSync } from "./sync.js";

const ok = (body) => ({ ok: true, status: 200, json: async () => body });
const now = Date.parse("2026-12-03T12:00:00.000Z") / 1000;
const since = Date.parse("2026-12-02T22:33:00.000Z") / 1000;

// Faux réseau : stats.fm a 3 écoutes (une d'avant la coupure), ListenBrainz contient `lbListens`.
function fakeNet(lbListens) {
  return vi.fn(async (url, init) => {
    if (url.includes("/users/sayyll/streams")) {
      return ok({ items: [
        { id: "b", endTime: "2026-12-03T10:00:00.000Z", playedMs: 60000, trackName: "Girls", albumId: 1, artistIds: [1] },
        { id: "a", endTime: "2026-12-03T09:00:00.000Z", playedMs: 60000, trackName: "Hold On Tight", albumId: 1, artistIds: [1] },
        { id: "old", endTime: "2026-12-02T22:00:00.000Z", playedMs: 60000, trackName: "Old", albumId: 1, artistIds: [1] },
      ] });
    }
    if (url.includes("/albums/list")) return ok({ items: [{ id: 1, name: "Album" }] });
    if (url.includes("/artists/list")) return ok({ items: [{ id: 1, name: "aespa" }] });
    if (url.includes("/user/Sayyll/listens")) return ok({ payload: { listens: lbListens } });
    if (url.endsWith("/submit-listens")) return ok({ status: "ok", init });
    throw new Error(`unexpected ${url}`);
  });
}
const lb = (at, title) => ({ listened_at: at, recording_msid: title, track_metadata: { artist_name: "aespa", track_name: title } });
const posted = (fetchImpl) => fetchImpl.mock.calls.filter(([u]) => u.endsWith("/submit-listens"));

test("does nothing until the cut-off is set", async () => {
  const fetchImpl = vi.fn();
  expect(await runSync({ token: "abc", since: null, days: 30, now, fetchImpl })).toEqual({ status: "inactive", reason: expect.stringContaining("SYNC_SINCE") });
  expect(fetchImpl).not.toHaveBeenCalled();
});

test("does nothing until the ListenBrainz key is added", async () => {
  const fetchImpl = vi.fn();
  expect(await runSync({ token: "", since, days: 30, now, fetchImpl })).toEqual({ status: "inactive", reason: expect.stringContaining("LISTENBRAINZ_TOKEN") });
  expect(fetchImpl).not.toHaveBeenCalled();
});

test("sends only the listens after the cut-off that ListenBrainz does not have", async () => {
  const holdOnTight = Date.parse("2026-12-03T08:59:00.000Z") / 1000;
  const fetchImpl = fakeNet([lb(holdOnTight + 30, "Hold On Tight")]);
  const res = await runSync({ token: "abc", since, days: 30, now, fetchImpl });
  expect(res).toEqual({ status: "ok", sent: 1, duplicates: 1, dropped: 0 });
  const body = JSON.parse(posted(fetchImpl)[0][1].body);
  expect(body.payload.map((p) => p.track_metadata.track_name)).toEqual(["Girls"]);
  expect(fetchImpl.mock.calls[0][0]).toContain(`after=${since * 1000}`);
});

test("a second run an hour later sends nothing new", async () => {
  const t = (iso) => Date.parse(iso) / 1000 - 60;
  const fetchImpl = fakeNet([lb(t("2026-12-03T10:00:00.000Z"), "Girls"), lb(t("2026-12-03T09:00:00.000Z"), "Hold On Tight")]);
  const res = await runSync({ token: "abc", since, days: 30, now: now + 3600, fetchImpl });
  expect(res).toEqual({ status: "ok", sent: 0, duplicates: 2, dropped: 0 });
  expect(posted(fetchImpl)).toHaveLength(0);
});

test("looks back at most `days` days", async () => {
  const fetchImpl = fakeNet([]);
  await runSync({ token: "abc", since: 0, days: 2, now, fetchImpl });
  expect(fetchImpl.mock.calls[0][0]).toContain(`after=${(now - 2 * 86400) * 1000}`);
});
