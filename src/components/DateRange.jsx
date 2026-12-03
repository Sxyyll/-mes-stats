// Jours choisis : deux cases de date (le téléphone ouvre son calendrier), « Du » et « Au » compris.
// value : { from, to } en « AAAA-MM-JJ ». Une date qui dépasse l'autre l'emmène avec elle ;
// une case vidée (bouton « Effacer » de l'iPhone) garde sa date.
export default function DateRange({ value, min, max, onChange }) {
  const setFrom = (from) => from && onChange({ from, to: from > value.to ? from : value.to });
  const setTo = (to) => to && onChange({ from: to < value.from ? to : value.from, to });
  return (
    <div className="dates" role="group" aria-label="Dates choisies">
      <label className="date">
        <span>Du</span>
        <input type="date" value={value.from} min={min} max={max} onChange={(e) => setFrom(e.target.value)} />
      </label>
      <label className="date">
        <span>Au</span>
        <input type="date" value={value.to} min={min} max={max} onChange={(e) => setTo(e.target.value)} />
      </label>
    </div>
  );
}
