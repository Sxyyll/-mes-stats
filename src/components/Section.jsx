import StatusMessage from "./StatusMessage.jsx";

export default function Section({ title, subtitle, actions, children, className = "" }) {
  return (
    <section className={`sec ${className}`}>
      <div className="sec-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="sec-sub">{subtitle}</p>}
        </div>
        {actions && <div className="sec-actions">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

// Affiche chargement / calcul en cours / erreur pour une section, sinon son contenu.
export function SectionBody({ stat, isEmpty, children, skeletonHeight = 200 }) {
  if (stat.state === "loading") return <div className="skeleton" style={{ height: skeletonHeight }} aria-label="Chargement" />;
  // Seul « Top titres » décide si le profil existe : ailleurs, un 404 est traité comme une erreur qu'on peut réessayer.
  if (stat.state !== "ok") return <StatusMessage kind={stat.state === "notfound" ? "http" : stat.state} onRetry={stat.retry} />;
  if (isEmpty && isEmpty(stat.data)) return <StatusMessage kind="empty" />;
  return children(stat.data);
}
