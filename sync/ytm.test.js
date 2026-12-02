// @vitest-environment node
import { ytmFromListens, YTM_CLIENT } from "./ytm.js";

test("keeps only YouTube Music listens, oldest first", () => {
  const listens = [
    { listenedAt: 30, artist: "aespa", title: "Drama", client: YTM_CLIENT },
    { listenedAt: 20, artist: "Ado", title: "Show", client: "stats.fm" },
    { listenedAt: 10, artist: "aespa", title: "Savage", client: YTM_CLIENT },
  ];
  expect(ytmFromListens(listens)).toEqual([
    [10, "aespa", "Savage"],
    [30, "aespa", "Drama"],
  ]);
});
