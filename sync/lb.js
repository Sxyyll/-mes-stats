// Lecture et envoi d'écoutes ListenBrainz (côté robot, avec la clé de l'utilisateur).
export const LB_API = "https://api.listenbrainz.org/1";
export const SUBMISSION_CLIENT = "mes-stats sync";

async function check(res, what) {
  if (res.status === 401) throw new Error(`ListenBrainz HTTP 401 : clé ListenBrainz refusée (${what})`);
  if (!res.ok) throw new Error(`ListenBrainz HTTP ${res.status} (${what})`);
  return res;
}

// Écoutes déjà dans ListenBrainz depuis minTs (secondes), de la plus récente à la plus ancienne.
// Même principe de pages que pour stats.fm : on repart de la plus ancienne + 1, puis on dédoublonne.
export async function fetchListens({ user, minTs, now = Math.floor(Date.now() / 1000), fetchImpl = fetch }) {
  const seen = new Set();
  const out = [];
  let maxTs = now + 1;
  for (;;) {
    const url = `${LB_API}/user/${encodeURIComponent(user)}/listens?count=1000&max_ts=${maxTs}`;
    const res = await check(await fetchImpl(url), "lecture des écoutes");
    const listens = ((await res.json()).payload || {}).listens || [];
    let fresh = 0;
    let oldest = Infinity;
    for (const l of listens) {
      oldest = Math.min(oldest, l.listened_at);
      const key = `${l.listened_at}|${l.recording_msid}`;
      if (seen.has(key) || l.listened_at < minTs) continue;
      seen.add(key);
      fresh++;
      const m = l.track_metadata || {};
      const info = m.additional_info || {};
      const client = info.original_submission_client ?? info.submission_client ?? "";
      out.push({ listenedAt: l.listened_at, artist: m.artist_name, title: m.track_name, client });
    }
    if (!listens.length || fresh === 0 || oldest < minTs) return out;
    maxTs = oldest + 1;
  }
}

function toPayload(l) {
  const track_metadata = { artist_name: l.artist, track_name: l.title };
  if (l.album) track_metadata.release_name = l.album;
  track_metadata.additional_info = {
    submission_client: SUBMISSION_CLIENT,
    duration_ms: l.durationMs,
    statsfm_stream_id: l.streamId,
  };
  return { listened_at: l.listenedAt, track_metadata };
}

// Envoie les écoutes par paquets ; renvoie le nombre envoyé.
export async function submitListens({ token, listens, fetchImpl = fetch, batch = 500 }) {
  for (let i = 0; i < listens.length; i += batch) {
    const res = await fetchImpl(`${LB_API}/submit-listens`, {
      method: "POST",
      headers: { Authorization: `Token ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ listen_type: "import", payload: listens.slice(i, i + batch).map(toPayload) }),
    });
    await check(res, "envoi des écoutes");
  }
  return listens.length;
}
