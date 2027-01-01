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
        className="rl-tenant-mark-logo"
        src={logo}
        alt={showName ? '' : name}
        onError={() => setNotThere(logo)}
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
  meta,
  radius,
  className,
  style,
}: WebTenantMarkProps) {
  return (
    <span className={classNames('rl-tenant-mark', className)} style={markVars(size, radius, style)}>
      <TenantMarkGlyph logo={logo} name={name} showName={showName} />
      {showName ? (
        <span className="rl-tenant-mark-text">
          <span className="rl-tenant-mark-name">{name}</span>
          {meta === undefined ? null : <span className="rl-tenant-mark-meta">{meta}</span>}
        </span>
      ) : null}
    </span>
  );
}
