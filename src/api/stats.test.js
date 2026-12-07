// Le site lit le fichier des écoutes une seule fois, puis calcule chaque section.
const file = {
  v: 2,
  cutoff: 1796000000,
  artists: [["aespa", "aespa.jpg", ["k-pop"], 1], ["WINTER", "", ["k-pop"], 2]],
  albums: [["Whiplash", "w.jpg", 0, 7]],
  tracks: [["Whiplash", [0], 0, 11], ["Spark", [1], -1, 12]],
  t: [1795000000, 600, 600],
  k: [0, 1, 0],
  p: "sya", // Whiplash sur Spotify, Spark sur YouTube Music, Whiplash sur Apple Music
};
const ok = (body) => ({ ok: true, status: 200, json: async () => body });

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

function serve(listensFile = () => ok(file)) {
  const fetch = vi.fn(async (url) => (url === "./data/listens.json" ? listensFile() : ok({ items: [] })));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

test("fetchTop ranks artists from the listens file, with their photo", async () => {
  serve();
  const { fetchTop } = await import("./stats.js");
  const res = await fetchTop("artists", "all_time", { signal: new AbortController().signal });
  expect(res.items).toEqual([
    { rank: 1, kind: "artist", id: 0, name: "aespa", artist: null, count: 2, cover: "aespa.jpg" },
    { rank: 2, kind: "artist", id: 1, name: "WINTER", artist: null, count: 1, cover: null },
  ]);
  expect(res.total).toBe(2);
});

test("every section reads the same file, downloaded once", async () => {
  const fetch = serve();
  const { fetchTop, fetchClock, fetchGenres, fetchRecent } = await import("./stats.js");
  const [albums, clock, genres, recent] = await Promise.all([
    fetchTop("release-groups", "all_time"),
    fetchClock("all_time"),
    fetchGenres("all_time"),
    fetchRecent(),
  ]);
  expect(albums.items).toEqual([{ rank: 1, kind: "album", id: 0, name: "Whiplash", artist: "aespa", count: 2, cover: "w.jpg" }]);
  expect(clock.total).toBe(3);
  expect(genres.genres).toEqual([{ name: "k-pop", count: 3 }]);
  expect(recent[0]).toMatchObject({ at: 1795001200, track: "Whiplash", artist: "aespa" });
  expect(fetch.mock.calls.filter(([u]) => u === "./data/listens.json")).toHaveLength(1);
});

test("periods are counted from their start", async () => {
  serve();
  const { fetchClock } = await import("./stats.js");
  // Les écoutes du fichier datent de novembre 2026 : en juin 2027, « cette année » n'en contient aucune.
  const res = await fetchClock("this_year", { now: new Date(2027, 5, 1) });
  expect(res.total).toBe(0);
});

test("a missing listens file rejects with kind network, and the next try downloads it again", async () => {
  let fail = true;
  const fetch = serve(() => (fail ? { ok: false, status: 404, json: async () => ({}) } : ok(file)));
  const { fetchTop } = await import("./stats.js");
  await expect(fetchTop("recordings", "all_time")).rejects.toMatchObject({ kind: "network" });
  fail = false;
  await expect(fetchTop("recordings", "all_time")).resolves.toMatchObject({ total: 2 });
  expect(fetch.mock.calls.filter(([u]) => u === "./data/listens.json")).toHaveLength(2);
});

test("search and details read the same file", async () => {
  serve();
  const { fetchSearch, fetchDetail } = await import("./stats.js");
  expect((await fetchSearch("whip")).tracks[0]).toMatchObject({ kind: "track", id: 0, name: "Whiplash", count: 2 });
  expect(await fetchDetail("artist", 0, "all_time")).toMatchObject({ name: "aespa", total: 2, inPeriod: 2, last: 1795001200 });
});

test("every section can be limited to one platform", async () => {
  serve();
  const { fetchTop, fetchClock, fetchRecent, fetchSearch, fetchDetail } = await import("./stats.js");
  expect((await fetchClock("all_time", { platform: "s" })).total).toBe(1);
  expect((await fetchTop("artists", "all_time", { platform: "y" })).items.map((i) => i.name)).toEqual(["WINTER"]);
  expect((await fetchSearch("whip", { platform: "a" })).tracks[0].count).toBe(1);
  expect((await fetchDetail("artist", 0, "all_time", { platform: "s" })).total).toBe(1);
  expect((await fetchRecent({ platform: "y" }))[0].track).toBe("Spark");
  // Sans plateforme : tout.
  expect((await fetchClock("all_time")).total).toBe(3);
});

test("sections can count the listens of chosen days only", async () => {
  serve();
  const { fetchTop, fetchRecent } = await import("./stats.js");
  // Les trois écoutes du fichier sont du 18 novembre 2026.
  expect((await fetchTop("recordings", { from: "2026-11-18", to: "2026-11-18" })).items[0].count).toBe(2);
  expect((await fetchTop("recordings", { from: "2026-11-01", to: "2026-11-17" })).items).toEqual([]);
  expect(await fetchRecent({ range: { from: "2026-11-01", to: "2026-11-17" } })).toEqual([]);
  expect(await fetchRecent({ range: "four_weeks" })).toHaveLength(3);
});

test("fetchRecap computes a year for one platform", async () => {
  serve();
  const { fetchRecap } = await import("./stats.js");
  const res = await fetchRecap(2026, { platform: "y", now: new Date(2026, 11, 4) });
  expect(res).toMatchObject({ year: 2026, total: 1 });
  expect(res.tops.artists[0].name).toBe("WINTER");
});

test("fetchYears lists the years of all platforms", async () => {
  serve();
  const { fetchYears } = await import("./stats.js");
  const { rows } = await fetchYears({ now: new Date(2026, 11, 4) });
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ year: 2026, total: 3, artist: { name: "aespa" }, track: { name: "Whiplash" } });
});

