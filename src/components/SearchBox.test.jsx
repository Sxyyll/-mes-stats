import { render, screen, fireEvent, within, act } from "@testing-library/react";
import SearchBox from "./SearchBox.jsx";
import { fetchSearch } from "../api/stats.js";

vi.mock("../api/stats.js", () => ({ fetchSearch: vi.fn() }));

const hit = (kind, id, name, count, artist = null) => ({ kind, id, name, artist, count, cover: null });
const results = {
  tracks: [hit("track", 3, "Supernova", 1858, "aespa"), hit("track", 9, "Supernova (Grimes Remix)", 32, "aespa")],
  artists: [],
  albums: [hit("album", 4, "Supernova", 1858, "aespa")],
};
const none = { tracks: [], artists: [], albums: [] };

function setup() {
  const onOpen = vi.fn();
  render(<SearchBox onOpen={onOpen} />);
  return { onOpen, input: screen.getByRole("combobox", { name: "Chercher un titre, un artiste ou un album" }) };
}
const type = (input, value) => fireEvent.change(input, { target: { value } });

beforeEach(() => {
  fetchSearch.mockReset();
});

test("typing shows titles, artists and albums with their listens", async () => {
  fetchSearch.mockResolvedValue(results);
  const { input } = setup();
  type(input, "super");
  const list = await screen.findByRole("listbox");
  expect(fetchSearch).toHaveBeenLastCalledWith("super", { platform: "all" });
  expect(within(list).getByRole("group", { name: "Titres" })).toBeInTheDocument();
  expect(within(list).queryByRole("group", { name: "Artistes" })).toBeNull();
  expect(within(list).getByRole("group", { name: "Albums" })).toBeInTheDocument();
  const options = within(list).getAllByRole("option");
  expect(options).toHaveLength(3);
  expect(options[0]).toHaveTextContent("Supernova");
  expect(options[0]).toHaveTextContent("aespa");
  expect(options[0]).toHaveTextContent(/1\s858 écoutes/);
  expect(input).toHaveAttribute("aria-expanded", "true");
});

test("Enter opens the highlighted result and arrows move it", async () => {
  fetchSearch.mockResolvedValue(results);
  const { input, onOpen } = setup();
  type(input, "super");
  const options = await screen.findAllByRole("option");
  expect(options[0]).toHaveAttribute("aria-selected", "true");
  expect(input).toHaveAttribute("aria-activedescendant", options[0].id);
  for (const key of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp"]) fireEvent.keyDown(input, { key });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onOpen).toHaveBeenCalledWith("track", 9);
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(input).toHaveValue("super");
});

test("clicking a result opens it", async () => {
  fetchSearch.mockResolvedValue(results);
  const { input, onOpen } = setup();
  type(input, "super");
  fireEvent.click((await screen.findAllByRole("option"))[2]);
  expect(onOpen).toHaveBeenCalledWith("album", 4);
});

test("says when nothing matches", async () => {
  fetchSearch.mockResolvedValue(none);
  const { input } = setup();
  type(input, "zzzz");
  expect(await screen.findByText("Aucun résultat")).toBeInTheDocument();
  expect(input).toHaveAttribute("aria-expanded", "false");
});

test("Escape clears the search, and an empty search asks nothing", async () => {
  fetchSearch.mockResolvedValue(results);
  const { input } = setup();
  type(input, "super");
  await screen.findByRole("listbox");
  fireEvent.keyDown(input, { key: "Escape" });
  expect(input).toHaveValue("");
  expect(screen.queryByRole("listbox")).toBeNull();
  type(input, "   ");
  expect(fetchSearch).toHaveBeenCalledTimes(1);
});

test("an older answer never replaces the latest one", async () => {
  const pending = {};
  fetchSearch.mockImplementation((q) => new Promise((resolve) => { pending[q] = resolve; }));
  const { input } = setup();
  type(input, "s");
  type(input, "su");
  await act(async () => pending.su({ ...none, tracks: [hit("track", 1, "Nouveau", 5)] }));
  await act(async () => pending.s({ ...none, tracks: [hit("track", 2, "Ancien", 9)] }));
  expect(screen.getByText("Nouveau")).toBeInTheDocument();
  expect(screen.queryByText("Ancien")).toBeNull();
});

test("shows loading then an error message", async () => {
  let fail;
  fetchSearch.mockImplementation(() => new Promise((_, reject) => { fail = reject; }));
  const { input } = setup();
  type(input, "s");
  expect(await screen.findByText("Chargement…")).toBeInTheDocument();
  await act(async () => fail(Object.assign(new Error("fichier des écoutes injoignable"), { kind: "network" })));
  expect(screen.getByText("Impossible de charger tes écoutes")).toBeInTheDocument();
});

test("hiding the phone keyboard keeps the results open", async () => {
  fetchSearch.mockResolvedValue(results);
  const { input } = setup();
  type(input, "super");
  await screen.findByRole("listbox");
  fireEvent.blur(input); // le bouton ✓ de l'iPhone retire le curseur sans rien toucher d'autre
  expect(screen.getByRole("listbox")).toBeInTheDocument();
});

test("touching elsewhere on the page closes the results, touching them does not", async () => {
  fetchSearch.mockResolvedValue(results);
  const { input } = setup();
  type(input, "super");
  fireEvent.pointerDown(await screen.findByRole("option", { name: /Grimes/ }));
  expect(screen.getByRole("listbox")).toBeInTheDocument();
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("moving the focus to something else closes the results", async () => {
  fetchSearch.mockResolvedValue(results);
  render(<button type="button">Ailleurs</button>);
  const { input } = setup();
  type(input, "super");
  await screen.findByRole("listbox");
  fireEvent.blur(input, { relatedTarget: screen.getByRole("button", { name: "Ailleurs" }) });
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("searches on the chosen platform and searches again when it changes", async () => {
  fetchSearch.mockResolvedValueOnce(results).mockResolvedValueOnce({ ...none, artists: [hit("artist", 1, "aespa", 12)] });
  const onOpen = vi.fn();
  const { rerender } = render(<SearchBox onOpen={onOpen} platform="s" />);
  expect(fetchSearch).not.toHaveBeenCalled();
  type(screen.getByRole("combobox", { name: "Chercher un titre, un artiste ou un album" }), "ae");
  await screen.findByRole("option", { name: /Supernova \(Grimes Remix\)/ });
  expect(fetchSearch).toHaveBeenLastCalledWith("ae", { platform: "s" });
  rerender(<SearchBox onOpen={onOpen} platform="a" />);
  expect(await screen.findByRole("option", { name: /aespa/ })).toBeInTheDocument();
  expect(fetchSearch).toHaveBeenLastCalledWith("ae", { platform: "a" });
  expect(screen.queryByRole("option", { name: /Supernova/ })).toBeNull();
});

test("a new platform does not open results that were closed", async () => {
  fetchSearch.mockResolvedValue(results);
  const onOpen = vi.fn();
  const { rerender } = render(<SearchBox onOpen={onOpen} platform="s" />);
  type(screen.getByRole("combobox", { name: "Chercher un titre, un artiste ou un album" }), "super");
  await screen.findByRole("listbox");
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("listbox")).toBeNull();
  rerender(<SearchBox onOpen={onOpen} platform="y" />);
  await act(async () => {});
  expect(fetchSearch).toHaveBeenLastCalledWith("super", { platform: "y" });
  expect(screen.queryByRole("listbox")).toBeNull();
});
