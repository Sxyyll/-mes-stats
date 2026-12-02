import { useMemo, useState } from "react";
import { LB_USER, RANGES, DEFAULT_RANGE } from "./config.js";
import { fetchTop, fetchRecent, fetchClock, fetchGenres } from "./api/listenbrainz.js";
import { useStat } from "./hooks/useStat.js";
import { artistCoverMap } from "./lib/artwork.js";
import { day } from "./lib/format.js";
import Section, { SectionBody } from "./components/Section.jsx";
import Carousel from "./components/Carousel.jsx";
import StatTiles from "./components/StatTiles.jsx";
import GenreChips from "./components/GenreChips.jsx";
import ListeningClock from "./components/ListeningClock.jsx";
import RecentList from "./components/RecentList.jsx";
import StatusMessage from "./components/StatusMessage.jsx";

export default function App() {
  const [range, setRange] = useState(DEFAULT_RANGE);
  const phrase = RANGES.find((r) => r.id === range).phrase;

  const tracks = useStat((signal) => fetchTop("recordings", range, { signal }), [range]);
  const artists = useStat((signal) => fetchTop("artists", range, { signal }), [range]);
  const albums = useStat((signal) => fetchTop("release-groups", range, { signal }), [range]);
  const clock = useStat((signal) => fetchClock(range, { signal }), [range]);
  const genres = useStat((signal) => fetchGenres(range, { signal }), [range]);
  const recent = useStat((signal) => fetchRecent({ signal }), []);

  const coverMap = useMemo(() => (albums.state === "ok" ? artistCoverMap(albums.data.items) : null), [albums.state, albums.data]);
  const updated = tracks.state === "ok" && tracks.data.lastUpdated;

  return (
    <div className="page">
      <header className="head">
        <div>
          <h1>Mes stats</h1>
          <p className="sub">
            <a href={`https://listenbrainz.org/user/${encodeURIComponent(LB_USER)}/`}>{LB_USER}</a>
            <span> · YouTube Music, Spotify et Apple Music</span>
          </p>
        </div>
        <label className="period">
          <span className="visually-hidden">Période</span>
          <select aria-label="Période" value={range} onChange={(e) => setRange(e.target.value)}>
            {RANGES.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </label>
      </header>

      {tracks.state === "notfound" ? (
        <StatusMessage kind="notfound" />
      ) : (
        <>
          <StatTiles clock={clock} tracks={tracks} artists={artists} albums={albums} />

          <Section title="Top genres" subtitle={`Tes genres les plus écoutés ${phrase}`}>
            <SectionBody stat={genres} isEmpty={(d) => !d.genres.length} skeletonHeight={40}>
              {(d) => <GenreChips genres={d.genres} />}
            </SectionBody>
          </Section>

          <Carousel title="Top titres" subtitle={`Tes titres les plus écoutés ${phrase}`} stat={tracks} />
          <Carousel title="Top artistes" subtitle={`Tes artistes les plus écoutés ${phrase}`} stat={artists} round coverMap={coverMap} />
          <Carousel title="Top albums" subtitle={`Tes albums les plus écoutés ${phrase}`} stat={albums} />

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

          {updated && <p className="muted updated">Classements calculés par ListenBrainz le {day(updated)}</p>}
        </>
      )}
    </div>
  );
}
