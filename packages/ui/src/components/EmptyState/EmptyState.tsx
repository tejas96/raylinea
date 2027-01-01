import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import { EmptyScene } from '../EmptyScene/EmptyScene';
import type { EmptyStateProps } from './EmptyState.types';

interface WebEmptyStateProps extends EmptyStateProps {
  className?: string;
  style?: CSSProperties;
}

/** Empty state: a calm line drawing, or an icon tile. */
export function EmptyState({
  icon,
  scene,
  title,
  description,
  action,
  className,
  style,
}: WebEmptyStateProps) {
  return (
    <div className={classNames('rl-empty-state', className)} style={style}>
      <div className="rl-empty-state-art">
        {/* No glyph, no tile. The rule forbids inventing imagery, so a caller with no honest icon
            must be able to omit it — an unguarded container renders a blank tile. */}
        {scene === undefined ? null : <EmptyScene name={scene} />}
        {icon && scene === undefined ? <span className="rl-empty-state-icon">{icon}</span> : null}
      </div>
      <h3 className="rl-empty-state-title">{title}</h3>
      {description ? <p className="rl-empty-state-description">{description}</p> : null}
      {action ? <div className="rl-empty-state-action">{action}</div> : null}
    </div>
  );
}
