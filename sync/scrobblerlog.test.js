// @vitest-environment node
import { toScrobblerLog } from "./scrobblerlog.js";

const listen = (listenedAt, title = "Girls") => ({
  listenedAt, artists: ["aespa"], artist: "aespa", title, album: "Girls", durationMs: 270570, streamId: "s",
});

test("starts with the Audioscrobbler header", () => {
  expect(toScrobblerLog([])).toBe("#AUDIOSCROBBLER/1.1\n#TZ/UTC\n#CLIENT/stats.fm\n");
});

test("writes one quoted, tab-separated line per listen (duration in seconds)", () => {
  const lines = toScrobblerLog([listen(1796245000)]).split("\n");
  expect(lines[3]).toBe('"aespa"\t"Girls"\t"Girls"\t""\t"271"\t"L"\t"1796245000"\t""');
  expect(lines[4]).toBe("");
});

test("sorts listens by time", () => {
  const text = toScrobblerLog([listen(20, "B"), listen(10, "A")]);
  const titles = text.trim().split("\n").slice(3).map((l) => l.split("\t")[2]);
  expect(titles).toEqual(['"A"', '"B"']);
});

test("tabs and line breaks become spaces, quotes are doubled", () => {
  const line = toScrobblerLog([listen(1, 'a\tb\nc "d"')]).split("\n")[3];
  expect(line.split("\t")[2]).toBe('"a b c ""d"""');
});
