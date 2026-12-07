import { render, screen, fireEvent, within } from "@testing-library/react";
import DetailPanel from "./DetailPanel.jsx";
import { fetchDetail } from "../api/stats.js";
import { number as format } from "../lib/format.js";

vi.mock("../api/stats.js", () => ({ fetchDetail: vi.fn() }));

// Nombre tel qu'affiché, espaces comprises comme Testing Library les lit.
const number = (n) => format(n).replace(/\s/g, " ");
const sec = (...args) => new Date(...args).getTime() / 1000;
const now = Math.floor(Date.now() / 1000);
const hours = Array(24).fill(0);
hours[21] = 36;
const supernova = {
  kind: "track",
  id: 7,
  name: "Supernova",
  artist: "aespa",
  cover: null,
  album: { id: 0, name: "Armageddon" },
  year: 2024,
  from: sec(2026, 10, 6),
  to: null,
  total: 1234,
  first: sec(2024, 4, 13, 10),
  last: now - 3 * 86400,
  months: [
    { year: 2024, month: 4, count: 120 },
    { year: 2024, month: 5, count: 0 },
    { year: 2024, month: 6, count: 1 },
  ],
  years: [{ year: 2024, count: 121 }],
  inPeriod: 36,
  rank: 5,
  distinct: null,
  days: 20,
  record: { at: sec(2026, 10, 20), count: 6 },
  streak: { days: 4, from: sec(2026, 10, 17), to: sec(2026, 10, 20) },
  artistRank: { id: 0, name: "aespa", rank: 2 },
  topTracks: [],
  topAlbums: [],
  platforms: [{ id: "s", count: 18 }, { id: "a", count: 18 }],
  hours,
  recent: [{ at: sec(2026, 11, 2, 21, 14), track: "Supernova" }],
};
const track = (id, name, count, rank, artist = "aespa") => ({ kind: "track", id, name, artist, cover: null, count, rank });
const aespa = {
  ...supernova,
  kind: "artist",
  id: 0,
  name: "aespa",
  artist: null,
  album: null,
  year: null,
  rank: 1,
  distinct: 206,
  artistRank: null,
  days: 963,
  record: { at: sec(2025, 8, 18), count: 1225 },
  streak: { days: 34, from: sec(2025, 7, 1), to: sec(2025, 8, 3) },
  years: [{ year: 2024, count: 1139 }, { year: 2025, count: 92042 }],
  topTracks: [track(5, "Whiplash", 300, 1), track(7, "Supernova", 200, 2), track(9, "Collab", 20, 3, "aespa, nævis")],
  topAlbums: [{ kind: "album", id: 2, name: "Rich Man", artist: "aespa", cover: null, year: 2025, count: 400, rank: 1 }],
};

function open(detail = {}, props = {}) {
  fetchDetail.mockResolvedValue({ ...supernova, ...detail });
  const onClose = vi.fn();
  const onOpen = vi.fn();
  render(
    <DetailPanel kind="track" id={7} range="four_weeks" phrase="ces 4 dernières semaines" label="4 semaines" onClose={onClose} onOpen={onOpen} {...props} />,
  );
  return { onClose, onOpen };
}
const openAespa = (detail = {}, props = {}) => open({ ...aespa, ...detail }, { kind: "artist", id: 0, ...props });

beforeEach(() => {
  fetchDetail.mockReset();
});

test("shows the kind, name, first and last listen", async () => {
  open();
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  expect(fetchDetail).toHaveBeenCalledWith("track", 7, "four_weeks", expect.anything());
  expect(within(dialog).getByText("Titre")).toBeInTheDocument();
  expect(within(dialog).getByText("Première écoute le 13 mai 2024")).toBeInTheDocument();
  expect(within(dialog).getByText(/^Dernière écoute le .+ \(il y a 3 jours\)$/)).toBeInTheDocument();
});

