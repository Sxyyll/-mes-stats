import { useCallback, useEffect, useMemo, useState } from "react";
import { USER_NAME, STATSFM_USER, RANGES, DEFAULT_RANGE, PLATFORMS, DEFAULT_PLATFORM } from "./config.js";
import { fetchTop, fetchRecent, fetchClock, fetchGenres } from "./api/stats.js";
import { useStat } from "./hooks/useStat.js";
import { artistCoverMap } from "./lib/artwork.js";
import { day, isoDay, periodPhrase } from "./lib/format.js";
import Section, { SectionBody } from "./components/Section.jsx";
import Carousel from "./components/Carousel.jsx";
import StatTiles from "./components/StatTiles.jsx";
import GenreChips from "./components/GenreChips.jsx";
import ListeningClock from "./components/ListeningClock.jsx";
import RecentList from "./components/RecentList.jsx";
import SearchBox from "./components/SearchBox.jsx";
import DetailPanel from "./components/DetailPanel.jsx";
import DateRange from "./components/DateRange.jsx";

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
  const [platform, setPlatform] = useState(DEFAULT_PLATFORM);
  const platformName = platform === "all" ? null : PLATFORMS.find((p) => p.id === platform).label;

  const tracks = useStat((signal) => fetchTop("recordings", period, { signal, platform }), [period, platform]);
  const artists = useStat((signal) => fetchTop("artists", period, { signal, platform }), [period, platform]);
  const albums = useStat((signal) => fetchTop("release-groups", period, { signal, platform }), [period, platform]);
  const clock = useStat((signal) => fetchClock(period, { signal, platform }), [period, platform]);
  const genres = useStat((signal) => fetchGenres(period, { signal, platform }), [period, platform]);
  const recent = useStat((signal) => fetchRecent({ signal, platform, range: period }), [period, platform]);

  // Fiche ouverte ({ kind, id }) ; le bouton retour du téléphone la ferme.
  const [detail, setDetail] = useState(null);
  const openDetail = useCallback((kind, id) => {
    window.history.pushState({ fiche: true }, "");
    setDetail({ kind, id });
  }, []);
  const closeDetail = useCallback(() => {
    setDetail(null);
    if (window.history.state?.fiche) window.history.back();
  }, []);
  useEffect(() => {
    const onBack = () => setDetail(null);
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
  return (
    <>
      <div className="page" inert={detail ? "" : undefined}>
        <header className="head">
          <div>
            <h1>Mes stats</h1>
            <p className="sub">
              <a href={`https://stats.fm/${encodeURIComponent(STATSFM_USER)}`}>{USER_NAME}</a>
              <span> · YouTube Music, Spotify et Apple Music</span>
            </p>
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
            <label className="period">
              <span className="visually-hidden">Plateforme</span>
              <select aria-label="Plateforme" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                {PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </label>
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

      {detail && (
        <DetailPanel key={`${detail.kind}-${detail.id}`} kind={detail.kind} id={detail.id} range={period} phrase={phrase} platform={platform} platformName={platformName} onClose={closeDetail} />
      )}
    </>
  );
}
