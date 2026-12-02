const C = 160;
const R0 = 8;
const RMAX = 140;
const STEP = (Math.PI * 2) / 24;

function polar(r, a) {
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

function wedge(h, r) {
  const a0 = h * STEP - Math.PI / 2 + STEP * 0.06;
  const a1 = (h + 1) * STEP - Math.PI / 2 - STEP * 0.06;
  const [x0, y0] = polar(R0, a0);
  const [x1, y1] = polar(r, a0);
  const [x2, y2] = polar(r, a1);
  const [x3, y3] = polar(R0, a1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}L${x3.toFixed(1)} ${y3.toFixed(1)}A${R0} ${R0} 0 0 0 ${x0.toFixed(1)} ${y0.toFixed(1)}Z`;
}

export default function ListeningClock({ hours }) {
  const max = Math.max(1, ...hours);
  const peak = hours.indexOf(Math.max(...hours));
  const hasData = hours.some((n) => n > 0);
  return (
    <figure className="clock">
      <svg viewBox="-16 -16 352 352" role="img" aria-label={`Horloge d'écoute : ${hasData ? `pic vers ${peak}h` : "aucune écoute"}`}>
        {hours.map((_, h) => {
          const [x, y] = polar(152, h * STEP - Math.PI / 2);
          return <line key={`l${h}`} x1={C} y1={C} x2={x.toFixed(1)} y2={y.toFixed(1)} className="clock-line" />;
        })}
        {hours.map((n, h) => (
          <path key={h} data-hour={h} d={wedge(h, R0 + (RMAX - R0) * (n / max))} className="clock-bar">
            <title>{`${h}h : ${n} écoute${n === 1 ? "" : "s"}`}</title>
          </path>
        ))}
        <circle cx={C} cy={C} r="3" className="clock-dot" />
        {[0, 6, 12, 18].map((h) => {
          const [x, y] = polar(158, h * STEP - Math.PI / 2);
          return (
            <text key={`t${h}`} x={x.toFixed(1)} y={y.toFixed(1)} className="clock-label" textAnchor="middle" dominantBaseline="middle">
              {h}h
            </text>
          );
        })}
      </svg>
      <figcaption>{hasData ? `Tu écoutes le plus vers ${peak}h` : "Aucune écoute"}</figcaption>
    </figure>
  );
}
