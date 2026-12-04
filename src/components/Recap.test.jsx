import { render, screen, fireEvent, within } from "@testing-library/react";
import Recap from "./Recap.jsx";
import { fetchRecap, fetchYears } from "../api/stats.js";
import { defaultRecapYear } from "../data/recap.js";
import { number as format } from "../lib/format.js";

vi.mock("../api/stats.js", () => ({ fetchRecap: vi.fn(), fetchYears: vi.fn() }));

// Nombre tel qu'affiché, espaces comprises comme Testing Library les lit (espace fine → espace).
const number = (n) => format(n).replace(/\s/g, " ");
const sec = (...args) => new Date(...args).getTime() / 1000;
const year = defaultRecapYear();
const thisYear = new Date().getFullYear();
const artist = (id, name, count, extra = {}) => ({ kind: "artist", id, name, artist: null, cover: null, count, ...extra });
const track = (id, name, count, extra = {}) => ({ kind: "track", id, name, artist: "aespa", cover: null, count, ...extra });

const sample = (y) => ({
  year: y,
  partial: true,
  total: 39857,
  tracks: 2650,
  artists: 1990,
  albums: 1500,
  days: 328,
  daysInYear: 338,
  previousYear: y - 1,
  change: 12,
  months: [
    { month: 0, count: 3210, artist: artist(0, "aespa", 2000), track: track(5, "Whiplash", 300) },
    { month: 1, count: 0, artist: null, track: null },
    { month: 2, count: 900, artist: artist(7, "Steve Jablonsky", 400), track: { ...track(8, "Arrival to Earth", 120), artist: "Steve Jablonsky" } },
  ],
  tops: {
    compare: true,
    artists: [
      { rank: 1, ...artist(0, "aespa", 18727), before: 1, isNew: false, discovered: sec(2021, 2, 12) },
      { rank: 2, ...artist(3, "Gracie Abrams", 5059), before: null, isNew: true },
      { rank: 3, ...artist(4, "WINTER", 809), before: 2, isNew: false },
      { rank: 4, ...artist(10, "Red Velvet", 700), before: null, isNew: false },
      { rank: 5, ...artist(11, "NMIXX", 650), before: 154, isNew: false },
    ],
    tracks: [{ rank: 1, ...track(6, "LEMONADE", 3505), before: 7, isNew: false, discovered: sec(2026, 0, 9) }],
    albums: [{ rank: 1, kind: "album", id: 2, name: "Rich Man", artist: "aespa", cover: null, count: 4000, before: 3, isNew: false, discovered: sec(2025, 8, 5) }],
  },
  genres: [{ name: "k-pop", count: 900 }],
  discoveries: { count: 1228, top: [artist(9, "Anderson .Paak", 300)] },
  records: {
    day: { at: sec(y, 8, 19), count: 1573 },
    month: { month: 0, count: 3210 },
    streak: { artist: artist(0, "aespa", 18727), days: 47, from: sec(y, 0, 1), to: sec(y, 1, 16) },
  },
  age: { average: 1.8, era: [2022, 2026], fresh: 42, oldest: { name: "Palette", artist: "IU", year: 2017, cover: null }, counted: 30000 },
});
const rows = Array.from({ length: thisYear - 2017 }, (_, i) => {
  const y = thisYear - i;
  return y === 2019
    ? { year: y, total: 0, partial: false, artist: null, track: null }
    : { year: y, total: 1000 * (i + 1), partial: y === thisYear, artist: artist(0, "aespa", 10), track: track(5, `Hit ${y}`, 5) };
});

function show(recap = {}, props = {}) {
  fetchRecap.mockImplementation((y) => Promise.resolve({ ...sample(y), ...recap }));
  fetchYears.mockResolvedValue({ firstYear: 2018, rows });
  const handlers = { onBack: vi.fn(), onPlatform: vi.fn(), onOpen: vi.fn() };
  render(<Recap platform="all" platformName={null} {...handlers} {...props} />);
  return handlers;
}
const part = (title) => screen.getByRole("heading", { name: title }).closest("section");

beforeEach(() => {
  fetchRecap.mockReset();
  fetchYears.mockReset();
});

test("shows the year in numbers with the comparison", async () => {
  show();
  expect(await screen.findByText(number(39857))).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1, name: `Ton récap ${year}` })).toBeInTheDocument();
  expect(screen.getByText(/jusqu'à aujourd'hui/)).toBeInTheDocument();
  expect(fetchRecap).toHaveBeenCalledWith(year, expect.objectContaining({ platform: "all" }));
  expect(screen.getByText("328")).toBeInTheDocument();
  expect(screen.getByText("jours d'écoute sur 338")).toBeInTheDocument();
  expect(screen.getByText(new RegExp(`\\+12 % par rapport à ${year - 1}`))).toBeInTheDocument();
});

test("no change says as much as last year, and no listens last year says nothing", async () => {
  show({ change: 0 });
  expect(await screen.findByText(new RegExp(`autant qu'en ${year - 1}`))).toBeInTheDocument();
});

test("without listens the year before there is no comparison", async () => {
  show({ change: null });
  await screen.findByText(number(39857));
  expect(screen.queryByText(/par rapport à/)).toBeNull();
});

