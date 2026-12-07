// @vitest-environment node
import { placeOf, collectFans, runFans } from "./fans.js";
import { SITE_URL } from "./config.js";

const API = "https://api.stats.fm/api/v1";
const ok = (body) => ({ ok: true, status: 200, json: async () => body });
const fail = (status) => ({ ok: false, status, json: async () => ({ status }) });
const fan = (position, streams, customId) => ({ position, streams, user: { customId } });
const board = { items: [fan(1, 900, "x"), fan(2, 500, "sayyll"), fan(3, 10, "y")] };
const NOW = Date.UTC(2026, 11, 7, 4, 20);

// Réponses selon l'adresse ; les adresses absentes répondent 404.
function api(routes) {
  return vi.fn(async (url) => {
    const r = routes[url];
    if (r instanceof Error) throw r;
    if (typeof r === "function") return r();
    return r ?? fail(404);
  });
}
const tops = {
  [`${API}/users/sayyll/top/artists?range=lifetime&limit=1`]: ok({ items: [{ position: 1, streams: 111, artist: { id: 7 } }] }),
  [`${API}/users/sayyll/top/tracks?range=lifetime&limit=1`]: ok({ items: [{ position: 1, streams: 5, track: { id: 9 } }] }),
};
const limits = { lifetime: { artists: 1, tracks: 1, albums: 0 } };
const run = (fetchImpl, extra = {}) => collectFans({ user: "sayyll", token: "K", fetchImpl, now: NOW, pause: 0, limits, ...extra });

test("placeOf finds the user, the size and the first and last counts", () => {
  expect(placeOf(board.items, "sayyll")).toEqual({ place: 2, size: 3, first: 900, last: 10 });
  expect(placeOf(board.items, "zz").place).toBe(0);
  expect(placeOf([], "sayyll")).toEqual({ place: 0, size: 0, first: 0, last: 0 });
});

test("collectFans reads Sayyll's top then each leaderboard with the key, per range", async () => {
  const fetchImpl = api({
    ...tops,
    [`${API}/artists/7/top/listeners?range=lifetime`]: ok(board),
    [`${API}/tracks/9/top/listeners?range=lifetime`]: ok({ items: [fan(1, 900, "x"), fan(2, 400, "z"), fan(3, 10, "y")] }),
  });
  const res = await run(fetchImpl);
  expect(res.status).toBe("ok");
  expect(res.count).toBe(2);
  expect(res.file).toEqual({
    v: 1,
    at: new Date(NOW).toISOString(),
    ranges: { lifetime: { artists: [[7, 2, 3, 111, 900, 10]], tracks: [[9, 0, 3, 5, 900, 10]], albums: [] } },
  });
  const call = fetchImpl.mock.calls.find(([url]) => url === `${API}/artists/7/top/listeners?range=lifetime`);
  expect(call[1].headers.Authorization).toBe("Bearer K");
});

test("collectFans without a key keeps the previous file", async () => {
  const fetchImpl = api({});
  const previous = { v: 1, at: "2026-12-06T04:20:00.000Z", ranges: {} };
  const res = await run(fetchImpl, { token: "", previous });
  expect(res).toEqual({ status: "no-key", file: previous, count: 0 });
  expect(fetchImpl).not.toHaveBeenCalled();
});

test("collectFans keeps the previous file when the key is refused", async () => {
  const previous = { v: 1, at: "2026-12-06T04:20:00.000Z", ranges: {} };
  const routes = { ...tops, [`${API}/artists/7/top/listeners?range=lifetime`]: fail(401) };
  expect(await run(api(routes), { previous })).toEqual({ status: "refused", file: previous, count: 0 });
  expect((await run(api({ ...tops, [`${API}/artists/7/top/listeners?range=lifetime`]: fail(403) }))).file).toBeNull();
});

test("collectFans retries a failing leaderboard once, then uses yesterday's row", async () => {
  const fetchImpl = api({
    ...tops,
    [`${API}/artists/7/top/listeners?range=lifetime`]: () => fail(503),
    [`${API}/tracks/9/top/listeners?range=lifetime`]: new Error("socket hang up"),
  });
  const previous = { v: 1, at: "x", ranges: { lifetime: { artists: [[7, 4, 1000, 100, 800, 9]], tracks: [[9, 1, 20, 5, 5, 1]], albums: [] } } };
  const res = await run(fetchImpl, { previous });
  expect(res.status).toBe("ok");
  expect(res.file.ranges.lifetime.artists).toEqual([[7, 4, 1000, 100, 800, 9]]);
  expect(res.file.ranges.lifetime.tracks).toEqual([[9, 1, 20, 5, 5, 1]]);
  expect(fetchImpl.mock.calls.filter(([url]) => url.includes("/artists/7/"))).toHaveLength(2);
});

test("collectFans drops a failing item when yesterday has no row for it, even if previous lacks the range", async () => {
  const fetchImpl = api({ ...tops, [`${API}/artists/7/top/listeners?range=lifetime`]: ok(board) });
  const res = await run(fetchImpl, { previous: { v: 1, at: "x", ranges: {} } });
  expect(res.file.ranges.lifetime.artists).toEqual([[7, 2, 3, 111, 900, 10]]);
  expect(res.file.ranges.lifetime.tracks).toEqual([]);
});

const SITE = `${SITE_URL}data/fans.json`;
const lines = (log) => log.mock.calls.map((args) => args.join(" "));

test("runFans fetches yesterday's file from the site and logs a summary without the key", async () => {
  const previous = { v: 1, at: "2026-12-06T04:20:00.000Z", ranges: {} };
  const fetchImpl = vi.fn(async (url) => (url === SITE ? ok(previous) : fail(401)));
  const log = vi.fn();
  expect(await runFans({ token: "SECRET-KEY", fetchImpl, log, now: NOW })).toEqual(previous);
  expect(lines(log).some((l) => l.includes("clé stats.fm à renouveler"))).toBe(true);
  expect(lines(log).some((l) => l.includes("SECRET-KEY"))).toBe(false);
});

test("runFans never throws: no previous file online and stats.fm down → null", async () => {
  const fetchImpl = vi.fn(async (url) => {
    if (url === SITE) return fail(404);
    throw new Error("getaddrinfo ENOTFOUND api.stats.fm");
  });
  const log = vi.fn();
  expect(await runFans({ token: "K", fetchImpl, log, now: NOW })).toBeNull();
});

test("runFans logs how many leaderboards and places were read", async () => {
  const fetchImpl = api({
    ...tops,
    [`${API}/artists/7/top/listeners?range=lifetime`]: ok(board),
    [`${API}/tracks/9/top/listeners?range=lifetime`]: ok(board),
  });
  const log = vi.fn();
  const file = await runFans({ token: "K", fetchImpl, log, now: NOW, limits, pause: 0 });
  expect(file.ranges.lifetime.artists).toEqual([[7, 2, 3, 111, 900, 10]]);
  expect(lines(log).some((l) => l.includes("fans : 2 classements"))).toBe(true);
});
