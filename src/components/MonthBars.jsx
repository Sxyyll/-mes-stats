import { useState } from "react";
import { listens, monthName } from "../lib/format.js";

// Une barre par mois ; survoler ou toucher une barre donne son mois et ses écoutes.
// highlight : { from, to } en secondes (to null = maintenant) : les mois qui touchent cette période sont mis en avant.
const inPeriod = (m, { from, to }) =>
  new Date(m.year, m.month + 1, 1).getTime() / 1000 > from && (to == null || new Date(m.year, m.month, 1).getTime() / 1000 < to);

export default function MonthBars({ months, highlight = null }) {
  const [active, setActive] = useState(null);
  const max = Math.max(1, ...months.map((m) => m.count));
  const record = months.reduce((best, m) => (m.count > best.count ? m : best), months[0]);
  const first = months[0];
  const last = months[months.length - 1];
  const years = [];
  for (const m of months) {
    const y = years[years.length - 1];
    if (y && y.year === m.year) y.months++;
    else years.push({ year: m.year, months: 1 });
  }
  const shown = active === null ? null : months[active];

  return (
    <figure className="bars-fig">
      <div
        className={`bars${highlight ? " has-highlight" : ""}`}
        role="img"
        aria-label={`Écoutes par mois, de ${monthName(first.year, first.month)} à ${monthName(last.year, last.month)}`}
        onMouseLeave={() => setActive(null)}
      >
        {months.map((m, i) => (
          <span
            key={`${m.year}-${m.month}`}
            data-month
            className={`bar${m.month === 0 ? " year-start" : ""}${active === i ? " on" : ""}${highlight && inPeriod(m, highlight) ? " in" : ""}`}
            onMouseEnter={() => setActive(i)}
            onClick={() => setActive(i)}
          >
            <span className="bar-fill" style={{ height: `${(m.count / max) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className="bars-years" aria-hidden="true">
        {years.map((y) => (
          <span key={y.year} style={{ flexGrow: y.months }}>{y.months >= 3 ? y.year : ""}</span>
        ))}
      </div>
      <figcaption>
        {shown
          ? `${monthName(shown.year, shown.month)} : ${listens(shown.count)}`
          : `Mois le plus écouté : ${monthName(record.year, record.month)} (${listens(record.count)})`}
      </figcaption>
    </figure>
  );
}
