export default function GenreChips({ genres }) {
  return (
    <ul className="genres scroll">
      {genres.map((g) => (
        <li key={g.name} className="genre" title={`${g.count} écoutes`}>{g.name}</li>
      ))}
    </ul>
  );
}