test("the switch opens on the period it came from and keeps the fiche while switching", async () => {
  open();
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  const sw = within(dialog).getByRole("group", { name: "Période de la fiche" });
  expect(within(sw).getByRole("button", { name: "4 semaines" })).toHaveAttribute("aria-pressed", "true");
  expect(within(sw).getByRole("button", { name: "Depuis toujours" })).toHaveAttribute("aria-pressed", "false");
  fetchDetail.mockReturnValue(new Promise(() => {})); // reste en chargement
  fireEvent.click(within(sw).getByRole("button", { name: "Depuis toujours" }));
  expect(fetchDetail).toHaveBeenLastCalledWith("track", 7, "all_time", expect.anything());
  expect(within(sw).getByRole("button", { name: "Depuis toujours" })).toHaveAttribute("aria-pressed", "true");
  expect(within(dialog).getByText("Première écoute le 13 mai 2024")).toBeInTheDocument();
  expect(within(dialog).queryByLabelText("Chargement")).toBeNull();
});

test("switching keeps the same elements on screen, so a touch during the reload is not lost", async () => {
  open();
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  const tiles = within(dialog).getByRole("list", { name: "Chiffres" });
  fetchDetail.mockResolvedValue({ ...supernova, inPeriod: 1234 });
  fireEvent.click(within(dialog).getByRole("button", { name: "Depuis toujours" }));
  expect(tiles.isConnected).toBe(true);
  await within(dialog).findByText(number(1234));
  expect(tiles.isConnected).toBe(true);
});

test("the switch can open on all time, and is absent when the fiche comes from all time", async () => {
  open({}, { allTime: true });
  await screen.findByRole("dialog", { name: "Supernova" });
  expect(fetchDetail).toHaveBeenCalledWith("track", 7, "all_time", expect.anything());
  expect(screen.getByRole("button", { name: "Depuis toujours" })).toHaveAttribute("aria-pressed", "true");
});

test("no switch when the fiche comes from all time", async () => {
  open({}, { range: "all_time", phrase: "depuis toujours", label: "Depuis toujours" });
  await screen.findByRole("dialog", { name: "Supernova" });
  expect(screen.queryByRole("group", { name: "Période de la fiche" })).toBeNull();
});

test("the place and key figures of an artist", async () => {
  openAespa();
  const dialog = await screen.findByRole("dialog", { name: "aespa" });
  expect(within(dialog).getByText("Artiste")).toBeInTheDocument();
  expect(within(dialog).getByText("n°1 de tes artistes ces 4 dernières semaines")).toBeInTheDocument();
  const tiles = within(within(dialog).getByRole("list", { name: "Chiffres" }));
  expect(tiles.getByText("36").nextSibling).toHaveTextContent("écoutes");
  expect(tiles.getByText("206").nextSibling).toHaveTextContent("titres différents");
  expect(tiles.getByText("963").nextSibling).toHaveTextContent("jours d'écoute");
  expect(tiles.getByText(number(1225)).nextSibling).toHaveTextContent("record le 18 septembre 2025");
  expect(tiles.getByText("34").nextSibling).toHaveTextContent("jours d'affilée");
});

test("a track gives its album and its place at its artist", async () => {
  const { onOpen } = open();
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  expect(within(dialog).getByText("n°5 de tes titres ces 4 dernières semaines")).toBeInTheDocument();
  const tiles = within(within(dialog).getByRole("list", { name: "Chiffres" }));
  expect(tiles.getByText("2ᵉ").nextSibling).toHaveTextContent("titre d'aespa");
  fireEvent.click(within(dialog).getByRole("button", { name: "Armageddon · 2024" }));
  expect(onOpen).toHaveBeenCalledWith("album", 0, false);
});

test("an album gives its artist and release year", async () => {
  open({ kind: "album", id: 2, name: "Rich Man", artist: "aespa", album: null, year: 2025, artistRank: null, distinct: 6 }, { kind: "album", id: 2 });
  const dialog = await screen.findByRole("dialog", { name: "Rich Man" });
  expect(within(dialog).getByText("aespa · 2025")).toBeInTheDocument();
  expect(within(dialog).getByText("n°5 de tes albums ces 4 dernières semaines")).toBeInTheDocument();
});

