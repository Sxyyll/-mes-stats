import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { USER_NAME, STATSFM_USER, RANGES, DEFAULT_RANGE, PLATFORMS, DEFAULT_PLATFORM } from "./config.js";
import { fetchTop, fetchRecent, fetchClock, fetchGenres, fetchFans } from "./api/stats.js";
import { useStat } from "./hooks/useStat.js";
import { artistCoverMap } from "./lib/artwork.js";
import { day, isoDay, number, periodPhrase } from "./lib/format.js";
import Section, { SectionBody } from "./components/Section.jsx";
import Carousel from "./components/Carousel.jsx";
import StatTiles from "./components/StatTiles.jsx";
import GenreChips from "./components/GenreChips.jsx";
import ListeningClock from "./components/ListeningClock.jsx";
import RecentList from "./components/RecentList.jsx";
import FanPlaces from "./components/FanPlaces.jsx";
import SearchBox from "./components/SearchBox.jsx";
import DetailPanel from "./components/DetailPanel.jsx";
import DateRange from "./components/DateRange.jsx";
import PlatformSelect from "./components/PlatformSelect.jsx";
import Recap from "./components/Recap.jsx";
import { defaultRecapYear } from "./data/recap.js";
import { scrollToTop } from "./lib/scroll.js";

// Adresse de la page « Ton récap » ; sans elle, la page principale.
const RECAP = "#recap";
const viewOf = () => (window.location.hash === RECAP ? "recap" : "main");

