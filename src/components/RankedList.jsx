import Cover from "./Cover.jsx";
import { number } from "../lib/format.js";

// Liste classée d'une fiche (titres ou albums les plus écoutés) : rang, pochette, nom, barre, écoutes.
// items : { kind, id, name, sub, cover, count, rank } ; toucher une ligne ouvre sa fiche.
export default function RankedList({ label, items, onOpen }) {
  const max = Math.max(1, ...items.map((it) => it.count));
  return (
    <ol className="ranked" aria-label={label}>
      {items.map((it) => (
        <li key={`${it.kind}-${it.id}`}>
          <button type="button" className="ranked-row" onClick={() => onOpen(it.kind, it.id)}>
            <span className="ranked-rank">{it.rank}</span>
            <Cover src={it.cover} name={it.name} size={40} />
            <span className="ranked-text">
              <span className="name">{it.name}</span>
              {it.sub && <span className="artist">{it.sub}</span>}
              <span className="ranked-bar" aria-hidden="true">
                <span style={{ width: `${(it.count / max) * 100}%` }} />
              </span>
            </span>
            <span className="ranked-n">{number(it.count)}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
