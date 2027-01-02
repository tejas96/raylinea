import type { CSSProperties } from 'react';
import { useState } from 'react';
import { classNames } from '../../primitives/class-names';
import type { TenantMarkProps } from './TenantHeader.types';
import { isLogoUrl, tenantInitials } from './tenant-initials';

/** Per-instance sizes ride into TenantHeader.css as custom properties. */
type CssVars = CSSProperties & Record<`--${string}`, string>;

interface WebTenantMarkProps extends TenantMarkProps {
  className?: string;
  style?: CSSProperties;
}

function markVars(size: number, radius: number | undefined, style?: CSSProperties): CssVars {
  return {
    '--rl-tenant-mark-size': `${size}px`,
    '--rl-tenant-mark-radius': `${radius ?? Math.round(size * 0.3)}px`,
    '--rl-tenant-mark-type': `${Math.round(size * 0.42)}px`,
    '--rl-tenant-mark-logo-max': `${size * 3.4}px`,
    ...style,
  };
}

/**
 * The fallback monogram. When the name is also rendered beside it the mark is decorative and is
 * hidden from assistive tech; when it stands alone it IS the identity and carries the name.
 * Two elements rather than one with conditional ARIA, so the role and its label always agree.
 */
function Monogram({ name, showName }: { name: string; showName: boolean }) {
  if (showName) {
    return (
      <span className="rl-tenant-mark-monogram" aria-hidden="true">
        {tenantInitials(name)}
      </span>
    );
  }
  return (
    <span className="rl-tenant-mark-monogram" role="img" aria-label={name}>
      {tenantInitials(name)}
    </span>
  );
}

/** Wider than this, a logo is a line of letters: too small to read in a square. */
const SQUARE_MOST = 1.5;

/**
 * A logo is drawn for paper, so it stands on paper in a dark look too. In a square, as beside the
 * name, a wide one gives way to the letters; alone it is shown whole.
 */
function LogoImage({
  logo,
  name,
  showName,
  isSquare,
  onLost,
}: {
  logo: string;
  name: string;
  showName: boolean;
  isSquare: boolean;
  onLost: () => void;
}) {
  const [isWide, setWide] = useState(false);
  const measure = ({ naturalWidth, naturalHeight }: HTMLImageElement) =>
    setWide(naturalWidth > naturalHeight * SQUARE_MOST);
  if (isSquare && isWide) return <Monogram name={name} showName={showName} />;
  return (
    <span data-paper="" className="rl-tenant-mark-paper" data-square={isSquare || undefined}>
      <img
        className="rl-tenant-mark-logo"
        src={logo}
        alt={showName ? '' : name}
        // The server sends the picture with the page, so it can be there before anybody listens.
        ref={(image) => {
          if (image?.complete === true) measure(image);
        }}
        onLoad={({ currentTarget }) => measure(currentTarget)}
        onError={onLost}
      />
    </span>
  );
}

function TenantMarkGlyph({
  logo,
  name,
  showName,
  isSquare,
}: {
  logo: TenantMarkProps['logo'];
  name: string;
  showName: boolean;
  isSquare: boolean;
}) {
  const [notThere, setNotThere] = useState<TenantMarkProps['logo']>(undefined);
  if (isLogoUrl(logo) && logo !== notThere) {
    return (
      <LogoImage
        key={logo}
        logo={logo}
        name={name}
        showName={showName}
        isSquare={isSquare}
        onLost={() => setNotThere(logo)}
      />
    );
  }
  if (logo && !isLogoUrl(logo)) {
    return <span className="rl-tenant-mark-node">{logo}</span>;
  }
  return <Monogram name={name} showName={showName} />;
}

/**
 * The mark + name lockup. Inline, one line, sized for a top bar by default.
 *
 * Identity, never theme: without a logo the monogram is neutral, the same for every tenant.
 */
export function TenantMark({
  logo,
  name,
  size = 32,
  showName = true,
  isSquare = showName,
  meta,
  radius,
  className,
  style,
}: WebTenantMarkProps) {
  return (
    <span className={classNames('rl-tenant-mark', className)} style={markVars(size, radius, style)}>
      <TenantMarkGlyph logo={logo} name={name} showName={showName} isSquare={isSquare} />
      {showName ? (
        <span className="rl-tenant-mark-text">
          <span className="rl-tenant-mark-name">{name}</span>
          {meta === undefined ? null : <span className="rl-tenant-mark-meta">{meta}</span>}
        </span>
      ) : null}
    </span>
  );
}
