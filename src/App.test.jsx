import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import App from "./App.jsx";
import { fetchTop, fetchRecent, LBError } from "./api/listenbrainz.js";

vi.mock("./api/listenbrainz.js", async (orig) => {
  const real = await orig();
  return { ...real, fetchTop: vi.fn(), fetchRecent: vi.fn() };
});

const ok = (items) => ({ status: "ok", lastUpdated: 1700000000, items });
const item = (rank, name, count = 10, artist = "aespa") => ({ rank, name, artist, count, cover: null });

beforeEach(() => {
  fetchTop.mockReset();
  fetchRecent.mockReset();
  fetchRecent.mockResolvedValue([]);
});

test("opens on Titres for this month", async () => {
  fetchTop.mockResolvedValue(ok([item(1, "Supernova", 42)]));
  render(<App />);
  expect(await screen.findByText("Supernova")).toBeInTheDocument();
  expect(fetchTop).toHaveBeenCalledWith("recordings", "this_month", expect.anything());
  expect(screen.getByRole("tab", { name: "Titres" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("button", { name: "Ce mois-ci" })).toHaveAttribute("aria-pressed", "true");
});

test("switching to Artistes and 6 mois fetches artists for half_yearly", async () => {
  fetchTop.mockResolvedValue(ok([item(1, "aespa", 5, null)]));
  render(<App />);
  fireEvent.click(screen.getByRole("tab", { name: "Artistes" }));
  fireEvent.click(screen.getByRole("button", { name: "6 mois" }));
  await waitFor(() => expect(fetchTop).toHaveBeenCalledWith("artists", "half_yearly", expect.anything()));
  expect(fetchTop).toHaveBeenCalledWith("release-groups", "half_yearly", expect.anything());
});

test("pending stats show the computing message", async () => {
  fetchTop.mockResolvedValue({ status: "pending" });
  render(<App />);
  expect(await screen.findByText("Tes stats sont en cours de calcul par ListenBrainz. Après un import, ça peut prendre jusqu'à deux semaines.")).toBeInTheDocument();
});

test("a network error offers a retry that fetches again", async () => {
  fetchTop.mockRejectedValueOnce(new LBError("network")).mockResolvedValue(ok([item(1, "Drama")]));
  render(<App />);
  expect(await screen.findByText("Impossible de joindre ListenBrainz")).toBeInTheDocument();
  const calls = fetchTop.mock.calls.length;
  fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
  expect(await screen.findByText("Drama")).toBeInTheDocument();
  expect(fetchTop.mock.calls.length).toBeGreaterThan(calls);
});

test("an unknown profile says so", async () => {
  fetchTop.mockRejectedValue(new LBError("notfound"));
  render(<App />);
  expect(await screen.findByText("Profil ListenBrainz introuvable : Sayyll")).toBeInTheDocument();
});

test("a slow older response never replaces a newer one", async () => {
  let resolveOld;
  fetchTop.mockImplementationOnce(() => new Promise((r) => { resolveOld = r; }));
  fetchTop.mockResolvedValue(ok([item(1, "Nouveau")]));
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Cette année" }));
  expect(await screen.findByText("Nouveau")).toBeInTheDocument();
  await act(async () => resolveOld(ok([item(1, "Ancien")])));
  expect(screen.queryByText("Ancien")).toBeNull();
  expect(screen.getByText("Nouveau")).toBeInTheDocument();
});

test("long titles keep their full text in the title attribute", async () => {
  const long = "240629 에스파 카리나 솔로무대 - 'UP' 직캠 Aespa Karina FANCAM @2024 aespa LIVE TOUR SYNK : PARALLEL LINE 콘서트 encore";
  fetchTop.mockResolvedValue(ok([item(1, long)]));
  render(<App />);
  const el = await screen.findByText(long);
  expect(el).toHaveAttribute("title", long);
});

test("counts use French singular and plural", async () => {
  fetchTop.mockResolvedValue(ok([item(1, "A", 42), item(2, "B", 1), item(3, "C", 2), item(4, "D", 1234)]));
  render(<App />);
  expect(await screen.findByText("42 écoutes")).toBeInTheDocument();
  expect(screen.getByText("1 écoute")).toBeInTheDocument();
  expect(screen.getByText(/1\s234 écoutes/)).toBeInTheDocument();
});

test("recent listens are listed", async () => {
  fetchTop.mockResolvedValue(ok([]));
  fetchRecent.mockResolvedValue([{ at: Math.floor(Date.now() / 1000) - 300, track: "Whiplash", artist: "aespa", cover: null }]);
  render(<App />);
  expect(await screen.findByText("Whiplash")).toBeInTheDocument();
  expect(screen.getByText("il y a 5 minutes")).toBeInTheDocument();
});

test("an empty period says there is nothing yet", async () => {
  fetchTop.mockResolvedValue(ok([]));
  render(<App />);
  expect(await screen.findByText("Aucune écoute sur cette période.")).toBeInTheDocument();
});

test("Réessayer also reloads recent listens that failed", async () => {
  fetchTop.mockRejectedValueOnce(new LBError("network")).mockResolvedValue(ok([item(1, "Drama")]));
  fetchRecent.mockRejectedValueOnce(new LBError("network")).mockResolvedValue([{ at: Math.floor(Date.now() / 1000) - 60, track: "Whiplash", artist: "aespa", cover: null }]);
  render(<App />);
  expect(await screen.findByText("Écoutes récentes indisponibles pour le moment.")).toBeInTheDocument();
  fireEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
  expect(await screen.findByText("Whiplash")).toBeInTheDocument();
});

test("failed recent listens can be retried on their own", async () => {
  fetchTop.mockResolvedValue(ok([item(1, "Drama")]));
  fetchRecent.mockRejectedValueOnce(new LBError("http")).mockResolvedValue([{ at: Math.floor(Date.now() / 1000) - 60, track: "Whiplash", artist: "aespa", cover: null }]);
  render(<App />);
  expect(await screen.findByText("Écoutes récentes indisponibles pour le moment.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Réessayer les écoutes récentes" }));
  expect(await screen.findByText("Whiplash")).toBeInTheDocument();
  expect(fetchTop).toHaveBeenCalledTimes(1);
});
