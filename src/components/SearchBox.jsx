import { useEffect, useId, useRef, useState } from "react";
import { fetchSearch } from "../api/stats.js";
import { listens } from "../lib/format.js";
import Cover from "./Cover.jsx";

const GROUPS = [
  ["tracks", "Titres"],
  ["artists", "Artistes"],
  ["albums", "Albums"],
];

// Loupe : cherche dans les écoutes de la plateforme choisie ; ↑ ↓ choisissent, Entrée ou un clic ouvre la fiche.
export default function SearchBox({ onOpen, platform = "all" }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState({ status: "idle", data: null });
  const [active, setActive] = useState(0);
  const latest = useRef(0);
  const root = useRef(null);

  const options = found.data ? GROUPS.flatMap(([group]) => found.data[group]) : [];
  const hasQuery = query.trim() !== "";
  const showList = open && hasQuery && found.status !== "error" && options.length > 0;

  // Les résultats restent ouverts quand le clavier du téléphone se cache (bouton ✓) ;
  // ils se ferment quand on touche ailleurs sur la page.
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Nouvelle plateforme : mêmes mots, résultats de cette plateforme (la liste reste ouverte ou fermée).
  useEffect(() => {
    if (query.trim()) lookUp(query);
  }, [platform]); // eslint-disable-line react-hooks/exhaustive-deps

  function change(value) {
    setQuery(value);
    setOpen(true);
    lookUp(value);
  }

  function lookUp(value) {
    const n = ++latest.current;
    if (!value.trim()) {
      setFound({ status: "idle", data: null });
      return;
    }
    setFound((f) => ({ ...f, status: "loading" }));
    fetchSearch(value, { platform }).then(
      (data) => {
        if (n !== latest.current) return;
        setFound({ status: "ok", data });
        setActive(0);
      },
      () => {
        if (n === latest.current) setFound({ status: "error", data: null });
      },
    );
  }

  function choose(i) {
    const o = options[i];
    if (!o) return;
    setOpen(false);
    onOpen(o.kind, o.id);
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      change("");
    } else if (showList && e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, options.length - 1));
    } else if (showList && e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (showList && e.key === "Enter") {
      e.preventDefault();
      choose(active);
    }
  }

  let note = null;
  if (open && hasQuery) {
    if (found.status === "error") note = <p className="search-note" role="alert">Impossible de charger tes écoutes</p>;
    else if (!found.data) note = <p className="search-note" role="status">Chargement…</p>;
    else if (!options.length) note = <p className="search-note" role="status">Aucun résultat</p>;
  }

  let index = -1;
  return (
    <div className="search" ref={root}>
      <svg className="search-icon" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        role="combobox"
        aria-label="Chercher un titre, un artiste ou un album"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-activedescendant={showList ? `${id}-${active}` : undefined}
        placeholder="Chercher…"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(e) => change(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={(e) => {
          // Le curseur part vers un autre élément (Tab…) : on ferme. Clavier caché (✓) : on garde.
          if (e.relatedTarget && !root.current.contains(e.relatedTarget)) setOpen(false);
        }}
      />
      {(showList || note) && (
        <div className="search-pop">
          {note}
          {showList && (
            <div role="listbox" id={`${id}-list`} aria-label="Résultats">
              {GROUPS.map(([group, label]) => {
                const hits = found.data[group];
                if (!hits.length) return null;
                return (
                  <div key={group} role="group" aria-labelledby={`${id}-${group}`}>
                    <p className="search-group" id={`${id}-${group}`}>{label}</p>
                    {hits.map((h) => {
                      const i = ++index;
                      return (
                        <div
                          key={`${h.kind}-${h.id}`}
                          id={`${id}-${i}`}
                          role="option"
                          aria-selected={i === active}
                          className="search-option"
                          onMouseDown={(e) => e.preventDefault()}
                          onMouseEnter={() => setActive(i)}
                          onClick={() => choose(i)}
                        >
                          <Cover src={h.cover} name={h.name} size={40} round={h.kind === "artist"} />
                          <span className="row-text">
                            <span className="name">{h.name}</span>
                            <span className="artist">{h.artist ? `${h.artist} · ` : ""}{listens(h.count)}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