const fansFile = { v: 1, at: "2026-12-07T04:20:00.000Z", ranges: { lifetime: { artists: [[1, 61, 1000, 111111, 729092, 9974], [2, 1, 1000, 40, 40, 2]], tracks: [], albums: [[7, 5, 1000, 7106, 56673, 78]] } } };
function serveFans(fansResponse = () => ok(fansFile)) {
  const fetch = vi.fn(async (url) => (url === "./data/listens.json" ? ok(file) : url === "./data/fans.json" ? fansResponse() : ok({ items: [] })));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

test("fetchDetail adds the place among stats.fm fans, only with every platform", async () => {
  serveFans();
  const { fetchDetail } = await import("./stats.js");
  expect((await fetchDetail("artist", 0, "all_time")).fans).toEqual({ place: 61, size: 1000, mine: 111111, first: 729092, last: 9974, phrase: "depuis toujours" });
  expect((await fetchDetail("artist", 0, "all_time", { platform: "all" })).fans.place).toBe(61);
  expect((await fetchDetail("artist", 0, "all_time", { platform: "s" })).fans).toBeNull();
  expect((await fetchDetail("track", 1, "all_time")).fans).toBeNull();
});

test("fetchDetail still works when the fans file cannot be read", async () => {
  serveFans(() => ({ ok: false, status: 500, json: async () => ({}) }));
  const { fetchDetail } = await import("./stats.js");
  const res = await fetchDetail("artist", 0, "all_time");
  expect(res).toMatchObject({ name: "aespa", total: 2 });
  expect(res.fans).toBeNull();
});

test("fetchDetail still works when the fans file is unreachable", async () => {
  serveFans(() => Promise.reject(new TypeError("Failed to fetch")));
  const { fetchDetail } = await import("./stats.js");
  expect((await fetchDetail("artist", 0, "all_time")).fans).toBeNull();
});

test("fetchFans lists the best places with names, kinds and covers", async () => {
  serveFans();
  const { fetchFans } = await import("./stats.js");
  const res = await fetchFans("this_week", { platform: "all" });
  expect(res.at).toBe(Date.parse("2026-12-07T04:20:00.000Z") / 1000);
  expect(res.phrase).toBe("depuis toujours");
  expect(res.items).toEqual([
    { kind: "artist", id: 1, name: "WINTER", sub: "artiste", cover: null, place: 1, size: 1000 },
    { kind: "album", id: 0, name: "Whiplash", sub: "album · aespa", cover: "w.jpg", place: 5, size: 1000 },
    { kind: "artist", id: 0, name: "aespa", sub: "artiste", cover: "aespa.jpg", place: 61, size: 1000 },
  ]);
  expect(await fetchFans("all_time", { platform: "y" })).toBeNull();
});

test("fetchFans gives nothing without a fans file", async () => {
  serve();
  const { fetchFans } = await import("./stats.js");
  expect(await fetchFans("all_time")).toBeNull();
});
