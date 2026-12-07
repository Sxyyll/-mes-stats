import { render, screen, fireEvent, act, within, waitFor } from "@testing-library/react";
import App from "./App.jsx";
import { fetchTop, fetchRecent, fetchClock, fetchGenres, fetchSearch, fetchDetail, fetchRecap, fetchYears, fetchFans } from "./api/stats.js";
import { defaultRecapYear } from "./data/recap.js";

vi.mock("./api/stats.js", () => ({
  fetchTop: vi.fn(), fetchRecent: vi.fn(), fetchClock: vi.fn(), fetchGenres: vi.fn(), fetchSearch: vi.fn(), fetchDetail: vi.fn(), fetchRecap: vi.fn(), fetchYears: vi.fn(), fetchFans: vi.fn(),
}));

const failure = () => Object.assign(new Error("fichier des écoutes injoignable"), { kind: "network" });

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
  [fetchTop, fetchRecent, fetchClock, fetchGenres, fetchSearch, fetchDetail, fetchRecap, fetchYears, fetchFans].forEach((f) => f.mockReset());
  fetchFans.mockResolvedValue(null);
  window.history.replaceState(null, "", "/");
});

test("loads every section for the last 4 weeks by default", async () => {
  defaults();
  render(<App />);
  expect(await screen.findByText("Supernova")).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Période" })).toHaveValue("four_weeks");
  for (const e of ["recordings", "artists", "release-groups"]) expect(fetchTop).toHaveBeenCalledWith(e, "four_weeks", expect.anything());
  expect(fetchClock).toHaveBeenCalledWith("four_weeks", expect.anything());
  expect(fetchGenres).toHaveBeenCalledWith("four_weeks", expect.anything());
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

// Jour local « AAAA-MM-JJ », comme les cases de date.
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

test("choosing dates on the calendar reloads every section for those days", async () => {
  defaults();
  render(<App />);
  await screen.findByText("Supernova");
  expect(screen.queryByLabelText("Du")).toBeNull();
  fireEvent.change(screen.getByRole("combobox", { name: "Période" }), { target: { value: "custom" } });
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 27);
  expect(screen.getByLabelText("Du")).toHaveValue(isoDay(start));
  expect(screen.getByLabelText("Au")).toHaveValue(isoDay(today));
  expect(screen.getByLabelText("Au")).toHaveAttribute("max", isoDay(today));
  fireEvent.change(screen.getByLabelText("Du"), { target: { value: "2025-03-01" } });
  fireEvent.change(screen.getByLabelText("Au"), { target: { value: "2025-04-15" } });
  const days = { from: "2025-03-01", to: "2025-04-15" };
  await screen.findByText("Tes titres les plus écoutés du 1er mars au 15 avril 2025");
  for (const e of ["recordings", "artists", "release-groups"]) expect(fetchTop).toHaveBeenCalledWith(e, days, expect.anything());
  expect(fetchClock).toHaveBeenCalledWith(days, expect.anything());
  expect(fetchGenres).toHaveBeenCalledWith(days, expect.anything());
  expect(fetchRecent).toHaveBeenCalledWith(expect.objectContaining({ range: days }));
  fireEvent.change(screen.getByRole("combobox", { name: "Période" }), { target: { value: "four_weeks" } });
  expect(screen.queryByLabelText("Du")).toBeNull();
  await screen.findByText("Supernova");
});

test("the calendar starts on the day of the first listen", async () => {
  defaults({ tracks: { ...ok([item(1, "Supernova", 42)], 413), firstListen: new Date(2018, 6, 28, 21).getTime() / 1000 } });
  render(<App />);
  await screen.findByText("Supernova");
  fireEvent.change(screen.getByRole("combobox", { name: "Période" }), { target: { value: "custom" } });
  expect(screen.getByLabelText("Du")).toHaveAttribute("min", "2018-07-28");
  await screen.findByText("Supernova");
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

test("a failing section can be retried on its own", async () => {
  defaults();
  fetchGenres.mockRejectedValueOnce(failure());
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

test("an artist's own photo comes before its best album cover", async () => {
  defaults({ artists: ok([item(1, "aespa", 641, null, "https://a/aespa.jpg")], 161) });
  render(<App />);
  await screen.findByText("Armageddon");
  const img = within(section("Top artistes")).getByRole("listitem").querySelector("img");
  expect(img).toHaveAttribute("src", "https://a/aespa.jpg");
});

test("a slow older response never replaces a newer one", async () => {
  defaults();
  let resolveOld;
  fetchTop.mockImplementation((entity, range) => {
    if (entity === "recordings" && range === "four_weeks") return new Promise((r) => { resolveOld = r; });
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

test("the name links to the stats.fm profile and nothing mentions ListenBrainz", async () => {
  defaults();
  render(<App />);
  await screen.findByText("Supernova");
  expect(screen.getByRole("link", { name: "Sayyll" })).toHaveAttribute("href", "https://stats.fm/sayyll");
  expect(document.body.textContent).not.toMatch(/ListenBrainz/);
});

test("the footer gives the day of the latest listen counted", async () => {
  defaults();
  render(<App />);
  expect(await screen.findByText("Dernière écoute prise en compte le 14 novembre")).toBeInTheDocument();
});

test("an empty clock says there is nothing yet instead of drawing empty wedges", async () => {
  defaults();
  fetchClock.mockResolvedValue({ status: "ok", hours: hours(0), total: 0 });
  render(<App />);
  expect(await within(section("Horloge d'écoute")).findByText("Aucune écoute sur cette période.")).toBeInTheDocument();
  expect(screen.queryByRole("img", { name: /Horloge d'écoute/ })).toBeNull();
});

test("when the listens cannot be loaded, each section says so and offers a retry", async () => {
  defaults();
  fetchTop.mockRejectedValue(failure());
  render(<App />);
  const tracks = section("Top titres");
  expect(await within(tracks).findByText("Impossible de charger tes écoutes")).toBeInTheDocument();
  expect(within(tracks).getByRole("button", { name: "Réessayer" })).toBeInTheDocument();
  expect(screen.getByText("k-pop")).toBeInTheDocument();
});

const supernova = { ...item(1, "Supernova", 42), kind: "track", id: 7 };
const supernovaDetail = {
  kind: "track", id: 7, name: "Supernova", artist: "aespa", cover: null, album: null, year: null, from: null, to: null,
  total: 1234, first: 1700000000, last: 1700003600, months: [{ year: 2023, month: 10, count: 2 }], years: [{ year: 2023, count: 2 }],
  inPeriod: 42, rank: 3, distinct: null, days: 2, record: null, streak: null, artistRank: null,
  topTracks: [], topAlbums: [], platforms: [], hours: Array(24).fill(0), recent: [],
};

async function openSupernova() {
  defaults({ tracks: ok([supernova], 413) });
  fetchDetail.mockResolvedValue(supernovaDetail);
  render(<App />);
  fireEvent.click(await within(section("Top titres")).findByRole("button", { name: /Supernova/ }));
  return screen.findByRole("dialog", { name: "Supernova" });
}

test("clicking a top card opens its detail for the chosen period", async () => {
  expect(await openSupernova()).toBeInTheDocument();
  expect(fetchDetail).toHaveBeenCalledWith("track", 7, "four_weeks", expect.anything());
  expect(window.history.state).toMatchObject({ fiche: true });
});

test("the detail follows the chosen dates", async () => {
  defaults({ tracks: ok([supernova], 413) });
  fetchDetail.mockResolvedValue(supernovaDetail);
  render(<App />);
  fireEvent.change(screen.getByRole("combobox", { name: "Période" }), { target: { value: "custom" } });
  fireEvent.change(screen.getByLabelText("Du"), { target: { value: "2025-03-01" } });
  fireEvent.change(screen.getByLabelText("Au"), { target: { value: "2025-04-15" } });
  fireEvent.click(await within(section("Top titres")).findByRole("button", { name: /Supernova/ }));
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  expect(fetchDetail).toHaveBeenCalledWith("track", 7, { from: "2025-03-01", to: "2025-04-15" }, expect.anything());
  expect(await within(dialog).findByText("n°3 de tes titres du 1er mars au 15 avril 2025")).toBeInTheDocument();
  expect(within(dialog).getByRole("button", { name: "Dates choisies" })).toHaveAttribute("aria-pressed", "true");
});

test("the phone back button closes the detail", async () => {
  await openSupernova();
  act(() => {
    window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
  });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("closing with the button goes back in history once", async () => {
  const go = vi.spyOn(window.history, "go").mockImplementation(() => {});
  await openSupernova();
  fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(go).toHaveBeenCalledWith(-1);
  go.mockRestore();
});

// Fiche d'aespa avec Supernova dans ses titres ; la fiche de Supernova ouvre aussi sur son album.
const aespaDetail = {
  ...supernovaDetail, kind: "artist", id: 0, name: "aespa", artist: null, distinct: 1,
  topTracks: [{ kind: "track", id: 7, name: "Supernova", artist: "aespa", cover: null, count: 42, rank: 1 }],
};
function openAespa() {
  defaults();
  fetchDetail.mockImplementation((kind) => Promise.resolve(kind === "artist" ? aespaDetail : supernovaDetail));
  fetchSearch.mockResolvedValue({ tracks: [], artists: [{ kind: "artist", id: 0, name: "aespa", artist: null, count: 115471, cover: null }], albums: [] });
  render(<App />);
  const input = within(screen.getByRole("banner")).getByRole("combobox", { name: "Chercher un titre, un artiste ou un album" });
  fireEvent.change(input, { target: { value: "aesp" } });
  return screen.findByRole("option", { name: /aespa/ }).then((o) => {
    fireEvent.click(o);
    return screen.findByRole("dialog", { name: "aespa" });
  });
}

test("from an artist fiche a track opens on top; back returns to the artist; ✕ closes everything", async () => {
  const go = vi.spyOn(window.history, "go").mockImplementation(() => {});
  const dialog = await openAespa();
  fireEvent.click(within(within(dialog).getByRole("list", { name: "Tes titres les plus écoutés" })).getByRole("button", { name: /Supernova/ }));
  expect(await screen.findByRole("dialog", { name: "Supernova" })).toBeInTheDocument();
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  act(() => {
    window.dispatchEvent(new PopStateEvent("popstate", { state: { fiche: true } }));
  });
  const back = await screen.findByRole("dialog", { name: "aespa" });
  fireEvent.click(within(within(back).getByRole("list", { name: "Tes titres les plus écoutés" })).getByRole("button", { name: /Supernova/ }));
  await screen.findByRole("dialog", { name: "Supernova" });
  fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(go).toHaveBeenCalledWith(-2);
  expect(document.querySelector(".page")).not.toHaveAttribute("inert");
  go.mockRestore();
});

test("the nested fiche keeps the switch choice", async () => {
  const dialog = await openAespa();
  fireEvent.click(within(dialog).getByRole("button", { name: "Depuis toujours" }));
  const list = await within(dialog).findByRole("list", { name: "Tes titres les plus écoutés" });
  fireEvent.click(within(list).getByRole("button", { name: /Supernova/ }));
  await screen.findByRole("dialog", { name: "Supernova" });
  expect(fetchDetail).toHaveBeenLastCalledWith("track", 7, "all_time", expect.anything());
  expect(screen.getByRole("button", { name: "Depuis toujours" })).toHaveAttribute("aria-pressed", "true");
});

test("the switch is named after the period", async () => {
  const dialog = await openSupernova();
  expect(within(within(dialog).getByRole("group", { name: "Période de la fiche" })).getByRole("button", { name: "4 semaines" })).toBeInTheDocument();
});

test("the search box is in the header and opens what it finds", async () => {
  defaults();
  fetchSearch.mockResolvedValue({ tracks: [], artists: [{ kind: "artist", id: 0, name: "aespa", artist: null, count: 115471, cover: null }], albums: [] });
  fetchDetail.mockResolvedValue({ ...supernovaDetail, kind: "artist", id: 0, name: "aespa", artist: null });
  render(<App />);
  const input = within(screen.getByRole("banner")).getByRole("combobox", { name: "Chercher un titre, un artiste ou un album" });
  fireEvent.change(input, { target: { value: "aesp" } });
  fireEvent.click(await screen.findByRole("option", { name: /aespa/ }));
  expect(await screen.findByRole("dialog", { name: "aespa" })).toBeInTheDocument();
  expect(fetchDetail).toHaveBeenCalledWith("artist", 0, "four_weeks", expect.anything());
});

test("while a detail is open, the page behind cannot be reached", async () => {
  const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
  const dialog = await openSupernova();
  const page = document.querySelector(".page");
  expect(page.contains(dialog)).toBe(false);
  expect(page).toHaveAttribute("inert");
  fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
  expect(page).not.toHaveAttribute("inert");
  back.mockRestore();
});

test("the platform menu reloads every section and the details for that platform", async () => {
  defaults({ tracks: ok([supernova], 413) });
  fetchDetail.mockResolvedValue(supernovaDetail);
  render(<App />);
  const menu = screen.getByRole("combobox", { name: "Plateforme" });
  expect(menu).toHaveValue("all");
  expect([...menu.options].map((o) => o.text)).toEqual(["Toutes les plateformes", "Spotify", "Apple Music", "YouTube Music", "YouTube"]);
  fireEvent.change(menu, { target: { value: "s" } });
  await within(section("Top titres")).findByRole("button", { name: /Supernova/ });
  const spotify = expect.objectContaining({ platform: "s" });
  for (const e of ["recordings", "artists", "release-groups"]) expect(fetchTop).toHaveBeenCalledWith(e, "four_weeks", spotify);
  expect(fetchClock).toHaveBeenCalledWith("four_weeks", spotify);
  expect(fetchGenres).toHaveBeenCalledWith("four_weeks", spotify);
  expect(fetchRecent).toHaveBeenCalledWith(spotify);
  fireEvent.click(within(section("Top titres")).getByRole("button", { name: /Supernova/ }));
  const dialog = await screen.findByRole("dialog", { name: "Supernova" });
  expect(fetchDetail).toHaveBeenCalledWith("track", 7, "four_weeks", spotify);
  expect(await within(dialog).findByText("écoutes sur Spotify")).toBeInTheDocument();
});

// Page « Ton récap »
const recapYear = defaultRecapYear();
const aespa = { rank: 1, kind: "artist", id: 0, name: "aespa", artist: null, cover: null, count: 10, before: null };
function recapDefaults() {
  fetchRecap.mockImplementation((year) => Promise.resolve({
    year, partial: true, total: 10, tracks: 1, artists: 1, albums: 1, days: 1, daysInYear: 338, previousYear: year - 1, change: null,
    months: [], tops: { compare: true, artists: [aespa], tracks: [], albums: [] }, genres: [], discoveries: { count: 0, top: [] }, records: null, age: null,
  }));
  fetchYears.mockResolvedValue({ firstYear: 2018, rows: [] });
}
const recapTitle = () => screen.findByRole("heading", { level: 1, name: `Ton récap ${recapYear}` });

test("the recap button opens the recap page, back returns to the stats", async () => {
  defaults();
  recapDefaults();
  render(<App />);
  await screen.findByText("Supernova");
  fireEvent.click(screen.getByRole("button", { name: /Ton récap/ }));
  expect(await recapTitle()).toBeInTheDocument();
  expect(window.location.hash).toBe("#recap");
  expect(screen.queryByRole("heading", { level: 1, name: "Mes stats" })).toBeNull();
  act(() => {
    window.history.replaceState(null, "", "/");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
  expect(await screen.findByRole("heading", { level: 1, name: "Mes stats" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { level: 1, name: `Ton récap ${recapYear}` })).toBeNull();
});

test("opening the site on #recap shows the recap, and ← Mes stats shows the stats", async () => {
  window.history.replaceState(null, "", "/#recap");
  defaults();
  recapDefaults();
  render(<App />);
  expect(await recapTitle()).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "← Mes stats" }));
  expect(await screen.findByRole("heading", { level: 1, name: "Mes stats" })).toBeInTheDocument();
  expect(window.location.hash).toBe("");
});

test("the recap follows the platform menu", async () => {
  defaults();
  recapDefaults();
  render(<App />);
  fireEvent.change(screen.getByRole("combobox", { name: "Plateforme" }), { target: { value: "a" } });
  fireEvent.click(screen.getByRole("button", { name: /Ton récap/ }));
  await recapTitle();
  expect(fetchRecap).toHaveBeenCalledWith(recapYear, expect.objectContaining({ platform: "a" }));
  expect(screen.getByRole("combobox", { name: "Plateforme" })).toHaveValue("a");
});

test("a fiche opened from the recap covers that year, and back closes it on the recap", async () => {
  window.history.replaceState(null, "", "/#recap");
  defaults();
  recapDefaults();
  fetchDetail.mockResolvedValue({ ...supernovaDetail, kind: "artist", id: 0, name: "aespa", artist: null });
  render(<App />);
  await recapTitle();
  fireEvent.click(await screen.findByRole("button", { name: /aespa/ }));
  const dialog = await screen.findByRole("dialog", { name: "aespa" });
  const days = { from: `${recapYear}-01-01`, to: `${recapYear}-12-31` };
  expect(fetchDetail).toHaveBeenCalledWith("artist", 0, days, expect.anything());
  expect(await within(dialog).findByText(`n°3 de tes artistes en ${recapYear}`)).toBeInTheDocument();
  expect(within(dialog).getByRole("button", { name: String(recapYear) })).toHaveAttribute("aria-pressed", "true");
  act(() => {
    window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
  });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByRole("heading", { level: 1, name: `Ton récap ${recapYear}` })).toBeInTheDocument();
});

const fansPart = (items) => ({ at: Date.UTC(2026, 11, 7, 4, 20) / 1000, phrase: "ces 4 dernières semaines", items });
const trevor = { kind: "artist", id: 3, name: "Trevor Jones", sub: "artiste", cover: null, place: 1, size: 1000 };

test("the fans part lists the best places and opens their fiche", async () => {
  defaults();
  fetchFans.mockResolvedValue(fansPart([trevor]));
  fetchDetail.mockResolvedValue(supernovaDetail);
  render(<App />);
  expect(await screen.findByRole("heading", { name: "Toi face aux autres fans" })).toBeInTheDocument();
  const part = section("Toi face aux autres fans");
  expect(within(part).getByText("Tes meilleures places parmi les fans sur stats.fm, ces 4 dernières semaines")).toBeInTheDocument();
  expect(within(part).getByText("n°1")).toBeInTheDocument();
  expect(within(part).getByText("Classements stats.fm du 7 décembre")).toBeInTheDocument();
  fireEvent.click(within(part).getByRole("button", { name: /Trevor Jones/ }));
  await waitFor(() => expect(fetchDetail).toHaveBeenCalledWith("artist", 3, "four_weeks", expect.anything()));
});

test("the fans part follows the period and the platform", async () => {
  defaults();
  render(<App />);
  await screen.findByText("Supernova");
  expect(fetchFans).toHaveBeenCalledWith("four_weeks", expect.objectContaining({ platform: "all" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Période" }), { target: { value: "half_yearly" } });
  await waitFor(() => expect(fetchFans).toHaveBeenCalledWith("half_yearly", expect.objectContaining({ platform: "all" })));
  fireEvent.change(screen.getByRole("combobox", { name: "Plateforme" }), { target: { value: "s" } });
  await waitFor(() => expect(fetchFans).toHaveBeenCalledWith("half_yearly", expect.objectContaining({ platform: "s" })));
});

test("no fans part without places", async () => {
  defaults();
  render(<App />);
  await screen.findByText("Supernova");
  expect(screen.queryByRole("heading", { name: "Toi face aux autres fans" })).toBeNull();
});

test("the fans part says when no place is in the leaderboards", async () => {
  defaults();
  fetchFans.mockResolvedValue(fansPart([]));
  render(<App />);
  expect(await screen.findByText(/^Aucune place parmi les 1.000 premiers fans ces 4 dernières semaines$/)).toBeInTheDocument();
});
