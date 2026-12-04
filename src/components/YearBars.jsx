import { number } from "../lib/format.js";

// Écoutes par année : une ligne par année (année, barre, nombre).
export default function YearBars({ years }) {
  const max = Math.max(1, ...years.map((y) => y.count));
  return (
    <ol className="year-bars" aria-label="Écoutes par année">
      {years.map((y) => (
        <li key={y.year}>
          <span className="year-bars-year">{y.year}</span>
          <span className="year-bars-bar" aria-hidden="true">
            <span style={{ width: `${(y.count / max) * 100}%` }} />
          </span>
          <span className="year-bars-n">{number(y.count)}</span>
        </li>
      ))}
    </ol>
  );
}
