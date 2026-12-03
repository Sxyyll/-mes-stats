import { fullDate, dateTime, monthName } from "./format.js";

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
