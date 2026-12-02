import fx from "./fixtures.js";

// Remplace fetch par des réponses locales : sert seulement à tester l'affichage sans internet.
export function installMockFetch() {
  const now = Math.floor(Date.now() / 1000);
  window.fetch = async (url) => {
    const u = String(url);
    let payload;
    if (u.includes("/listens")) payload = { listens: fx.listens.map((l, i) => ({ ...l, listened_at: now - 200 - i * 210 })) };
    else if (u.includes("/daily-activity")) {
      const shape = [3, 1, 0, 0, 0, 0, 1, 4, 9, 6, 5, 7, 11, 8, 6, 9, 14, 18, 22, 25, 28, 31, 26, 12];
      payload = { daily_activity: { Monday: shape.map((n, hour) => ({ hour, listen_count: n * 6 })) } };
    } else if (u.includes("/genre-activity")) {
      const g = ["k-pop", "pop", "j-pop", "dance-pop", "k-ballad", "r&b", "alternative", "electropop", "soundtrack", "indie pop", "art pop", "j-rock"];
      payload = { genre_activity: g.map((genre, i) => ({ genre, hour: 12, listen_count: 900 - i * 70 })) };
    } else {
      const key = u.includes("/recordings") ? "recordings" : u.includes("/artists") ? "artists" : "release_groups";
      const totals = { recordings: 413, artists: 161, release_groups: 264 };
      payload = { [key]: fx[key], [`total_${key.replace(/s$/, "")}_count`]: totals[key], last_updated: now - 3600 };
    }
    return { status: 200, ok: true, json: async () => ({ payload }) };
  };
}
