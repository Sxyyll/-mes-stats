import { initials, artistCoverMap } from "./artwork.js";

test("initials takes the first letter of the first two words, uppercased", () => {
  expect(initials("Gracie Abrams")).toBe("GA");
  expect(initials("aespa")).toBe("A");
  expect(initials("salem ilese X LE SSERAFIM")).toBe("SI");
});

test("initials works on Korean and Japanese names and on empty input", () => {
  expect(initials("에스파")).toBe("에");
  expect(initials("  ")).toBe("?");
  expect(initials(undefined)).toBe("?");
});

test("artistCoverMap keeps the best-ranked album cover per artist, case-insensitive", () => {
  const albums = [
    { rank: 1, name: "Whiplash", artist: "aespa", count: 9, cover: null },
    { rank: 2, name: "Armageddon", artist: "aespa", count: 8, cover: "a.jpg" },
    { rank: 3, name: "Drama", artist: "AESPA", count: 7, cover: "d.jpg" },
    { rank: 4, name: "GUTS", artist: "Olivia Rodrigo", count: 5, cover: "g.jpg" },
  ];
  const map = artistCoverMap(albums);
  expect(map.get("aespa")).toBe("a.jpg");
  expect(map.get("olivia rodrigo")).toBe("g.jpg");
  expect(map.size).toBe(2);
});
