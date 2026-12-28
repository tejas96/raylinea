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
    '--hg-tenant-mark-size': `${size}px`,
    '--hg-tenant-mark-radius': `${radius ?? Math.round(size * 0.3)}px`,
    '--hg-tenant-mark-type': `${Math.round(size * 0.42)}px`,
    '--hg-tenant-mark-logo-max': `${size * 3.4}px`,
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
      <span className="hg-tenant-mark-monogram" aria-hidden="true">
        {tenantInitials(name)}
      </span>
    );
  }
  return (
    <span className="hg-tenant-mark-monogram" role="img" aria-label={name}>
      {tenantInitials(name)}
    </span>
  );
}

function TenantMarkGlyph({
  logo,
  name,
  showName,
}: {
  logo: TenantMarkProps['logo'];
  name: string;
  showName: boolean;
}) {
  const [notThere, setNotThere] = useState<TenantMarkProps['logo']>(undefined);
  if (isLogoUrl(logo) && logo !== notThere) {
    return (
      <img
        className="hg-tenant-mark-logo"
        src={logo}
        alt={showName ? '' : name}
        onError={() => setNotThere(logo)}
      />
    );
  }
  if (logo && !isLogoUrl(logo)) {
    return <span className="hg-tenant-mark-node">{logo}</span>;
  }
  return <Monogram name={name} showName={showName} />;
}

/**
 * The mark + name lockup. Inline, one line, sized for a top bar by default.
 *
 * Identity, never theme. The fallback monogram fills with `--tenant-mark` where a surface sets it,
 * and is neutral where none does, so the operator chrome looks the same for every tenant. The
 * monogram is a fill WITH LETTERS ON IT: a surface that sets the token checks the contrast first.
 */
export function TenantMark({
  logo,
  name,
  size = 32,
  showName = true,
  meta,
  radius,
  className,
  style,
}: WebTenantMarkProps) {
  return (
    <span className={classNames('hg-tenant-mark', className)} style={markVars(size, radius, style)}>
      <TenantMarkGlyph logo={logo} name={name} showName={showName} />
      {showName ? (
        <span className="hg-tenant-mark-text">
          <span className="hg-tenant-mark-name">{name}</span>
          {meta === undefined ? null : <span className="hg-tenant-mark-meta">{meta}</span>}
        </span>
      ) : null}
    </span>
  );
}
