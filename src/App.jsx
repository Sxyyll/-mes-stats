import { useEffect, useState } from "react";
import { LB_USER, RANGES, DEFAULT_RANGE, TABS } from "./config.js";
import { fetchTop, fetchRecent } from "./api/listenbrainz.js";
import { artistCoverMap } from "./lib/artwork.js";
import { day } from "./lib/format.js";
import TopList from "./components/TopList.jsx";
import RecentList from "./components/RecentList.jsx";
import StatusMessage from "./components/StatusMessage.jsx";

export default function App() {
  const [tab, setTab] = useState("recordings");
  const [range, setRange] = useState(DEFAULT_RANGE);
  const [attempt, setAttempt] = useState(0);
  const [top, setTop] = useState({ state: "loading" });
  const [coverMap, setCoverMap] = useState(null);
  const [recent, setRecent] = useState({ listens: null, error: false });
  const [recentAttempt, setRecentAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setTop({ state: "loading" });
    setCoverMap(null);
    fetchTop(tab, range, { signal: ctrl.signal })
      .then((res) => {
        if (ctrl.signal.aborted) return;
        if (res.status === "pending") setTop({ state: "pending" });
        else setTop({ state: res.items.length ? "ok" : "empty", items: res.items, lastUpdated: res.lastUpdated });
      })
      .catch((e) => {
        if (ctrl.signal.aborted || e.name === "AbortError") return;
        setTop({ state: e.kind || "http" });
      });
    if (tab === "artists") {
      fetchTop("release-groups", range, { signal: ctrl.signal })
        .then((res) => !ctrl.signal.aborted && res.status === "ok" && setCoverMap(artistCoverMap(res.items)))
        .catch(() => {});
    }
    return () => ctrl.abort();
  }, [tab, range, attempt]);

  useEffect(() => {
    const ctrl = new AbortController();
    setRecent({ listens: null, error: false });
    fetchRecent({ signal: ctrl.signal })
      .then((listens) => !ctrl.signal.aborted && setRecent({ listens, error: false }))
      .catch((e) => !ctrl.signal.aborted && e.name !== "AbortError" && setRecent({ listens: null, error: true }));
    return () => ctrl.abort();
  }, [attempt, recentAttempt]);

  return (
    <div className="page">
      <header className="head">
        <h1>Mes stats</h1>
        <p className="sub">
          <a href={`https://listenbrainz.org/user/${encodeURIComponent(LB_USER)}/`}>{LB_USER}</a>
          <span> · YouTube Music, Spotify et Apple Music</span>
        </p>
      </header>

      <div className="layout">
        <main className="main">
          <div className="tabs" role="tablist" aria-label="Classement">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="tab" onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="chips scroll" aria-label="Période">
            {RANGES.map((r) => (
              <button key={r.id} type="button" aria-pressed={range === r.id} className="chip" onClick={() => setRange(r.id)}>
                {r.label}
              </button>
            ))}
          </div>

          <section className="board" aria-live="polite">
            {top.state === "loading" && <div className="skeleton" aria-label="Chargement" />}
            {top.state === "ok" && <TopList items={top.items} tab={tab} coverMap={coverMap} />}
            {!["loading", "ok"].includes(top.state) && <StatusMessage kind={top.state} onRetry={() => setAttempt((n) => n + 1)} />}
            {top.state === "ok" && top.lastUpdated && <p className="muted updated">Classement calculé le {day(top.lastUpdated)}</p>}
          </section>
        </main>

        <aside className="side">
          <h2>Écoutes récentes</h2>
          <RecentList listens={recent.listens} error={recent.error} onRetry={() => setRecentAttempt((n) => n + 1)} />
        </aside>
      </div>
    </div>
  );
}
