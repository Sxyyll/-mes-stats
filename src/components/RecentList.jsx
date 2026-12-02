import Cover from "./Cover.jsx";
import { ago } from "../lib/format.js";

export default function RecentList({ listens, error, onRetry }) {
  if (error) {
    return (
      <div>
        <p className="muted">Écoutes récentes indisponibles pour le moment.</p>
        <button type="button" className="retry small" aria-label="Réessayer les écoutes récentes" onClick={onRetry}>Réessayer</button>
      </div>
    );
  }
  if (!listens) return <p className="muted">Chargement…</p>;
  if (!listens.length) return <p className="muted">Pas encore d'écoute enregistrée.</p>;
  return (
    <ol className="rows recent">
      {listens.map((l, i) => (
        <li key={`${l.at}-${i}`} className="row">
          <Cover src={l.cover} name={l.track} size={40} />
          <span className="row-text">
            <span className="name" title={l.track}>{l.track}</span>
            <span className="artist" title={l.artist}>{l.artist}</span>
          </span>
          <span className="when">{ago(l.at)}</span>
        </li>
      ))}
    </ol>
  );
}
