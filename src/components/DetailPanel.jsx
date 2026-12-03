import { useEffect, useRef } from "react";
import { fetchDetail } from "../api/stats.js";
import { useStat } from "../hooks/useStat.js";
import { listens, number, fullDate, dateTime, ago } from "../lib/format.js";
import { SectionBody } from "./Section.jsx";
import Cover from "./Cover.jsx";
import MonthBars from "./MonthBars.jsx";

const KIND = { track: "Titre", artist: "Artiste", album: "Album" };

// Fiche d'un titre, d'un artiste ou d'un album, par-dessus la page.
// platformName : nom de la plateforme choisie (null = toutes).
export default function DetailPanel({ kind, id, range, phrase, platform = "all", platformName = null, onClose }) {
  const stat = useStat((signal) => fetchDetail(kind, id, range, { signal, platform }), [kind, id, range, platform]);
  const box = useRef(null);

  useEffect(() => {
    const before = document.activeElement;
    box.current?.focus();
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = scroll;
      if (before && before.focus) before.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="detail-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} className="detail" role="dialog" aria-modal="true" aria-label={stat.state === "ok" ? stat.data.name : "Fiche"} tabIndex={-1}>
        <button type="button" className="icon-btn detail-close" aria-label="Fermer" onClick={onClose}>✕</button>
        <SectionBody stat={stat} skeletonHeight={320}>
          {(d) => (
            <>
              <div className="detail-head">
                <Cover src={d.cover} name={d.name} size={96} round={kind === "artist"} />
                <div>
                  <p className="detail-kind">{KIND[kind]}</p>
                  <h2>{d.name}</h2>
                  {d.artist && <p className="detail-artist">{d.artist}</p>}
                </div>
              </div>
              <p className="detail-count">
                {listens(d.total)}
                {platformName && ` sur ${platformName}`} depuis toujours
                {range !== "all_time" && ` · ${number(d.inPeriod)} ${phrase}`}
              </p>
              {d.first !== null && (
                <>
                  <p className="detail-dates">Première écoute le {fullDate(d.first)}</p>
                  <p className="detail-dates">Dernière écoute le {fullDate(d.last)} ({ago(d.last)})</p>
                </>
              )}
              {d.months.length > 0 && <MonthBars months={d.months} />}
              <h3 id="detail-recent">Dernières écoutes</h3>
              <ol className="rows detail-recent" aria-labelledby="detail-recent">
                {d.recent.map((r, i) => (
                  <li key={`${r.at}-${i}`} className="row">
                    {kind === "track" ? (
                      <span className="name">{dateTime(r.at)}</span>
                    ) : (
                      <>
                        <span className="row-text"><span className="name" title={r.track}>{r.track}</span></span>
                        <span className="when">{dateTime(r.at)}</span>
                      </>
                    )}
                  </li>
                ))}
              </ol>
            </>
          )}
        </SectionBody>
      </div>
    </div>
  );
}