test("month by month with each month's number one", async () => {
  show();
  await screen.findByText(number(39857));
  const months = within(part("Mois par mois"));
  const january = months.getByText("janvier").closest("li");
  expect(within(january).getByText("aespa")).toBeInTheDocument();
  expect(within(january).getByText("♪ Whiplash")).toBeInTheDocument();
  expect(within(january).getByText(`${number(2000)} écoutes`)).toBeInTheDocument();
  expect(within(months.getByText("février").closest("li")).getByText("—")).toBeInTheDocument();
  // Le titre affiché est celui de l'artiste n°1, avec les écoutes de l'artiste ce mois-là.
  const march = within(months.getByText("mars").closest("li"));
  expect(march.getByText("Steve Jablonsky")).toBeInTheDocument();
  expect(march.getByText("400 écoutes")).toBeInTheDocument();
  expect(march.getByText("♪ Arrival to Earth")).toBeInTheDocument();
});

test("tops show last year's place and open the fiche for that year", async () => {
  const { onOpen } = show();
  await screen.findByText(number(39857));
  const tops = within(part("Tes tops"));
  expect(tops.getByText(`2ᵉ en ${year - 1}`)).toBeInTheDocument();
  expect(tops.getByText(`7ᵉ en ${year - 1}`)).toBeInTheDocument();
  expect(tops.getByText(`= 1ᵉʳ en ${year - 1}`)).toBeInTheDocument();
  expect(tops.getByText(`154ᵉ en ${year - 1}`)).toBeInTheDocument();
  // « nouveau » : écouté pour la première fois ; « de retour » : déjà écouté, mais pas l'an dernier.
  expect(within(tops.getByRole("button", { name: /Gracie Abrams/ })).getByText("nouveau")).toBeInTheDocument();
  expect(within(tops.getByRole("button", { name: /Red Velvet/ })).getByText("de retour")).toBeInTheDocument();
  expect(tops.getAllByText("nouveau")).toHaveLength(1);
  expect(tops.getByText("découvert le 12 mars 2021")).toBeInTheDocument();
  fireEvent.click(tops.getByRole("button", { name: /Gracie Abrams/ }));
  expect(onOpen).toHaveBeenCalledWith("artist", 3, year);
});

test("the first year shows no places", async () => {
  const s = sample(year);
  show({ tops: { ...s.tops, compare: false } });
  await screen.findByText(number(39857));
  expect(screen.queryByText("nouveau")).toBeNull();
  expect(screen.queryByText("de retour")).toBeNull();
  expect(screen.queryByText(/^= /)).toBeNull();
});

test("discoveries, records and the age of the music", async () => {
  show();
  await screen.findByText(number(39857));
  expect(screen.getByText("Ta plus belle découverte")).toBeInTheDocument();
  expect(screen.getByText("Anderson .Paak")).toBeInTheDocument();
  expect(screen.getByText("47 jours d'affilée avec aespa")).toBeInTheDocument();
  expect(screen.getByText("Ta musique a en moyenne 1,8 an")).toBeInTheDocument();
  expect(screen.getByText("Ton époque : 2022 – 2026")).toBeInTheDocument();
  expect(screen.getByText("Sorties de l'année : 42 % de tes écoutes")).toBeInTheDocument();
});

test("the age part is hidden without enough dated listens", async () => {
  show({ age: null });
  await screen.findByText(number(39857));
  expect(screen.queryByText(/Ta musique a en moyenne/)).toBeNull();
});

test("choosing a year, or touching it in Tes années, loads that year", async () => {
  show();
  await screen.findByText(number(39857));
  const menu = screen.getByRole("combobox", { name: "Année" });
  await within(menu).findByRole("option", { name: "2018" });
  expect(within(menu).getAllByRole("option").map((o) => o.textContent)).toEqual(rows.map((r) => String(r.year)));
  fireEvent.change(menu, { target: { value: "2024" } });
  expect(fetchRecap).toHaveBeenLastCalledWith(2024, expect.anything());
  expect(await screen.findByRole("heading", { level: 1, name: "Ton récap 2024" })).toBeInTheDocument();

  const years = within(part("Tes années"));
  expect(years.getByRole("button", { name: new RegExp(`^${thisYear}`) })).toHaveTextContent("en cours");
  expect(years.getByRole("button", { name: /^2025/ })).toHaveTextContent("aespa10 écoutes♪ Hit 2025");
  fireEvent.click(years.getByRole("button", { name: /^2021/ }));
  expect(fetchRecap).toHaveBeenLastCalledWith(2021, expect.anything());
  expect(await screen.findByRole("heading", { level: 1, name: "Ton récap 2021" })).toBeInTheDocument();
});

test("an empty year says so but keeps Tes années", async () => {
  show({ total: 0 }, { platform: "a", platformName: "Apple Music" });
  expect(await screen.findByText(`Aucune écoute sur Apple Music en ${year}`)).toBeInTheDocument();
  expect(await screen.findByRole("heading", { name: "Tes années" })).toBeInTheDocument();
  expect(fetchRecap).toHaveBeenCalledWith(year, expect.objectContaining({ platform: "a" }));
});

test("a failed load offers to retry", async () => {
  fetchRecap.mockRejectedValueOnce(Object.assign(new Error("x"), { kind: "network" })).mockImplementation((y) => Promise.resolve(sample(y)));
  fetchYears.mockResolvedValue({ firstYear: 2018, rows });
  render(<Recap platform="all" platformName={null} onBack={vi.fn()} onPlatform={vi.fn()} onOpen={vi.fn()} />);
  fireEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
  expect(await screen.findByText(number(39857))).toBeInTheDocument();
});

test("← Mes stats goes back and the platform menu changes the platform", async () => {
  const { onBack, onPlatform } = show();
  await screen.findByText(number(39857));
  fireEvent.click(screen.getByRole("button", { name: "← Mes stats" }));
  expect(onBack).toHaveBeenCalled();
  fireEvent.change(screen.getByRole("combobox", { name: "Plateforme" }), { target: { value: "a" } });
  expect(onPlatform).toHaveBeenCalledWith("a");
});
