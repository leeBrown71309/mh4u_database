import { useState } from "react";
import { imageUrl } from "@/data/links";

interface GameIconProps {
  /** Path relative to `img/`, without extension. */
  path?: string;
  size?: number;
  className?: string;
  alt?: string;
}

/**
 * Small game icon. Lazy-loaded, fixed box so lists never jump while images arrive,
 * and a neutral tile when the icon is missing or fails to load (offline, first visit).
 */
export function GameIcon({ path, size = 32, className = "", alt = "" }: GameIconProps) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size };
  if (!path || failed) {
    return <span aria-hidden className={`inline-block shrink-0 rounded-md bg-surface-3 ${className}`} style={box} />;
  }
  return (
    <img
      src={imageUrl(path)}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={`game-icon shrink-0 object-contain ${className}`}
      style={box}
    />
  );
}
