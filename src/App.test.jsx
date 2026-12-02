import { render, screen, fireEvent, act, within } from "@testing-library/react";
import App from "./App.jsx";
import { fetchTop, fetchRecent, fetchClock, fetchGenres, LBError } from "./api/listenbrainz.js";

vi.mock("./api/listenbrainz.js", async (orig) => {
  const real = await orig();
  return { ...real, fetchTop: vi.fn(), fetchRecent: vi.fn(), fetchClock: vi.fn(), fetchGenres: vi.fn() };
});

const ok = (items, total = items.length) => ({ status: "ok", lastUpdated: 1700000000, total, items });
const item = (rank, name, count = 10, artist = "aespa", cover = null) => ({ rank, name, artist, count, cover });
const hours = (total) => Array.from({ length: 24 }, (_, i) => (i === 0 ? total : 0));

function defaults({ tracks = ok([item(1, "Supernova", 42)], 413), artists = ok([item(1, "aespa", 641, null)], 161), albums = ok([item(1, "Armageddon", 47, "aespa", "https://c/arma.jpg")], 264) } = {}) {
  fetchTop.mockImplementation((entity) => Promise.resolve({ recordings: tracks, artists, "release-groups": albums }[entity]));
  fetchClock.mockResolvedValue({ status: "ok", hours: hours(1257), total: 1257 });
  fetchGenres.mockResolvedValue({ status: "ok", genres: [{ name: "k-pop", count: 900 }, { name: "pop", count: 300 }] });
  fetchRecent.mockResolvedValue([]);
}

const section = (title) => screen.getByRole("heading", { name: title }).closest("section");

beforeEach(() => {
  [fetchTop, fetchRecent, fetchClock, fetchGenres].forEach((f) => f.mockReset());
});

test("loads every section for this month by default", async () => {
  defaults();
  render(<App />);
  expect(await screen.findByText("Supernova")).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Période" })).toHaveValue("this_month");
  for (const e of ["recordings", "artists", "release-groups"]) expect(fetchTop).toHaveBeenCalledWith(e, "this_month", expect.anything());
  expect(fetchClock).toHaveBeenCalledWith("this_month", expect.anything());
  expect(fetchGenres).toHaveBeenCalledWith("this_month", expect.anything());
});

test("changing the period refetches every section for that range", async () => {
  defaults();
  render(<App />);
  fireEvent.change(screen.getByRole("combobox", { name: "Période" }), { target: { value: "half_yearly" } });
  await screen.findByText("Supernova");
  expect(fetchTop).toHaveBeenCalledWith("artists", "half_yearly", expect.anything());
  expect(fetchClock).toHaveBeenCalledWith("half_yearly", expect.anything());
  expect(fetchGenres).toHaveBeenCalledWith("half_yearly", expect.anything());
  expect(screen.getByText("Tes titres les plus écoutés ces 6 derniers mois")).toBeInTheDocument();
});

test("tiles show listens and distinct tracks, artists and albums", async () => {
  defaults();
  render(<App />);
  const tiles = await screen.findByRole("list", { name: "Chiffres" });
  expect(await within(tiles).findByText(/1\s257/)).toBeInTheDocument();
  expect(within(tiles).getByText("écoutes")).toBeInTheDocument();
  expect(within(tiles).getByText("413")).toBeInTheDocument();
  expect(within(tiles).getByText("titres différents")).toBeInTheDocument();
  expect(within(tiles).getByText("161")).toBeInTheDocument();
  expect(within(tiles).getByText("264")).toBeInTheDocument();
});

test("a period with no listens shows zeros, never NaN", async () => {
  defaults({ tracks: ok([], 0), artists: ok([], 0), albums: ok([], 0) });
  fetchClock.mockResolvedValue({ status: "ok", hours: hours(0), total: 0 });
  render(<App />);
  expect((await screen.findAllByText("Aucune écoute sur cette période.")).length).toBeGreaterThan(0);
  expect(screen.queryByText(/NaN/)).toBeNull();
  expect(within(screen.getByRole("list", { name: "Chiffres" })).getAllByText("0").length).toBe(4);
});

test("genres show as chips", async () => {
  defaults();
  render(<App />);
  expect(await screen.findByText("k-pop")).toBeInTheDocument();
  expect(screen.getByText("pop")).toBeInTheDocument();
});

