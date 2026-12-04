// @vitest-environment node
import { fetchStreams, fetchNames, fetchCatalog } from "./statsfm.js";

const ok = (body) => ({ ok: true, status: 200, json: async () => body });
const s = (id, endTime, extra = {}) => ({ id, endTime, playedMs: 1000, trackName: id, albumId: 1, artistIds: [1], ...extra });

test("fetchStreams pages backwards without losing listens that share a minute at a page edge", async () => {
  const minute = "2026-12-02T06:11:00.000Z";
  const fetchImpl = vi.fn()
    .mockResolvedValueOnce(ok({ items: [s("a", "2026-12-02T07:00:00.000Z"), s("b", minute), s("c", minute)] }))
    .mockResolvedValueOnce(ok({ items: [s("b", minute), s("c", minute), s("d", minute)] }))
    .mockResolvedValueOnce(ok({ items: [s("d", minute), s("e", "2026-12-01T10:00:00.000Z")] }));
  const res = await fetchStreams({ user: "sayyll", before: 1796300000000, pageSize: 3, fetchImpl });
  expect(res.map((x) => x.id)).toEqual(["a", "b", "c", "d", "e"]);
  expect(fetchImpl.mock.calls[0][0]).toBe("https://api.stats.fm/api/v1/users/sayyll/streams?limit=3&before=1796300000000");
  expect(fetchImpl.mock.calls[1][0]).toBe(`https://api.stats.fm/api/v1/users/sayyll/streams?limit=3&before=${Date.parse(minute) + 1}`);
});

test("fetchStreams passes after and stops on a short page", async () => {
  const fetchImpl = vi.fn().mockResolvedValueOnce(ok({ items: [s("a", "2026-12-02T07:00:00.000Z")] }));
  await fetchStreams({ user: "sayyll", before: 2000, after: 1000, pageSize: 3, fetchImpl });
  expect(fetchImpl).toHaveBeenCalledTimes(1);
  expect(fetchImpl.mock.calls[0][0]).toBe("https://api.stats.fm/api/v1/users/sayyll/streams?limit=3&before=2000&after=1000");
});

test("fetchStreams throws a clear error on HTTP failure", async () => {
  const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({}) });
  await expect(fetchStreams({ user: "sayyll", before: 1, fetchImpl })).rejects.toThrow("stats.fm HTTP 503");
});

test("fetchCatalog keeps images, genres and album artists", async () => {
  const fetchImpl = vi.fn(async (url) => ok({ items: url.includes("/albums/")
    ? [{ id: 7, name: "Girls", image: "g.jpg", artists: [{ id: 1, name: "aespa" }], label: "x", releaseDate: 1719446400000 }, { id: 8, name: "Old", artists: [] }]
    : [{ id: 1, name: "aespa", image: "a.jpg", genres: ["k-pop"], followers: 9 }] }));
  const { albums, artists } = await fetchCatalog([s("x", "2026-01-01T00:00:00.000Z", { albumId: 7, artistIds: [1] })], { fetchImpl });
  // Année de sortie (UTC) de l'album ; null quand stats.fm n'en donne pas.
  expect(albums.get(7)).toEqual({ name: "Girls", image: "g.jpg", artists: [{ id: 1, name: "aespa" }], year: 2024 });
  expect(albums.get(8)).toEqual({ name: "Old", image: "", artists: [], year: null });
  expect(artists.get(1)).toEqual({ name: "aespa", image: "a.jpg", genres: ["k-pop"] });
});

test("fetchNames looks up album and artist names in chunks and indexes them by id", async () => {
  const streams = Array.from({ length: 150 }, (_, i) => s(`x${i}`, "2026-01-01T00:00:00.000Z", { albumId: i, artistIds: [i, 1000] }));
  const fetchImpl = vi.fn(async (url) => {
    const ids = new URL(url).searchParams.get("ids").split(",").map(Number);
    const kind = url.includes("/albums/") ? "album" : "artist";
    return ok({ items: ids.reverse().map((id) => ({ id, name: `${kind}${id}` })) });
  });
  const { albums, artists } = await fetchNames(streams, { chunk: 100, fetchImpl });
  expect(albums.get(149)).toBe("album149");
  expect(artists.get(1000)).toBe("artist1000");
  expect(artists.size).toBe(151);
  expect(fetchImpl.mock.calls.filter(([u]) => u.includes("/albums/list")).length).toBe(2);
  expect(fetchImpl.mock.calls.filter(([u]) => u.includes("/artists/list")).length).toBe(2);
});
