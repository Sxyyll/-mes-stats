// @vitest-environment node
import { ytmFromListens, appendNewer, ytmFileText, YTM_CLIENT } from "./ytm.js";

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

test("appendNewer keeps the frozen history and adds only later listens, in order", () => {
  const frozen = [[100, "aespa", "Drama"], [200, "aespa", "Supernova"]];
  const takeout = [
    { listenedAt: 150, artist: "aespa", title: "Spicy" }, // déjà couvert par l'historique figé : ignoré
    { listenedAt: 200, artist: "aespa", title: "Supernova" }, // même instant que la dernière : ignorée
    { listenedAt: 400, artist: "Gracie Abrams", title: "Risk" },
    { listenedAt: 300, artist: "aespa", title: "LEMONADE" },
  ];
  expect(appendNewer(frozen, takeout)).toEqual({
    listens: [[100, "aespa", "Drama"], [200, "aespa", "Supernova"], [300, "aespa", "LEMONADE"], [400, "Gracie Abrams", "Risk"]],
    added: 2,
  });
  expect(frozen).toHaveLength(2);
});

test("the frozen history file keeps one listen per line", () => {
  const listens = [[100, "aespa", "Drama"], [300, "Gracie Abrams", "That’s So True"]];
  const text = ytmFileText(listens);
  expect(text).toBe('{"listens":[\n[100,"aespa","Drama"],\n[300,"Gracie Abrams","That’s So True"]\n]}\n');
  expect(JSON.parse(text).listens).toEqual(listens);
});
