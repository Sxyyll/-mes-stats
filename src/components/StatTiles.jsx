const nf = new Intl.NumberFormat("fr-FR");

function value(stat, pick) {
  if (stat.state !== "ok") return "—";
  const n = pick(stat.data);
  return nf.format(Number.isFinite(n) ? n : 0);
}

export default function StatTiles({ clock, tracks, artists, albums }) {
  const tiles = [
    [value(clock, (d) => d.total), "écoutes"],
    [value(tracks, (d) => d.total), "titres différents"],
    [value(artists, (d) => d.total), "artistes différents"],
    [value(albums, (d) => d.total), "albums différents"],
  ];
  return (
    <ul className="tiles" aria-label="Chiffres">
      {tiles.map(([v, label]) => (
        <li key={label}>
          <strong>{v}</strong>
          <span>{label}</span>
        </li>
      ))}
    </ul>
  );
}
