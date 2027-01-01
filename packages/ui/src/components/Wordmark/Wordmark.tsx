import { LOGO, LOGO_VIEW_BOX, logoBox, PRODUCT_NAME } from './Wordmark.shapes';
import type { WordmarkProps } from './Wordmark.types';

function Sign({ lineWidth, sunRadius }: { lineWidth: number; sunRadius: number }) {
  return (
    <>
      <path className="hg-logo-line" d={LOGO.line} strokeWidth={lineWidth} />
      <circle className="hg-logo-sun" {...LOGO.sun} r={sunRadius} />
    </>
  );
}

/** The Raylinea logo: the sign and the name. */
export function Wordmark({ size = 22 }: WordmarkProps) {
  return (
    <svg
      className="hg-wordmark"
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
