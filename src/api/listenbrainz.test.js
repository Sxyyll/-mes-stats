import { fetchTop, fetchRecent, coverUrl, LBError, clearCache } from "./listenbrainz.js";

const json = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

beforeEach(() => {
  clearCache();
  global.fetch = vi.fn();
});

test("fetchTop recordings calls the stats endpoint and normalizes items", async () => {
  fetch.mockResolvedValue(json(200, { payload: { last_updated: 1700, recordings: [
    { track_name: "Supernova", artist_name: "aespa", listen_count: 42, caa_release_mbid: "abc", caa_id: 123 },
  ] } }));
  const res = await fetchTop("recordings", "this_month");
  expect(fetch.mock.calls[0][0]).toBe("https://api.listenbrainz.org/1/stats/user/Sayyll/recordings?range=this_month&count=100");
  expect(res).toEqual({ status: "ok", lastUpdated: 1700, items: [
    { rank: 1, name: "Supernova", artist: "aespa", count: 42, cover: "https://coverartarchive.org/release/abc/123-250.jpg" },
  ] });
});

test("fetchTop release-groups uses release_group_name as name", async () => {
  fetch.mockResolvedValue(json(200, { payload: { release_groups: [
    { release_group_name: "Armageddon", artist_name: "aespa", listen_count: 7, release_mbid: "r1" },
  ] } }));
  const res = await fetchTop("release-groups", "all_time");
  expect(res.items[0]).toEqual({ rank: 1, name: "Armageddon", artist: "aespa", count: 7, cover: "https://coverartarchive.org/release/r1/front-250" });
});

test("fetchTop artists maps the artist name with no cover", async () => {
  fetch.mockResolvedValue(json(200, { payload: { artists: [{ artist_name: "Ado", listen_count: 3 }] } }));
  const res = await fetchTop("artists", "this_week");
  expect(res.items[0]).toEqual({ rank: 1, name: "Ado", artist: null, count: 3, cover: null });
});

test("HTTP 204 means stats are still being computed", async () => {
  fetch.mockResolvedValue(json(204, null));
  expect(await fetchTop("recordings", "this_week")).toEqual({ status: "pending" });
});

test.each([
  [404, "notfound"],
  [429, "ratelimit"],
  [500, "http"],
])("HTTP %i rejects with LBError kind %s", async (status, kind) => {
  fetch.mockResolvedValue(json(status, {}));
  const err = await fetchTop("artists", "all_time").catch((e) => e);
  expect(err).toBeInstanceOf(LBError);
  expect(err.kind).toBe(kind);
});

test("a network failure rejects with LBError kind network", async () => {
  fetch.mockRejectedValue(new TypeError("Failed to fetch"));
  const err = await fetchTop("artists", "all_time").catch((e) => e);
  expect(err).toBeInstanceOf(LBError);
  expect(err.kind).toBe("network");
});

test("an aborted request rethrows the AbortError untouched", async () => {
  const abort = new DOMException("aborted", "AbortError");
  fetch.mockRejectedValue(abort);
  await expect(fetchTop("artists", "all_time")).rejects.toBe(abort);
});

test("coverUrl falls back to release front, then null", () => {
  expect(coverUrl({ release_mbid: "r1" })).toBe("https://coverartarchive.org/release/r1/front-250");
  expect(coverUrl({ caa_release_mbid: "x" })).toBe(null);
  expect(coverUrl({})).toBe(null);
});

test("fetchRecent maps listens with their mbid_mapping cover", async () => {
  fetch.mockResolvedValue(json(200, { payload: { listens: [
    { listened_at: 1700000000, track_metadata: { track_name: "Drama", artist_name: "aespa", mbid_mapping: { caa_release_mbid: "x", caa_id: 9 } } },
    { listened_at: 1699999000, track_metadata: { track_name: "Fancam", artist_name: "kpm" } },
  ] } }));
  const res = await fetchRecent();
  expect(fetch.mock.calls[0][0]).toBe("https://api.listenbrainz.org/1/user/Sayyll/listens?count=50");
  expect(res).toEqual([
    { at: 1700000000, track: "Drama", artist: "aespa", cover: "https://coverartarchive.org/release/x/9-250.jpg" },
    { at: 1699999000, track: "Fancam", artist: "kpm", cover: null },
  ]);
});

test("identical fetchTop calls within an hour hit the network once", async () => {
  fetch.mockResolvedValue(json(200, { payload: { artists: [] } }));
  await fetchTop("artists", "quarter");
  await fetchTop("artists", "quarter");
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("pending and error results are not cached", async () => {
  fetch.mockResolvedValueOnce(json(204, null)).mockResolvedValueOnce(json(500, {})).mockResolvedValueOnce(json(200, { payload: { artists: [] } }));
  await fetchTop("artists", "year");
  await fetchTop("artists", "year").catch(() => {});
  const res = await fetchTop("artists", "year");
  expect(res.status).toBe("ok");
  expect(fetch).toHaveBeenCalledTimes(3);
});

test("a response without payload gives an empty ok result", async () => {
  fetch.mockResolvedValue(json(200, {}));
  expect(await fetchTop("artists", "this_year")).toEqual({ status: "ok", lastUpdated: undefined, items: [] });
});
