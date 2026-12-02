import Cover from "./Cover.jsx";
import { listens } from "../lib/format.js";

function coverFor(it, isArtist, coverMap) {
  if (!isArtist) return it.cover;
  return (coverMap && coverMap.get(String(it.name).toLowerCase())) || null;
}

export default function TopList({ items, tab, coverMap }) {
  const isArtist = tab === "artists";
  const top = items.slice(0, 3);
  const rest = items.slice(3);
  return (
    <>
      <ol className="podium">
        {top.map((it) => (
          <li key={it.rank} className="podium-card">
            <div className="podium-cover">
              <Cover src={coverFor(it, isArtist, coverMap)} name={it.name} size={160} round={isArtist} />
              <span className="podium-rank">{it.rank}</span>
            </div>
            <p className="name" title={it.name}>{it.name}</p>
            {it.artist && <p className="artist" title={it.artist}>{it.artist}</p>}
            <p className="count">{listens(it.count)}</p>
          </li>
        ))}
      </ol>
      {rest.length > 0 && (
        <ol className="rows" start={4}>
          {rest.map((it) => (
            <li key={it.rank} className="row">
              <span className="rank">{it.rank}</span>
              <Cover src={coverFor(it, isArtist, coverMap)} name={it.name} size={48} round={isArtist} />
              <span className="row-text">
                <span className="name" title={it.name}>{it.name}</span>
                {it.artist && <span className="artist" title={it.artist}>{it.artist}</span>}
              </span>
              <span className="count">{listens(it.count)}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
