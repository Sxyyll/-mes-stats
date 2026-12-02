import { decode, addLive, loadDataset } from "./dataset.js";

const cutoff = 1796000000;
const file = () => ({
  v: 1,
  cutoff,
  artists: [["aespa", "aespa.jpg", ["k-pop"], 1]],
  albums: [["Girls", "g.jpg", 0, 7]],
  tracks: [["Girls", [0], 0, 11], ["Savage", [0], -1, 0]],
  t: [cutoff - 5000, 3000],
  k: [1, 0],
});
const ok = (body) => ({ ok: true, status: 200, json: async () => body });
const iso = (s) => new Date(s * 1000).toISOString();

test("decode turns time gaps back into start times and indexes stats.fm ids", () => {
  const ds = decode(file());
  expect(ds.at).toEqual([cutoff - 5000, cutoff - 2000]);
  expect(ds.track).toEqual([1, 0]);
  expect(ds.tracks[0]).toEqual({ title: "Girls", artists: [0], album: 0 });
  expect(ds.artists[0]).toEqual({ name: "aespa", image: "aespa.jpg", genres: ["k-pop"] });
  expect(ds.albums[0]).toEqual({ name: "Girls", image: "g.jpg", artist: 0 });
  expect(ds.sfTrack.get(11)).toBe(0);
  expect(ds.sfAlbum.get(7)).toBe(0);
  expect(ds.sfArtist.get(1)).toBe(0);
});

test("addLive appends new listens, creating missing tracks, albums and artists, in time order", () => {
  const ds = decode(file());
  const catalog = {
    albums: new Map([[8, { name: "Whiplash", image: "w.jpg", artists: [{ id: 2, name: "WINTER" }] }]]),
    artists: new Map([[2, { name: "WINTER", image: "winter.jpg", genres: ["k-pop"] }]]),
  };
  addLive(ds, [
    { id: "b", endTime: iso(cutoff + 600), playedMs: 100000, trackId: 99, trackName: "Up", albumId: 8, artistIds: [2] },
    { id: "a", endTime: iso(cutoff + 60), playedMs: 2100000, trackId: 11, trackName: "Girls", albumId: 7, artistIds: [1] },
  ], catalog);
  expect(ds.track).toEqual([1, 0, 0, 2]);
  expect(ds.at).toEqual([cutoff - 5000, cutoff - 2040, cutoff - 2000, cutoff + 500]);
  expect(ds.tracks[2]).toEqual({ title: "Up", artists: [1], album: 1 });
  expect(ds.albums[1]).toEqual({ name: "Whiplash", image: "w.jpg", artist: 1 });
  expect(ds.artists[1]).toEqual({ name: "WINTER", image: "winter.jpg", genres: ["k-pop"] });
});

test("loadDataset keeps the file when stats.fm cannot be reached", async () => {
  const fetchImpl = vi.fn(async (url) => {
    if (url === "./data/listens.json") return ok(file());
    throw new TypeError("Failed to fetch");
  });
  const ds = await loadDataset({ fetchImpl });
  expect(ds.track).toHaveLength(2);
});

test("loadDataset adds the listens stats.fm recorded after the cut-off", async () => {
  const fetchImpl = vi.fn(async (url) => {
    if (url === "./data/listens.json") return ok(file());
    if (url.includes("/streams")) return ok({ items: [{ id: "x", endTime: iso(cutoff + 300), playedMs: 60000, trackId: 11, trackName: "Girls", albumId: 7, artistIds: [1] }] });
    throw new Error(`unexpected ${url}`);
  });
  const ds = await loadDataset({ fetchImpl });
  expect(ds.track).toEqual([1, 0, 0]);
  expect(fetchImpl.mock.calls[1][0]).toContain(`after=${cutoff * 1000}`);
  expect(fetchImpl.mock.calls.some(([u]) => u.includes("/list?"))).toBe(false);
});

test("loadDataset fails with kind network when the file is missing", async () => {
  const fetchImpl = vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  await expect(loadDataset({ fetchImpl })).rejects.toMatchObject({ kind: "network" });
});
