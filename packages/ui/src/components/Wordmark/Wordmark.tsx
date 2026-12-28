import { LOGO, LOGO_VIEW_BOX, logoBox, PRODUCT_NAME, TILE, TILE_VIEW_BOX } from './Wordmark.shapes';
import type { LogoTileProps, WordmarkProps } from './Wordmark.types';

function Sign({ lineWidth, sunRadius }: { lineWidth: number; sunRadius: number }) {
  return (
    <>
      <path className="hg-logo-line" d={LOGO.line} strokeWidth={lineWidth} />
      <circle className="hg-logo-sun" {...LOGO.sun} r={sunRadius} />
    </>
  );
}

/** The Raylinea logo: the sign and the name. */
export function Wordmark({ size = 22, ground }: WordmarkProps) {
  return (
    <svg
      className="hg-wordmark"
      data-ground={ground}
      {...logoBox(size)}
      viewBox={LOGO_VIEW_BOX}
      role="img"
      aria-label={PRODUCT_NAME}
    >
      <Sign lineWidth={LOGO.lineWidth} sunRadius={LOGO.sunRadius} />
      <path className="hg-logo-name" d={LOGO.name} />
    </svg>
  );
}

/** The app icon: the sign on its navy square. */
export function LogoTile({ size }: LogoTileProps) {
  return (
    <svg
      className="hg-logo-tile"
      width={size}
      height={size}
      viewBox={TILE_VIEW_BOX}
      role="img"
      aria-label={PRODUCT_NAME}
    >
      <rect
        className="hg-logo-ground"
        x={TILE.x}
        y={TILE.y}
        width={TILE.side}
        height={TILE.side}
        rx={TILE.corner}
      />
      <Sign lineWidth={TILE.lineWidth} sunRadius={TILE.sunRadius} />
    </svg>
  );
}
