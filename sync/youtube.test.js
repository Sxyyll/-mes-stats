// @vitest-environment node
import { catalogOf, youtubeListens, appendYoutube } from "./youtube.js";

const start = Date.parse("2026-11-01T20:00:00Z");
// Une vidéo regardée à la minute m (export Google Takeout).
const watched = (m, title, channel, header = "YouTube") => ({
  header,
  title: `Vous avez regardé ${title}`,
  subtitles: [{ name: channel }],
  time: new Date(start + m * 60000).toISOString(),
});
const at = (m) => (start + m * 60000) / 1000;

// aespa (Whiplash, Drama), LE SSERAFIM (HOT) et KARINA (sa version de Whiplash) écoutés 10 fois ; Nobody seulement 9.
const listensFile = {
  v: 2,
  artists: [["aespa", "", [], 1], ["LE SSERAFIM", "", [], 2], ["Nobody", "", [], 3], ["KARINA", "", [], 4]],
  albums: [],
  tracks: [["Whiplash", [0], -1, 0], ["Drama", [0], -1, 0], ["HOT", [1], -1, 0], ["Rare", [2], -1, 0], ["Whiplash", [3], -1, 0]],
  t: [],
  k: [...Array(5).fill(0), ...Array(5).fill(1), ...Array(10).fill(2), ...Array(9).fill(3), ...Array(10).fill(4)],
  p: "",
};
const catalog = catalogOf(listensFile);
const sort = (items) => youtubeListens(items, catalog);

test("catalogOf keeps the artists played at least 10 times, with their tracks", () => {
  expect(catalog.artists.get("aespa").name).toBe("aespa");
  expect(catalog.artists.get("aespa").tracks.get("whiplash")).toBe("Whiplash");
  expect(catalog.artists.get("le sserafim").tracks.get("hot")).toBe("HOT");
  expect(catalog.artists.has("nobody")).toBe(false);
});

test("a fancam with the song in quotes is a listen", () => {
  expect(sort([watched(0, "241025 에스파 카리나 'Whiplash' 직캠", "RARP")])).toEqual([[at(0), "aespa", "Whiplash", "f", "RARP"]]);
});

test("a Korean group or member name is enough to find the artist", () => {
  expect(sort([watched(0, "250530 르세라핌 김채원 'HOT' 직캠", "M2")])).toEqual([[at(0), "LE SSERAFIM", "HOT", "f", "M2"]]);
});

test("a music video from a label channel is a listen, its behind the scenes is not", () => {
  const items = [watched(0, "aespa 에스파 'Drama' MV", "SMTOWN"), watched(10, "aespa 에스파 'Drama' MV Behind the scenes", "SMTOWN")];
  expect(sort(items)).toEqual([[at(0), "aespa", "Drama", "c", "SMTOWN"]]);
});

test("the artist named first in the title wins over a member named after", () => {
  expect(sort([watched(0, "aespa KARINA 에스파 카리나 'Whiplash' MV", "aespa")])).toEqual([[at(0), "aespa", "Whiplash", "c", "aespa"]]);
});

test("a music show stage is a listen, its song found by name in the title", () => {
  expect(sort([watched(0, "[Music Bank] aespa - Whiplash | KBS WORLD TV 241025", "KBS Kpop")])).toEqual([[at(0), "aespa", "Whiplash", "e", "KBS Kpop"]]);
});

test("a Topic channel video is the song itself", () => {
  expect(sort([watched(0, "Supernova", "aespa - Topic")])).toEqual([[at(0), "aespa", "Supernova", "t", "aespa - Topic"]]);
});

test("shorts, covers, Fancam Bot, videos left within 30 s and YouTube Music are not listens", () => {
  const items = [
    watched(0, "에스파 윈터 'Drama' 직캠 #shorts", "RARP"),
    watched(10, "에스파 카리나 'Whiplash' 직캠 (cover)", "RARP"),
    watched(20, "에스파 카리나 'Whiplash' 직캠", "Fancam Bot"),
    watched(30, "에스파 카리나 'Drama' 직캠", "RARP"), // quittée : la suivante commence 10 s après
    watched(30 + 10 / 60, "Whiplash", "aespa", "YouTube Music"),
    watched(40, "에스파 지젤 'Drama' 직캠", "RARP"),
    watched(50, "Minecraft let's play", "Some Gamer"),
  ];
  // L'export Google liste les vidéos de la plus récente à la plus ancienne.
  expect(sort(items.reverse())).toEqual([[at(40), "aespa", "Drama", "f", "RARP"]]);
});

test("appendYoutube adds only the listens newer than the last one kept", () => {
  const frozen = [[100, "aespa", "Drama", "f", "RARP"], [200, "aespa", "Whiplash", "c", "SMTOWN"]];
  const fresh = [[200, "aespa", "Whiplash", "c", "SMTOWN"], [300, "LE SSERAFIM", "HOT", "e", "M2"]];
  expect(appendYoutube(frozen, fresh)).toEqual({ listens: [...frozen, [300, "LE SSERAFIM", "HOT", "e", "M2"]], added: 1 });
  expect(appendYoutube([], fresh).added).toBe(2);
});

test("listen times are whole seconds", () => {
  const item = { ...watched(0, "에스파 카리나 'Whiplash' 직캠", "RARP"), time: "2026-12-02T20:31:56.785Z" };
  expect(sort([item])[0][0]).toBe(Date.parse("2026-12-02T20:31:56Z") / 1000);
});
