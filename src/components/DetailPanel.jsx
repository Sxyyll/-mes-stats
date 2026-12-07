import { useEffect, useRef, useState } from "react";
import { fetchDetail } from "../api/stats.js";
import { useStat } from "../hooks/useStat.js";
import { number, fullDate, dateTime, ago, ordinal, ofName } from "../lib/format.js";
import { SectionBody } from "./Section.jsx";
import Cover from "./Cover.jsx";
import MonthBars from "./MonthBars.jsx";
import YearBars from "./YearBars.jsx";
import RankedList from "./RankedList.jsx";
import PlatformSplit from "./PlatformSplit.jsx";
import ListeningClock from "./ListeningClock.jsx";

const KIND = { track: "Titre", artist: "Artiste", album: "Album" };
const PLURAL = { track: "titres", artist: "artistes", album: "albums" };
const HOURS_MIN = 10; // écoutes sur la période pour afficher les heures

// Fiche d'un titre, d'un artiste ou d'un album, par-dessus la page.
// range / phrase / label : la période d'où l'on vient (« four_weeks », « ces 4 dernières semaines », « 4 semaines ») ;
// l'interrupteur passe de cette période à « Depuis toujours » (allTime : ouvrir sur « Depuis toujours »).
// platformName : nom de la plateforme choisie (null = toutes). onOpen(kind, id, allTime) ouvre une autre fiche.
export default function DetailPanel({ kind, id, range, phrase, label, allTime = false, platform = "all", platformName = null, onClose, onOpen }) {
  const switchable = range !== "all_time";
  const [all, setAll] = useState(allTime || !switchable);
  const scope = all ? "all_time" : range;
  const scopePhrase = all ? "depuis toujours" : phrase;
  const stat = useStat((signal) => fetchDetail(kind, id, scope, { signal, platform }), [kind, id, scope, platform]);
  const box = useRef(null);
  // Pendant un changement de période, l'ancienne fiche reste affichée jusqu'aux nouveaux chiffres.
  const shown = useRef(null);
  if (stat.state === "ok") shown.current = stat.data;
  const stale = stat.state === "loading" && shown.current;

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

  const open = (k, i) => onOpen?.(k, i, all);
  const name = stat.state === "ok" ? stat.data.name : shown.current?.name;

  const body = (d) => {
    const owner = kind === "artist" ? d.name : d.artist; // artiste dont les titres n'ont pas besoin d'être répétés
    const on = platformName ? ` sur ${platformName}` : "";
    const tiles = [
      [number(d.inPeriod), `${d.inPeriod === 1 ? "écoute" : "écoutes"}${on}`],
      kind === "track"
        ? d.artistRank && [ordinal(d.artistRank.rank), `titre ${ofName(d.artistRank.name)}`]
        : [number(d.distinct), d.distinct === 1 ? "titre différent" : "titres différents"],
      [number(d.days), d.days === 1 ? "jour d'écoute" : "jours d'écoute"],
      d.record && [number(d.record.count), `record le ${fullDate(d.record.at)}`],
      d.streak && d.streak.days >= 2 && [number(d.streak.days), "jours d'affilée"],
    ].filter(Boolean);
    return (
      <>
        <div className="detail-head">
          <Cover src={d.cover} name={d.name} size={96} round={kind === "artist"} />
          <div>
            <p className="detail-kind">{KIND[kind]}</p>
            <h2>{d.name}</h2>
            {kind === "album" ? (
              d.artist && <p className="detail-artist">{d.year ? `${d.artist} · ${d.year}` : d.artist}</p>
            ) : (
              d.artist && <p className="detail-artist">{d.artist}</p>
            )}
            {d.album && (
              <button type="button" className="detail-album" onClick={() => open("album", d.album.id)}>
                {d.year ? `${d.album.name} · ${d.year}` : d.album.name}
              </button>
            )}
            {d.rank && <p className="detail-rank">{`n°${d.rank} de tes ${PLURAL[kind]} ${scopePhrase}`}</p>}
            {d.fans && <FanLine fans={d.fans} name={d.name} />}
          </div>
        </div>

        {switchable && (
          <div className="detail-switch" role="group" aria-label="Période de la fiche">
            <button type="button" aria-pressed={all} onClick={() => setAll(true)}>Depuis toujours</button>
            <button type="button" aria-pressed={!all} onClick={() => setAll(false)}>{label ?? phrase}</button>
          </div>
        )}

        {d.inPeriod === 0 ? (
          <p className="detail-empty">{`Aucune écoute${on} ${scopePhrase}`}</p>
        ) : (
          <ul className="tiles detail-tiles" aria-label="Chiffres">
            {tiles.map(([v, text]) => (
              <li key={text}>
                <strong>{v}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        )}

        {d.first !== null && (
          <>
            <p className="detail-dates">Première écoute le {fullDate(d.first)}</p>
            <p className="detail-dates">Dernière écoute le {fullDate(d.last)} ({ago(d.last)})</p>
          </>
        )}

        {d.inPeriod > 0 && d.topTracks.length > 0 && (
          <>
            <h3>Tes titres les plus écoutés</h3>
            <RankedList
              label="Tes titres les plus écoutés"
              items={d.topTracks.map((t) => ({ ...t, sub: t.artist !== owner ? t.artist : null }))}
              onOpen={open}
            />
          </>
        )}
        {d.inPeriod > 0 && d.topAlbums.length > 0 && (
          <>
            <h3>Ses albums les plus écoutés</h3>
            <RankedList label="Ses albums les plus écoutés" items={d.topAlbums.map((a) => ({ ...a, sub: a.year ? String(a.year) : null }))} onOpen={open} />
          </>
        )}

        {d.months.length > 0 && (
          <>
            <h3>Écoutes par mois</h3>
            <MonthBars months={d.months} highlight={all || d.from == null ? null : { from: d.from, to: d.to }} />
          </>
        )}
        {d.years.length > 0 && (
          <>
            <h3>Écoutes par année</h3>
            <YearBars years={d.years} />
          </>
        )}

        {d.inPeriod > 0 && platform === "all" && d.platforms.length > 0 && (
          <>
            <h3>Plateformes</h3>
            <PlatformSplit platforms={d.platforms} />
          </>
        )}
        {d.inPeriod >= HOURS_MIN && (
          <>
            <h3>Heures d'écoute</h3>
            <ListeningClock hours={d.hours} />
          </>
        )}

        {d.inPeriod > 0 && (
          <>
            <h3 id="detail-recent">Dernières écoutes</h3>
            <ol className="rows detail-recent" aria-labelledby="detail-recent">
              {d.recent.map((r, i) => (
                <li key={`${r.at}-${i}`} className="row">
                  {kind === "track" ? (
                    <span className="name">{dateTime(r.at)}</span>
                  ) : (
                    <>
                      <span className="row-text"><span className="name">{r.track}</span></span>
                      <span className="when">{dateTime(r.at)}</span>
                    </>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </>
    );
  };

  return (
    <div className="detail-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} className="detail" role="dialog" aria-modal="true" aria-label={name ?? "Fiche"} tabIndex={-1}>
        <button type="button" className="icon-btn detail-close" aria-label="Fermer" onClick={onClose}>✕</button>
        {stat.state === "ok" || stale ? (
          // Même enveloppe avant, pendant et après un rechargement : rien n'est reconstruit à l'écran.
          <div className={stale ? "detail-stale" : undefined} aria-busy={stale ? "true" : undefined}>
            {body(stat.state === "ok" ? stat.data : shown.current)}
          </div>
        ) : (
          <SectionBody stat={stat} skeletonHeight={320}>
            {body}
          </SectionBody>
        )}
      </div>
    </div>
  );
}

// Place parmi les fans sur stats.fm (classement des 1 000 plus gros auditeurs, voir data/fans.js).
function FanLine({ fans, name }) {
  const { place, size, mine, first, last, phrase } = fans;
  if (!place) {
    return <p className="detail-fans">{`Pas dans les ${number(size)} premiers fans sur stats.fm ${phrase} (le dernier en a ${number(last)})`}</p>;
  }
  const top = place === 1 ? "personne n'en a plus" : `le n°1 : ${number(first)}`;
  return (
    <p className="detail-fans">
      <strong>{`n°${place} des fans ${ofName(name)} sur stats.fm ${phrase}`}</strong>
      <span className="detail-fans-sub">{`sur ${number(size)} classés · tes ${number(mine)} ${mine === 1 ? "écoute" : "écoutes"} sur stats.fm · ${top}`}</span>
    </p>
  );
}