test("top tracks and albums open their fiche", async () => {
  const { onOpen } = openAespa();
  const dialog = await screen.findByRole("dialog", { name: "aespa" });
  const tracks = within(dialog).getByRole("list", { name: "Tes titres les plus écoutés" });
  const rows = within(tracks).getAllByRole("listitem");
  expect(rows).toHaveLength(3);
  expect(rows[0]).toHaveTextContent(/^1W?Whiplash300$/);
  expect(within(rows[2]).getByText("aespa, nævis")).toBeInTheDocument();
  fireEvent.click(within(rows[2]).getByRole("button"));
  expect(onOpen).toHaveBeenCalledWith("track", 9, false);
  const albums = within(dialog).getByRole("list", { name: "Ses albums les plus écoutés" });
  expect(within(albums).getByText("2025")).toBeInTheDocument();
  fireEvent.click(within(albums).getByRole("button", { name: /Rich Man/ }));
  expect(onOpen).toHaveBeenCalledWith("album", 2, false);
});

test("a track has no top lists", async () => {
  open();
  await screen.findByRole("dialog", { name: "Supernova" });
  expect(screen.queryByRole("list", { name: "Tes titres les plus écoutés" })).toBeNull();
  expect(screen.queryByRole("list", { name: "Ses albums les plus écoutés" })).toBeNull();
});

test("draws one bar per month, names the record month and highlights the months of the period", async () => {
  open({ from: sec(2024, 5, 1) });
  const chart = await screen.findByRole("img", { name: "Écoutes par mois, de mai 2024 à juillet 2024" });
  expect(chart.querySelectorAll("[data-month]")).toHaveLength(3);
  expect(chart.querySelectorAll("[data-month].in")).toHaveLength(2);
  expect(screen.getByText("Mois le plus écouté : mai 2024 (120 écoutes)")).toBeInTheDocument();
});

test("all time highlights no month", async () => {
  open({ from: null }, { allTime: true });
  const chart = await screen.findByRole("img", { name: /Écoutes par mois/ });
  expect(chart.querySelectorAll("[data-month].in")).toHaveLength(0);
});

test("hovering or touching a bar names its month", async () => {
  open();
  const chart = await screen.findByRole("img", { name: /Écoutes par mois/ });
  const bars = chart.querySelectorAll("[data-month]");
  fireEvent.mouseEnter(bars[2]);
  expect(screen.getByText("juillet 2024 : 1 écoute")).toBeInTheDocument();
  fireEvent.click(bars[0]);
  expect(screen.getByText("mai 2024 : 120 écoutes")).toBeInTheDocument();
});

test("listens per year", async () => {
  openAespa();
  const years = await screen.findByRole("list", { name: "Écoutes par année" });
  const rows = within(years).getAllByRole("listitem");
  expect(rows).toHaveLength(2);
  expect(rows[1]).toHaveTextContent("2025");
  expect(rows[1]).toHaveTextContent(number(92042));
});

test("platforms only with all platforms", async () => {
  open();
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  const legend = within(within(dialog).getByRole("list", { name: "Plateformes" }));
  expect(legend.getByText("Spotify")).toBeInTheDocument();
  expect(legend.getByText("Apple Music")).toBeInTheDocument();
  expect(legend.getAllByText(/18 · 50 %/)).toHaveLength(2);
});

test("no platform split when one platform is chosen", async () => {
  open({}, { platform: "s", platformName: "Spotify" });
  await screen.findByRole("dialog", { name: "Supernova" });
  expect(screen.queryByRole("list", { name: "Plateformes" })).toBeNull();
});

