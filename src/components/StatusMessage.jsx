// kind : "empty" (aucune écoute sur la période) ou "error" (fichier des écoutes injoignable).
export default function StatusMessage({ kind, onRetry }) {
  if (kind === "empty") {
    return (
      <div className="status" role="status">
        <p>Aucune écoute sur cette période.</p>
      </div>
    );
  }
  return (
    <div className="status" role="alert">
      <p>Impossible de charger tes écoutes</p>
      <button type="button" className="retry" onClick={onRetry}>Réessayer</button>
    </div>
  );
}
