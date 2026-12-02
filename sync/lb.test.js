// @vitest-environment node
import { fetchListens, submitListens } from "./lb.js";

const ok = (body) => ({ ok: true, status: 200, json: async () => body });
const lbListen = (at, msid, title = "T") => ({
  listened_at: at, recording_msid: msid, track_metadata: { artist_name: "A", track_name: title },
});

test("fetchListens pages backwards and stops below minTs", async () => {
  const fetchImpl = vi.fn()
    .mockResolvedValueOnce(ok({ payload: { listens: [lbListen(300, "m3"), lbListen(200, "m2")] } }))
    .mockResolvedValueOnce(ok({ payload: { listens: [lbListen(200, "m2"), lbListen(100, "m1"), lbListen(50, "m0")] } }));
  const res = await fetchListens({ user: "Sayyll", minTs: 100, now: 400, fetchImpl });
  expect(res).toEqual([
    { listenedAt: 300, artist: "A", title: "T", client: "" },
    { listenedAt: 200, artist: "A", title: "T", client: "" },
    { listenedAt: 100, artist: "A", title: "T", client: "" },
  ]);
  expect(fetchImpl.mock.calls[0][0]).toBe("https://api.listenbrainz.org/1/user/Sayyll/listens?count=1000&max_ts=401");
  expect(fetchImpl.mock.calls[1][0]).toBe("https://api.listenbrainz.org/1/user/Sayyll/listens?count=1000&max_ts=201");
  expect(fetchImpl).toHaveBeenCalledTimes(2);
});

test("fetchListens tells which client first submitted each listen", async () => {
  const withInfo = (at, info) => ({ ...lbListen(at, `m${at}`), track_metadata: { artist_name: "A", track_name: "T", additional_info: info } });
  const fetchImpl = vi.fn().mockResolvedValueOnce(ok({ payload: { listens: [
    withInfo(30, { original_submission_client: "YouTube Music (Google Takeout)", submission_client: "Audioscrobbler Archive Importer" }),
    withInfo(20, { submission_client: "BrainzPlayer" }),
  ] } })).mockResolvedValueOnce(ok({ payload: { listens: [] } }));
  const res = await fetchListens({ user: "Sayyll", minTs: 0, now: 40, fetchImpl });
  expect(res.map((l) => l.client)).toEqual(["YouTube Music (Google Takeout)", "BrainzPlayer"]);
});

test("fetchListens stops on an empty page", async () => {
  const fetchImpl = vi.fn().mockResolvedValueOnce(ok({ payload: { listens: [] } }));
  expect(await fetchListens({ user: "Sayyll", minTs: 0, now: 10, fetchImpl })).toEqual([]);
});

const listen = (i) => ({
  listenedAt: 1000 + i, artists: ["aespa"], artist: "aespa", title: "Girls", album: i ? "Girls" : "", durationMs: 270570, streamId: `s${i}`,
});

test("submitListens posts batches of 500 with the token and the robot's tags", async () => {
  const fetchImpl = vi.fn().mockResolvedValue(ok({ status: "ok" }));
  const sent = await submitListens({ token: "abc", listens: Array.from({ length: 1200 }, (_, i) => listen(i)), fetchImpl });
  expect(sent).toBe(1200);
  expect(fetchImpl).toHaveBeenCalledTimes(3);
  const [url, init] = fetchImpl.mock.calls[0];
  expect(url).toBe("https://api.listenbrainz.org/1/submit-listens");
  expect(init.method).toBe("POST");
  expect(init.headers.Authorization).toBe("Token abc");
  const body = JSON.parse(init.body);
  expect(body.listen_type).toBe("import");
  expect(body.payload).toHaveLength(500);
  expect(body.payload[0]).toEqual({
    listened_at: 1000,
    track_metadata: {
      artist_name: "aespa",
      track_name: "Girls",
      additional_info: { submission_client: "mes-stats sync", duration_ms: 270570, statsfm_stream_id: "s0" },
    },
  });
  expect(body.payload[1].track_metadata.release_name).toBe("Girls");
});

test("submitListens sends nothing for an empty list", async () => {
  const fetchImpl = vi.fn();
  expect(await submitListens({ token: "abc", listens: [], fetchImpl })).toBe(0);
  expect(fetchImpl).not.toHaveBeenCalled();
});

test("submitListens explains a refused token", async () => {
  const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
  await expect(submitListens({ token: "bad", listens: [listen(1)], fetchImpl })).rejects.toThrow("clé ListenBrainz refusée");
});
