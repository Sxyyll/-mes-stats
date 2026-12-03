import { useRef, useState } from "react";
import Section, { SectionBody } from "./Section.jsx";
import Cover from "./Cover.jsx";
import { listens } from "../lib/format.js";

// Artistes : leur photo stats.fm, sinon la pochette de leur album le mieux classé.
function coverFor(it, round, coverMap) {
  if (it.cover || !round) return it.cover || null;
  return (coverMap && coverMap.get(String(it.name).toLowerCase())) || null;
}

// onOpen(kind, id) : ouvre la fiche de la carte choisie.
export default function Carousel({ title, subtitle, stat, round = false, coverMap, onOpen }) {
  const [grid, setGrid] = useState(false);
  const row = useRef(null);
  const scroll = (dir) => {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 160), behavior: "smooth" });
  };
  const ready = stat.state === "ok" && stat.data.items.length > 0;
  const actions = ready && (
    <>
      <button type="button" className="icon-btn" aria-label="Tout afficher" aria-pressed={grid} onClick={() => setGrid((g) => !g)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
      </button>
      {!grid && (
        <>
          <button type="button" className="icon-btn" aria-label="Précédent" onClick={() => scroll(-1)}>‹</button>
          <button type="button" className="icon-btn" aria-label="Suivant" onClick={() => scroll(1)}>›</button>
        </>
      )}
    </>
  );

  return (
    <Section title={title} subtitle={subtitle} actions={actions}>
      <SectionBody stat={stat} isEmpty={(d) => !d.items.length} skeletonHeight={230}>
        {(d) => (
          <ul ref={row} className={`cards${grid ? " grid" : ""}${round ? " round" : ""}`}>
            {d.items.map((it) => (
              <li key={it.rank} className="card">
                <button type="button" className="card-btn" onClick={() => onOpen && onOpen(it.kind, it.id)}>
                  <Cover src={coverFor(it, round, coverMap)} name={it.name} size={150} round={round} />
                  <span className="card-title">
                    <span className="card-rank">{it.rank}.</span> <span className="card-name" title={it.name}>{it.name}</span>
                  </span>
                  <span className="card-meta">
                    {listens(it.count)}
                    {it.artist ? ` · ${it.artist}` : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </SectionBody>
    </Section>
  );
}