export default function App() {
  const [range, setRange] = useState(DEFAULT_RANGE);
  // Jours choisis sur le calendrier : au départ, les 4 dernières semaines (aujourd'hui compris).
  const [dates, setDates] = useState(() => {
    const today = new Date();
    return { from: isoDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 27)), to: isoDay(today) };
  });
  // Période demandée aux sections : un identifiant de RANGES, ou les jours choisis.
  const period = range === "custom" ? dates : range;
  const phrase = range === "custom" ? periodPhrase(dates.from, dates.to) : RANGES.find((r) => r.id === range).phrase;
  // Nom du bouton de la période dans l'interrupteur des fiches.
  const periodLabel = range === "custom" ? "Dates choisies" : RANGES.find((r) => r.id === range).label;
  const [platform, setPlatform] = useState(DEFAULT_PLATFORM);
  const platformName = platform === "all" ? null : PLATFORMS.find((p) => p.id === platform).label;

  const tracks = useStat((signal) => fetchTop("recordings", period, { signal, platform }), [period, platform]);
  const artists = useStat((signal) => fetchTop("artists", period, { signal, platform }), [period, platform]);
  const albums = useStat((signal) => fetchTop("release-groups", period, { signal, platform }), [period, platform]);
  const clock = useStat((signal) => fetchClock(period, { signal, platform }), [period, platform]);
  const genres = useStat((signal) => fetchGenres(period, { signal, platform }), [period, platform]);
  const recent = useStat((signal) => fetchRecent({ signal, platform, range: period }), [period, platform]);
  // Places parmi les fans sur stats.fm (null : autre plateforme ou pas de classements).
  const fans = useStat((signal) => fetchFans(period, { signal, platform }), [period, platform]);

  // Page affichée : la page principale reste chargée (et garde sa période) pendant le récap.
  const [view, setView] = useState(viewOf);
  const recapFromSite = useRef(false);
  useEffect(() => {
    const onHash = () => {
      setView(viewOf());
      scrollToTop();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const openRecap = () => {
    recapFromSite.current = true;
    window.location.hash = RECAP;
  };
  // Retour : une étape d'historique si le récap a été ouvert depuis le site, sinon la page principale à la place.
  const closeRecap = () => {
    if (recapFromSite.current) {
      recapFromSite.current = false;
      window.history.back();
      return;
    }
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setView("main");
    scrollToTop();
  };

  // Fiches ouvertes, une par-dessus l'autre ({ kind, id, allTime }, et l'année si elle vient du récap) :
  // seule la dernière est affichée ; le bouton retour du téléphone revient à la précédente, ✕ ferme tout.
  const [fiches, setFiches] = useState([]);
  const detail = fiches.length ? fiches[fiches.length - 1] : null;
  const openDetail = useCallback((kind, id, year) => {
    window.history.pushState({ fiche: true }, "", window.location.href);
    const range = year ? { from: `${year}-01-01`, to: `${year}-12-31` } : null;
    setFiches([{ kind, id, range, phrase: year ? `en ${year}` : null, label: year ? String(year) : null, allTime: false }]);
  }, []);
  // Depuis une fiche : la nouvelle garde la période et le choix de l'interrupteur (gardé aussi par celle d'avant).
  const openNested = useCallback((kind, id, allTime) => {
    window.history.pushState({ fiche: true }, "", window.location.href);
    setFiches((list) => {
      const current = { ...list[list.length - 1], allTime };
      return [...list.slice(0, -1), current, { ...current, kind, id }];
    });
  }, []);
  const closeDetail = useCallback(() => {
    const open = fiches.length;
    setFiches([]);
    if (open && window.history.state?.fiche) window.history.go(-open);
  }, [fiches.length]);
  useEffect(() => {
    const onBack = () => setFiches((list) => list.slice(0, -1));
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  const coverMap = useMemo(() => (albums.state === "ok" ? artistCoverMap(albums.data.items) : null), [albums.state, albums.data]);
  const updated = tracks.state === "ok" && tracks.data.lastUpdated;
  // Le calendrier va du jour de la première écoute à aujourd'hui ; ce jour est gardé pendant que les tops se recalculent.
  const [firstDay, setFirstDay] = useState();
  useEffect(() => {
    if (tracks.state === "ok" && tracks.data.firstListen) setFirstDay(isoDay(new Date(tracks.data.firstListen * 1000)));
  }, [tracks.state, tracks.data]);

  // Fiche ouverte : la page derrière devient inerte (ni Tab, ni flèches « champ suivant » du téléphone, ni clic).
  const blocked = detail ? "" : undefined;
  return (
    <>
      <div className="page" hidden={view !== "main"} inert={blocked}>
        <header className="head">
          <div>
            <h1>Mes stats</h1>
            <p className="sub">
              <a href={`https://stats.fm/${encodeURIComponent(STATSFM_USER)}`}>{USER_NAME}</a>
              <span> · YouTube Music, Spotify et Apple Music</span>
            </p>
            <button type="button" className="recap-btn" onClick={openRecap}>{`Ton récap ${defaultRecapYear()}`}</button>
          </div>
          <div className="head-tools">
            <SearchBox onOpen={openDetail} platform={platform} />
            <label className="period">
              <span className="visually-hidden">Période</span>
              <select aria-label="Période" value={range} onChange={(e) => setRange(e.target.value)}>
                {RANGES.map((r) => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </label>
            <PlatformSelect value={platform} onChange={setPlatform} />
            {range === "custom" && <DateRange value={dates} min={firstDay} max={isoDay(new Date())} onChange={setDates} />}
          </div>
        </header>

        <StatTiles clock={clock} tracks={tracks} artists={artists} albums={albums} />

        <Section title="Top genres" subtitle={`Tes genres les plus écoutés ${phrase}`}>
          <SectionBody stat={genres} isEmpty={(d) => !d.genres.length} skeletonHeight={40}>
            {(d) => <GenreChips genres={d.genres} />}
          </SectionBody>
        </Section>

        <Carousel title="Top titres" subtitle={`Tes titres les plus écoutés ${phrase}`} stat={tracks} onOpen={openDetail} />
        <Carousel title="Top artistes" subtitle={`Tes artistes les plus écoutés ${phrase}`} stat={artists} round coverMap={coverMap} onOpen={openDetail} />
        <Carousel title="Top albums" subtitle={`Tes albums les plus écoutés ${phrase}`} stat={albums} onOpen={openDetail} />

        {fans.state === "ok" && fans.data && (
          <Section title="Toi face aux autres fans" subtitle={`Tes meilleures places parmi les fans sur stats.fm, ${fans.data.phrase}`}>
            {fans.data.items.length ? (
              <FanPlaces items={fans.data.items} onOpen={openDetail} />
            ) : (
              <p className="muted">{`Aucune place parmi les ${number(1000)} premiers fans ${fans.data.phrase}`}</p>
            )}
            <p className="muted fan-date">{`Classements stats.fm du ${day(fans.data.at)}`}</p>
          </Section>
        )}

        <Section title="Horloge d'écoute" subtitle={`Tes habitudes d'écoute au fil de la journée, ${phrase}`}>
          <SectionBody stat={clock} isEmpty={(d) => !d.total} skeletonHeight={300}>
            {(d) => <ListeningClock hours={d.hours} />}
          </SectionBody>
        </Section>

        <Section title="Écoutes récentes" subtitle="Tes derniers titres écoutés">
          <RecentList
            listens={recent.state === "ok" ? recent.data : null}
            error={!["loading", "ok"].includes(recent.state)}
            onRetry={recent.retry}
          />
        </Section>

        {updated && <p className="muted updated">Dernière écoute prise en compte le {day(updated)}</p>}
      </div>

      {view === "recap" && (
        <div inert={blocked}>
          <Recap platform={platform} platformName={platformName} onPlatform={setPlatform} onBack={closeRecap} onOpen={openDetail} />
        </div>
      )}

      {detail && (
        <DetailPanel
          key={`${fiches.length}-${detail.kind}-${detail.id}`}
          kind={detail.kind}
          id={detail.id}
          range={detail.range ?? period}
          phrase={detail.phrase ?? phrase}
          label={detail.label ?? periodLabel}
          allTime={detail.allTime}
          platform={platform}
          platformName={platformName}
          onClose={closeDetail}
          onOpen={openNested}
        />
      )}
    </>
  );
}
