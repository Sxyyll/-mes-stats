import { PLATFORMS } from "../config.js";

// Menu des plateformes (page principale et récap).
export default function PlatformSelect({ value, onChange }) {
  return (
    <label className="period">
      <span className="visually-hidden">Plateforme</span>
      <select aria-label="Plateforme" value={value} onChange={(e) => onChange(e.target.value)}>
        {PLATFORMS.map((p) => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>
    </label>
  );
}
