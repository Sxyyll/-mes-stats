import { render, screen, fireEvent, within } from "@testing-library/react";
import DetailPanel from "./DetailPanel.jsx";
import { fetchDetail } from "../api/stats.js";

vi.mock("../api/stats.js", () => ({ fetchDetail: vi.fn() }));

const sec = (...args) => new Date(...args).getTime() / 1000;
const now = Math.floor(Date.now() / 1000);
const supernova = {
  kind: "track",
  id: 7,
  name: "Supernova",
  artist: "aespa",
  cover: null,
  total: 1234,
  inPeriod: 36,
  first: sec(2024, 4, 13, 10),
  last: now - 3 * 86400,
  months: [
    { year: 2024, month: 4, count: 120 },
    { year: 2024, month: 5, count: 0 },
    { year: 2024, month: 6, count: 1 },
  ],
  recent: [{ at: sec(2026, 11, 2, 21, 14), track: "Supernova" }],
};

function open(detail = {}, props = {}) {
  fetchDetail.mockResolvedValue({ ...supernova, ...detail });
  const onClose = vi.fn();
  render(<DetailPanel kind="track" id={7} range="four_weeks" phrase="ces 4 dernières semaines" onClose={onClose} {...props} />);
  return onClose;
}

beforeEach(() => {
  fetchDetail.mockReset();
});

test("shows counts, first and last listen", async () => {
  open();
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  expect(fetchDetail).toHaveBeenCalledWith("track", 7, "four_weeks", expect.anything());
  expect(within(dialog).getByText("Titre")).toBeInTheDocument();
  expect(within(dialog).getByText("aespa")).toBeInTheDocument();
  expect(within(dialog).getByText(/^1\s234 écoutes depuis toujours · 36 ces 4 dernières semaines$/)).toBeInTheDocument();
  expect(within(dialog).getByText("Première écoute le 13 mai 2024")).toBeInTheDocument();
  expect(within(dialog).getByText(/^Dernière écoute le .+ \(il y a 3 jours\)$/)).toBeInTheDocument();
});

test("shows 0 for a period without listens", async () => {
  open({ inPeriod: 0 });
  expect(await screen.findByText(/· 0 ces 4 dernières semaines$/)).toBeInTheDocument();
});

test("lists the latest listens, with the track for an artist", async () => {
  const recent = Array.from({ length: 10 }, (_, i) => ({ at: sec(2026, 11, 2, 21, 14) - i * 3600, track: `Titre ${i}` }));
  open({ kind: "artist", name: "aespa", artist: null, recent }, { kind: "artist" });
  const list = await screen.findByRole("list", { name: "Dernières écoutes" });
  const items = within(list).getAllByRole("listitem");
  expect(items).toHaveLength(10);
  expect(items[0]).toHaveTextContent("Titre 0");
  expect(items[0]).toHaveTextContent("2 déc. 2026 à 21:14");
  expect(screen.getByText("Artiste")).toBeInTheDocument();
});

test("a track's latest listens only give the date", async () => {
  open();
  const list = await screen.findByRole("list", { name: "Dernières écoutes" });
  expect(within(list).getByRole("listitem")).toHaveTextContent(/^2 déc\. 2026 à 21:14$/);
});

test("draws one bar per month and names the record month", async () => {
  open();
  const chart = await screen.findByRole("img", { name: "Écoutes par mois, de mai 2024 à juillet 2024" });
  expect(chart.querySelectorAll("[data-month]")).toHaveLength(3);
  expect(screen.getByText("Mois le plus écouté : mai 2024 (120 écoutes)")).toBeInTheDocument();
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

test("closes with the button, Escape and a click outside, not a click inside", async () => {
  const onClose = open();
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

test("with the all-time period the count is not repeated", async () => {
  open({ inPeriod: 1234 }, { range: "all_time", phrase: "depuis toujours" });
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  expect(within(dialog).getByText(/^1\s234 écoutes depuis toujours$/)).toBeInTheDocument();
});

test("says which platform the counts are for", async () => {
  open({}, { platform: "s", platformName: "Spotify" });
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  expect(within(dialog).getByText(/écoutes sur Spotify depuis toujours/)).toBeInTheDocument();
  expect(fetchDetail).toHaveBeenCalledWith("track", 7, "four_weeks", expect.objectContaining({ platform: "s" }));
});
