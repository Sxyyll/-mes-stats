import { useEffect, useState } from "react";
import { initials } from "../lib/artwork.js";

export default function Cover({ src, name, size = 48, round = false }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  const style = { width: size, height: size, borderRadius: round ? "50%" : Math.max(4, size / 14) };
  if (!src || broken) {
    return (
      <span className="cover cover-fallback" style={{ ...style, fontSize: Math.max(13, size * 0.34) }} aria-hidden="true">
        {initials(name)}
      </span>
    );
  }
  return <img className="cover" src={src} alt="" loading="lazy" width={size} height={size} style={style} onError={() => setBroken(true)} />;
}
