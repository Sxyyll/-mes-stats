import { fullDate, dateTime, monthName, periodPhrase, ordinal, percentChange, number, ofName } from "./format.js";

const sec = (...args) => new Date(...args).getTime() / 1000; // heure locale

test("fullDate writes the day, month and year in French", () => {
  expect(fullDate(sec(2024, 4, 13, 10))).toBe("13 mai 2024");
});

test("dateTime writes a short date and the time", () => {
  expect(dateTime(sec(2026, 11, 2, 21, 14))).toBe("2 déc. 2026 à 21:14");
  expect(dateTime(sec(2026, 10, 30, 8, 2))).toBe("30 nov. 2026 à 08:02");
});

test("monthName writes the month and year", () => {
  expect(monthName(2024, 4)).toBe("mai 2024");
});

test("periodPhrase says which days were chosen, the year once when it is the same", () => {
  expect(periodPhrase("2025-03-01", "2025-04-15")).toBe("du 1er mars au 15 avril 2025");
  expect(periodPhrase("2025-04-01", "2025-04-15")).toBe("du 1er au 15 avril 2025");
  expect(periodPhrase("2025-03-03", "2025-03-03")).toBe("le 3 mars 2025");
  expect(periodPhrase("2024-12-28", "2025-01-03")).toBe("du 28 décembre 2024 au 3 janvier 2025");
});

test("ordinal writes 1er, 2e… with superscript letters", () => {
  expect(ordinal(1)).toBe("1ᵉʳ");
  expect(ordinal(3)).toBe("3ᵉ");
});

test("percentChange writes a signed percentage", () => {
  expect(percentChange(12)).toBe("+12 %");
  expect(percentChange(-8)).toBe("−8 %");
  expect(percentChange(1234)).toBe(`+${number(1234)} %`);
});

test("ofName elides before a vowel: d'aespa, d'IU, de Steve Jablonsky", () => {
  expect(ofName("aespa")).toBe("d'aespa");
  expect(ofName("IU")).toBe("d'IU");
  expect(ofName("Étienne")).toBe("d'Étienne");
  expect(ofName("Steve Jablonsky")).toBe("de Steve Jablonsky");
  expect(ofName("YENA")).toBe("de YENA");
});
