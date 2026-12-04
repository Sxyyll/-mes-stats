import { useState } from "react";
import { fetchRecap, fetchYears } from "../api/stats.js";
import { defaultRecapYear } from "../data/recap.js";
import { useStat } from "../hooks/useStat.js";
import { useReveal } from "../hooks/useReveal.js";
import { listens, number, fullDate, ordinal, percentChange, periodPhrase, isoDay } from "../lib/format.js";
import StatusMessage from "./StatusMessage.jsx";
import Cover from "./Cover.jsx";
import GenreChips from "./GenreChips.jsx";
import PlatformSelect from "./PlatformSelect.jsx";
import { scrollToTop } from "../lib/scroll.js";

// Page « Ton récap » : une année d'écoute en parties (chiffres, mois par mois, tops, genres, découvertes,
// records, âge de la musique) et l'évolution d'année en année. Les données viennent de src/data/recap.js.
// onOpen(kind, id, year) ouvre la fiche d'un titre, artiste ou album pour cette année.

const monthLabel = (m) => new Date(2000, m, 1).toLocaleDateString("fr-FR", { month: "long" });
const oneDecimal = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const day = (seconds) => isoDay(new Date(seconds * 1000));

// Une partie de la page, qui apparaît en douceur en descendant.
function Part({ title, subtitle, className = "", children }) {
  const ref = useReveal();
  return (
    <section ref={ref} className={`sec reveal ${className}`}>
      <div className="sec-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="sec-sub">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

// Place de l'année d'avant : « ↑ 3ᵉ en 2025 », « = 1ᵉʳ en 2025 » ; absent l'an dernier : « nouveau »
// (toute première écoute cette année) ou « de retour » (déjà écouté avant).
function Place({ item, compare, previousYear }) {
  if (!compare) return null;
  if (item.before === null) return item.isNew ? <span className="place new">nouveau</span> : <span className="place">de retour</span>;
  if (item.before === item.rank) return <span className="place">{`= ${ordinal(item.before)} en ${previousYear}`}</span>;
  const up = item.before > item.rank;
  return (
    <span className={`place ${up ? "up" : "down"}`}>
      <span aria-hidden="true">{up ? "↑ " : "↓ "}</span>
      {`${ordinal(item.before)} en ${previousYear}`}
    </span>
  );
}

function TopList({ label, items, round, compare, previousYear, onOpen }) {
  if (!items.length) return null;
  const [first, ...rest] = items;
  return (
    <div className="recap-top">
      <h3>{label}</h3>
      <button type="button" className="recap-one" onClick={() => onOpen(first.kind, first.id)}>
        <Cover src={first.cover} name={first.name} size={112} round={round} />
        <span className="recap-one-text">
          <span className="recap-kicker">n°1</span>
          <span className="recap-one-name">{first.name}</span>
          {first.artist && <span className="artist">{first.artist}</span>}
          <span className="recap-one-count">{listens(first.count)}</span>
          {first.discovered && <span className="recap-note">{`découvert le ${fullDate(first.discovered)}`}</span>}
          <Place item={first} compare={compare} previousYear={previousYear} />
        </span>
      </button>
      {rest.length > 0 && (
        <ol className="recap-list">
          {rest.map((it) => (
            <li key={it.id}>
              <button type="button" className="recap-item" onClick={() => onOpen(it.kind, it.id)}>
                <span className="recap-rank">{it.rank}</span>
                <Cover src={it.cover} name={it.name} size={44} round={round} />
                <span className="row-text">
                  <span className="name">{it.name}</span>
                  {it.artist && <span className="artist">{it.artist}</span>}
                </span>
                <span className="recap-side">
                  <span className="recap-n">{number(it.count)}</span>
                  <Place item={it} compare={compare} previousYear={previousYear} />
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// Une ligne « barre + nombre + artiste n°1 (ses écoutes, son titre le plus écouté) » (mois par mois, années).
function BarLine({ label, count, max, top, tag }) {
  return (
    <>
      <span className="recap-line-label">
        {label}
        {tag && <span className="recap-tag">{tag}</span>}
      </span>
      <span className="recap-bar" aria-hidden="true">
        <span style={{ width: `${max ? (count / max) * 100 : 0}%` }} />
      </span>
      <span className="recap-n">{count ? number(count) : "—"}</span>
      {top.artist && (
        <span className="recap-line-top">
          <Cover src={top.artist.cover} name={top.artist.name} size={28} round />
          <span className="name">{top.artist.name}</span>
          <span className="recap-line-count">{listens(top.artist.count)}</span>
          {top.track && <span className="artist" title={top.track.name}>{`♪ ${top.track.name}`}</span>}
        </span>
      )}
    </>
  );
}

function Years({ stat, year, onChoose }) {
  let body;
  if (stat.state === "loading") body = <div className="skeleton" style={{ height: 240 }} aria-label="Chargement" />;
  else if (stat.state !== "ok") body = <StatusMessage kind="error" onRetry={stat.retry} />;
  else {
    const max = Math.max(0, ...stat.data.rows.map((r) => r.total));
    body = (
      <ol className="recap-lines">
        {stat.data.rows.map((r) => (
          <li key={r.year}>
            <button type="button" className={`recap-line recap-year${r.year === year ? " on" : ""}`} aria-current={r.year === year ? "true" : undefined} onClick={() => onChoose(r.year)}>
              <BarLine label={String(r.year)} tag={r.partial ? "en cours" : null} count={r.total} max={max} top={r} />
            </button>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <Part title="Tes années" subtitle="Ton évolution d'année en année : touche une année pour voir son récap">
      {body}
    </Part>
  );
}

function YearRecap({ d, onOpen }) {
  const open = (kind, id) => onOpen(kind, id, d.year);
  const compare = d.tops.compare;
  const maxMonth = Math.max(0, ...d.months.map((m) => m.count));
  const recordMonth = d.records?.month.month;
  const [best, ...others] = d.discoveries.top;
  const streak = d.records?.streak;
  const tiles = [
    [number(d.tracks), "titres différents"],
    [number(d.artists), "artistes différents"],
    [number(d.albums), "albums différents"],
    [number(d.days), `jours d'écoute sur ${d.daysInYear}`],
  ];
  const sameDate = d.partial ? " à la même date" : "";

  return (
    <>
      <Part title="Ton année en chiffres" className="recap-hero">
        <p className="recap-big">
          <strong>{number(d.total)}</strong> <span>écoutes</span>
        </p>
        {d.change !== null && (
          <p className={`recap-change${d.change > 0 ? " up" : ""}`}>
            {d.change === 0 ? `autant qu'en ${d.previousYear}${sameDate}` : `${percentChange(d.change)} par rapport à ${d.previousYear}${sameDate}`}
          </p>
        )}
        <ul className="tiles recap-tiles" aria-label="Chiffres">
          {tiles.map(([v, label]) => (
            <li key={label}>
              <strong>{v}</strong>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </Part>

      <Part title="Mois par mois" subtitle="Tes écoutes et ton n°1 de chaque mois">
        <ol className="recap-lines">
          {d.months.map((m) => (
            <li key={m.month} className={`recap-line${m.month === recordMonth ? " on" : ""}`}>
              <BarLine label={monthLabel(m.month)} count={m.count} max={maxMonth} top={m} />
            </li>
          ))}
        </ol>
      </Part>

      <Part title="Tes tops" subtitle={`Tes favoris de ${d.year}${compare ? `, et leur place en ${d.previousYear}` : ""}`}>
        <div className="recap-tops">
          <TopList label="Artistes" items={d.tops.artists} round compare={compare} previousYear={d.previousYear} onOpen={open} />
          <TopList label="Titres" items={d.tops.tracks} compare={compare} previousYear={d.previousYear} onOpen={open} />
          <TopList label="Albums" items={d.tops.albums} compare={compare} previousYear={d.previousYear} onOpen={open} />
        </div>
      </Part>

      {d.genres.length > 0 && (
        <Part title="Tes genres" subtitle={`Tes genres les plus écoutés en ${d.year}`}>
          <GenreChips genres={d.genres} />
        </Part>
      )}

      <Part
        title="Découvertes"
        subtitle={d.discoveries.count === 1 ? "1 artiste écouté pour la première fois" : `${number(d.discoveries.count)} artistes écoutés pour la première fois`}
      >
        {best ? (
          <>
            <button type="button" className="recap-one" onClick={() => open(best.kind, best.id)}>
              <Cover src={best.cover} name={best.name} size={112} round />
              <span className="recap-one-text">
                <span className="recap-kicker">Ta plus belle découverte</span>
                <span className="recap-one-name">{best.name}</span>
                <span className="recap-one-count">{listens(best.count)}</span>
              </span>
            </button>
            {others.length > 0 && (
              <ol className="recap-list">
                {others.map((a, i) => (
                  <li key={a.id}>
                    <button type="button" className="recap-item" onClick={() => open(a.kind, a.id)}>
                      <span className="recap-rank">{i + 2}</span>
                      <Cover src={a.cover} name={a.name} size={44} round />
                      <span className="row-text"><span className="name">{a.name}</span></span>
                      <span className="recap-side"><span className="recap-n">{number(a.count)}</span></span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </>
        ) : (
          <p className="muted">Aucun nouvel artiste cette année.</p>
        )}
      </Part>

      {d.records && (
        <Part title="Records">
          <ul className="recap-cards">
            <li>
              <span className="recap-kicker">Jour record</span>
              <strong>{fullDate(d.records.day.at)}</strong>
              <span className="recap-sub">{listens(d.records.day.count)}</span>
            </li>
            <li>
              <span className="recap-kicker">Mois record</span>
              <strong className="recap-cap">{monthLabel(d.records.month.month)}</strong>
              <span className="recap-sub">{listens(d.records.month.count)}</span>
            </li>
            <li>
              <span className="recap-kicker">Plus longue série</span>
              <strong>{streak.days > 1 ? `${streak.days} jours d'affilée avec ${streak.artist.name}` : `1 jour avec ${streak.artist.name}`}</strong>
              <span className="recap-sub">{periodPhrase(day(streak.from), day(streak.to))}</span>
            </li>
          </ul>
        </Part>
      )}

      {d.age && (
        <Part title="L'âge de ta musique" subtitle="D'après l'année de sortie des albums">
          <ul className="recap-cards">
            <li>
              <strong>{`Ta musique a en moyenne ${oneDecimal.format(d.age.average)} ${d.age.average < 2 ? "an" : "ans"}`}</strong>
            </li>
            <li>
              <strong>{`Ton époque : ${d.age.era[0] === d.age.era[1] ? d.age.era[0] : `${d.age.era[0]} – ${d.age.era[1]}`}`}</strong>
            </li>
            <li>
              <strong>{`Sorties de l'année : ${d.age.fresh} % de tes écoutes`}</strong>
            </li>
            {d.age.oldest && (
              <li className="recap-oldest">
                <span className="recap-kicker">Ton plus ancien titre</span>
                <span className="recap-oldest-row">
                  <Cover src={d.age.oldest.cover} name={d.age.oldest.name} size={44} />
                  <span className="row-text">
                    <span className="name">{d.age.oldest.name}</span>
                    <span className="artist">{`${d.age.oldest.artist} · ${d.age.oldest.year}`}</span>
                  </span>
                </span>
              </li>
            )}
          </ul>
        </Part>
      )}
    </>
  );
}

export default function Recap({ platform, platformName, onPlatform, onBack, onOpen }) {
  const [year, setYear] = useState(() => defaultRecapYear());
  const thisYear = new Date().getFullYear();
  const stat = useStat((signal) => fetchRecap(year, { signal, platform }), [year, platform]);
  const yearsStat = useStat((signal) => fetchYears({ signal, platform }), [platform]);
  const firstYear = Math.min(year, yearsStat.state === "ok" ? yearsStat.data.firstYear : year);
  const choices = Array.from({ length: thisYear - firstYear + 1 }, (_, i) => thisYear - i);
  const choose = (y) => {
    setYear(y);
    scrollToTop();
  };

  let body;
  if (stat.state === "loading") body = <div className="skeleton recap-skeleton" style={{ height: 420 }} aria-label="Chargement" />;
  else if (stat.state !== "ok") body = <StatusMessage kind="error" onRetry={stat.retry} />;
  else if (!stat.data.total) {
    body = (
      <div className="status" role="status">
        <p>{platformName ? `Aucune écoute sur ${platformName} en ${year}` : `Aucune écoute en ${year}`}</p>
      </div>
    );
  } else body = <YearRecap d={stat.data} onOpen={onOpen} />;

  return (
    <div className="page recap">
      <header className="head">
        <div>
          <button type="button" className="back" onClick={onBack}>← Mes stats</button>
          <h1>{`Ton récap ${year}`}</h1>
          <p className="sub">{year === thisYear ? "Du 1ᵉʳ janvier jusqu'à aujourd'hui" : "Du 1ᵉʳ janvier au 31 décembre"}</p>
        </div>
        <div className="head-tools">
          <label className="period">
            <span className="visually-hidden">Année</span>
            <select aria-label="Année" value={year} onChange={(e) => choose(Number(e.target.value))}>
              {choices.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
          <PlatformSelect value={platform} onChange={onPlatform} />
        </div>
      </header>
      {body}
      <Years stat={yearsStat} year={year} onChoose={choose} />
    </div>
  );
}
