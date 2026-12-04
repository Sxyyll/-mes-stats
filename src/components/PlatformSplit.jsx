import { PLATFORMS } from "../config.js";
import { number } from "../lib/format.js";

const nameOf = (id) => PLATFORMS.find((p) => p.id === id)?.label ?? id;

// Part de chaque plateforme : une barre partagée et une légende (nom, écoutes, pourcentage).
export default function PlatformSplit({ platforms }) {
  const sum = platforms.reduce((n, p) => n + p.count, 0) || 1;
  return (
    <figure className="platforms">
      <div className="platforms-bar" aria-hidden="true">
        {platforms.map((p) => (
          <span key={p.id} className={`platform-${p.id}`} style={{ flexGrow: p.count }} />
        ))}
      </div>
      <ul className="platforms-legend" aria-label="Plateformes">
        {platforms.map((p) => (
          <li key={p.id}>
            <span className={`platforms-dot platform-${p.id}`} aria-hidden="true" />
            <span className="platforms-name">{nameOf(p.id)}</span>
            <span className="platforms-n">{`${number(p.count)} · ${Math.round((p.count / sum) * 100)} %`}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
