import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import type { IconTileProps } from './Card.types';

interface WebIconTileProps extends IconTileProps {
  className?: string;
  style?: CSSProperties;
}

/** A glyph's tile — a soft 6% tint of a semantic/brand colour. */
export function IconTile({
  children,
  color = 'var(--accent)',
  size = 40,
  className,
  style,
}: WebIconTileProps) {
  const vars = {
    '--hg-icon-tile-size': `${size}px`,
    '--hg-icon-tile-color': color,
  } as CSSProperties;
  return (
    <span className={classNames('hg-icon-tile', className)} style={{ ...vars, ...style }}>
      {children}
    </span>
  );
}