test("the listening clock draws 24 hours", async () => {
  defaults();
  render(<App />);
  const clock = await screen.findByRole("img", { name: /Horloge d'écoute/ });
  expect(clock.querySelectorAll("[data-hour]")).toHaveLength(24);
});

test("a pending section shows its note while the others render", async () => {
  defaults();
  fetchGenres.mockResolvedValue({ status: "pending" });
  render(<App />);
  expect(await screen.findByText("Supernova")).toBeInTheDocument();
  expect(within(section("Top genres")).getByText(/en cours de calcul/)).toBeInTheDocument();
});

test("a failing section can be retried on its own", async () => {
  defaults();
  fetchGenres.mockRejectedValueOnce(new LBError("network"));
  render(<App />);
  const retry = await within(section("Top genres")).findByRole("button", { name: "Réessayer" });
  fireEvent.click(retry);
  expect(await screen.findByText("k-pop")).toBeInTheDocument();
  expect(fetchGenres).toHaveBeenCalledTimes(2);
  expect(fetchTop.mock.calls.filter((c) => c[0] === "recordings")).toHaveLength(1);
});

test("the grid button switches a carousel to show everything", async () => {
  defaults();
  render(<App />);
  await screen.findByText("Supernova");
  const tracks = section("Top titres");
  const btn = within(tracks).getByRole("button", { name: "Tout afficher" });
  expect(btn).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(btn);
  expect(btn).toHaveAttribute("aria-pressed", "true");
  expect(within(tracks).getByRole("list")).toHaveClass("grid");
});

test("artists are illustrated with their best album cover", async () => {
  defaults();
  render(<App />);
  await screen.findByText("Supernova");
  await screen.findByText("Armageddon");
  const img = within(section("Top artistes")).getByRole("listitem").querySelector("img");
  expect(img).toHaveAttribute("src", "https://c/arma.jpg");
});

test("a slow older response never replaces a newer one", async () => {
  defaults();
  let resolveOld;
  fetchTop.mockImplementation((entity, range) => {
    if (entity === "recordings" && range === "this_month") return new Promise((r) => { resolveOld = r; });
    return Promise.resolve(entity === "recordings" ? ok([item(1, "Nouveau")]) : ok([]));
  });
  render(<App />);
  fireEvent.change(screen.getByRole("combobox", { name: "Période" }), { target: { value: "this_year" } });
  expect(await screen.findByText("Nouveau")).toBeInTheDocument();
  await act(async () => resolveOld(ok([item(1, "Ancien")])));
  expect(screen.queryByText("Ancien")).toBeNull();
});

test("long titles keep their full text and counts use French plurals", async () => {
  const long = "240629 에스파 카리나 솔로무대 - 'UP' 직캠 Aespa Karina FANCAM @2024 aespa LIVE TOUR SYNK : PARALLEL LINE";
  defaults({ tracks: ok([item(1, long, 1234), item(2, "B", 1)]) });
  render(<App />);
  expect(await screen.findByTitle(long)).toBeInTheDocument();
  expect(screen.getByText(/1\s234 écoutes/)).toBeInTheDocument();
  expect(screen.getByText(/^1 écoute/)).toBeInTheDocument();
});

test("recent listens are listed", async () => {
  defaults();
  fetchRecent.mockResolvedValue([{ at: Math.floor(Date.now() / 1000) - 300, track: "Whiplash", artist: "aespa", cover: null }]);
  render(<App />);
  expect(await screen.findByText("Whiplash")).toBeInTheDocument();
  expect(screen.getByText("il y a 5 minutes")).toBeInTheDocument();
});

test("an unknown profile shows one clear message", async () => {
  defaults();
  fetchTop.mockRejectedValue(new LBError("notfound"));
  render(<App />);
  expect(await screen.findByText("Profil ListenBrainz introuvable : Sayyll")).toBeInTheDocument();
  expect(screen.getAllByText(/Profil ListenBrainz introuvable/)).toHaveLength(1);
});

test("an empty clock says there is nothing yet instead of drawing empty wedges", async () => {
  defaults();
  fetchClock.mockResolvedValue({ status: "ok", hours: hours(0), total: 0 });
  render(<App />);
  expect(await within(section("Horloge d'écoute")).findByText("Aucune écoute sur cette période.")).toBeInTheDocument();
  expect(screen.queryByRole("img", { name: /Horloge d'écoute/ })).toBeNull();
});

test("a 404 on a secondary section is treated as a retryable error", async () => {
  defaults();
  fetchGenres.mockRejectedValueOnce(new LBError("notfound"));
  render(<App />);
  const genres = section("Top genres");
  expect(await within(genres).findByText("Impossible de joindre ListenBrainz")).toBeInTheDocument();
  expect(within(genres).getByRole("button", { name: "Réessayer" })).toBeInTheDocument();
  expect(screen.queryByText(/Profil ListenBrainz introuvable/)).toBeNull();
});
