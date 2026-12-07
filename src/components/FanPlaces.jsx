import Cover from "./Cover.jsx";
import { number } from "../lib/format.js";

// Meilleures places parmi les fans sur stats.fm : pochette ou photo, nom, sorte, place.
// items : { kind, id, name, sub, cover, place, size } ; toucher une ligne ouvre sa fiche.
export default function FanPlaces({ items, onOpen }) {
  return (
    <ol className="ranked fan-places" aria-label="Meilleures places parmi les fans">
      {items.map((it) => (
        <li key={`${it.kind}-${it.id}`}>
          <button type="button" className="ranked-row" onClick={() => onOpen(it.kind, it.id)}>
            <Cover src={it.cover} name={it.name} size={40} round={it.kind === "artist"} />
            <span className="ranked-text">
              <span className="name">{it.name}</span>
              <span className="artist">{it.sub}</span>
            </span>
            <span className="fan-place">
              <strong>{`n°${it.place}`}</strong>
              <span>{`sur ${number(it.size)}`}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
