import fx from "./fixtures.js";

// Remplace fetch par des réponses locales : sert seulement à tester l'affichage sans internet.
export function installMockFetch() {
  const now = Math.floor(Date.now() / 1000);
  window.fetch = async (url) => {
    const u = String(url);
    let payload;
    if (u.includes("/listens")) payload = { listens: fx.listens.map((l, i) => ({ ...l, listened_at: now - 200 - i * 210 })) };
    else {
      const key = u.includes("/recordings") ? "recordings" : u.includes("/artists") ? "artists" : "release_groups";
      payload = { [key]: fx[key], last_updated: now - 3600 };
    }
    return { status: 200, ok: true, json: async () => ({ payload }) };
  };
}
