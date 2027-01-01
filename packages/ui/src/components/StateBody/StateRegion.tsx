import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import { Text } from '../../primitives/Text';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { EmptyScene } from '../EmptyScene/EmptyScene';
import type { StateRegionProps } from './StateBody.types';

type WebStateRegionProps = StateRegionProps & { className?: string; style?: CSSProperties };

/** The centred form of a blocked surface that has room (`StateBody.types.ts`). */
export function StateRegion({
  tone,
  glyph,
  scene,
  title,
  message,
  action,
  className,
  style,
}: WebStateRegionProps) {
  return (
    <div className={classNames('rl-state-region', className)} style={style}>
      {scene === undefined ? (
        <span className="rl-state-region-mark rl-tone" data-tone={tone ?? 'neutral'}>
          <ShellGlyph name={tone === 'warning' ? 'alert-circle' : glyph} size="lg" tone="current" />
        </span>
      ) : (
        <EmptyScene name={scene} />
      )}
      {title === undefined || title === null ? null : (
        <Text variant="heading" as="div" align="center">
          {title}
        </Text>
      )}
      {message === undefined || message === null ? null : (
        <Text color="secondary" align="center" className="rl-state-region-message">
          {message}
        </Text>
      )}
      {action ? <div className="rl-state-region-action">{action}</div> : null}
    </div>
  );
}
