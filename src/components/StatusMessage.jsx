import { LB_USER } from "../config.js";

const TEXT = {
  pending: "Tes stats sont en cours de calcul par ListenBrainz. Après un import, ça peut prendre jusqu'à deux semaines.",
  empty: "Aucune écoute sur cette période.",
  network: "Impossible de joindre ListenBrainz",
  ratelimit: "Impossible de joindre ListenBrainz",
  http: "Impossible de joindre ListenBrainz",
  notfound: `Profil ListenBrainz introuvable : ${LB_USER}`,
};

export default function StatusMessage({ kind, onRetry }) {
  const retry = ["network", "ratelimit", "http"].includes(kind);
  return (
    <div className="status" role={retry ? "alert" : "status"}>
      <p>{TEXT[kind] || TEXT.http}</p>
      {kind === "ratelimit" && <p className="muted">Trop de demandes d'un coup, attends une minute.</p>}
      {retry && <button type="button" className="retry" onClick={onRetry}>Réessayer</button>}
    </div>
  );
}