test("hours need 10 listens in the period", async () => {
  open();
  expect(await screen.findByRole("img", { name: /Horloge d'écoute/ })).toBeInTheDocument();
});

test("no hours under 10 listens", async () => {
  open({ inPeriod: 9 });
  await screen.findByRole("dialog", { name: "Supernova" });
  expect(screen.queryByRole("img", { name: /Horloge d'écoute/ })).toBeNull();
});

test("a period without listens says so and keeps the charts", async () => {
  open({ inPeriod: 0, rank: null, artistRank: null, days: 0, record: null, streak: null, platforms: [] });
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  expect(within(dialog).getByText("Aucune écoute ces 4 dernières semaines")).toBeInTheDocument();
  expect(within(dialog).queryByRole("list", { name: "Chiffres" })).toBeNull();
  expect(within(dialog).queryByRole("list", { name: "Dernières écoutes" })).toBeNull();
  expect(within(dialog).getByRole("img", { name: /Écoutes par mois/ })).toBeInTheDocument();
  expect(within(dialog).getByRole("list", { name: "Écoutes par année" })).toBeInTheDocument();
});

test("lists the latest listens, with the track for an artist", async () => {
  const recent = Array.from({ length: 10 }, (_, i) => ({ at: sec(2026, 11, 2, 21, 14) - i * 3600, track: `Titre ${i}` }));
  openAespa({ recent });
  const list = await screen.findByRole("list", { name: "Dernières écoutes" });
  const items = within(list).getAllByRole("listitem");
  expect(items).toHaveLength(10);
  expect(items[0]).toHaveTextContent("Titre 0");
  expect(items[0]).toHaveTextContent("2 déc. 2026 à 21:14");
});

test("a track's latest listens only give the date", async () => {
  open();
  const list = await screen.findByRole("list", { name: "Dernières écoutes" });
  expect(within(list).getByRole("listitem")).toHaveTextContent(/^2 déc\. 2026 à 21:14$/);
});

test("closes with the button, Escape and a click outside, not a click inside", async () => {
  const { onClose } = open();
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  fireEvent.click(dialog);
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
  fireEvent.keyDown(dialog, { key: "Escape" });
  fireEvent.click(dialog.parentElement);
  expect(onClose).toHaveBeenCalledTimes(3);
});

test("moves focus into the dialog", async () => {
  open();
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  expect(dialog.contains(document.activeElement)).toBe(true);
});

test("says which platform the counts are for", async () => {
  open({}, { platform: "s", platformName: "Spotify" });
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  const tiles = within(within(dialog).getByRole("list", { name: "Chiffres" }));
  expect(tiles.getByText("36").nextSibling).toHaveTextContent("écoutes sur Spotify");
  expect(fetchDetail).toHaveBeenCalledWith("track", 7, "four_weeks", expect.objectContaining({ platform: "s" }));
});

test("a period without listens names the platform", async () => {
  open({ inPeriod: 0, rank: null }, { platform: "s", platformName: "Spotify" });
  expect(await screen.findByText("Aucune écoute sur Spotify ces 4 dernières semaines")).toBeInTheDocument();
});

const fans = { place: 61, size: 1000, mine: 111111, first: 729092, last: 9974, phrase: "depuis toujours" };

test("gives the place among stats.fm fans, with the counts", async () => {
  openAespa({ fans });
  expect(await screen.findByText("n°61 des fans d'aespa sur stats.fm depuis toujours")).toBeInTheDocument();
  expect(screen.getByText(`sur ${number(1000)} classés · tes ${number(111111)} écoutes sur stats.fm · le n°1 : ${number(729092)}`)).toBeInTheDocument();
});

test("a n°1 among the fans says nobody has more", async () => {
  openAespa({ name: "Trevor Jones", fans: { ...fans, place: 1, mine: 4613, first: 4613, phrase: "ces 4 dernières semaines" } });
  expect(await screen.findByText("n°1 des fans de Trevor Jones sur stats.fm ces 4 dernières semaines")).toBeInTheDocument();
  expect(screen.getByText(`sur ${number(1000)} classés · tes ${number(4613)} écoutes sur stats.fm · personne n'en a plus`)).toBeInTheDocument();
});

test("outside the leaderboard gives the count of the last fan", async () => {
  openAespa({ name: "Gracie Abrams", fans: { ...fans, place: 0, mine: 3405, first: 277051, last: 19558 } });
  expect(await screen.findByText(`Pas dans les ${number(1000)} premiers fans sur stats.fm depuis toujours (le dernier en a ${number(19558)})`)).toBeInTheDocument();
});

test("no fans line without a place", async () => {
  openAespa({ fans: null });
  await screen.findByRole("heading", { name: "aespa" });
  expect(screen.queryByText(/des fans|premiers fans/)).toBeNull();
});
