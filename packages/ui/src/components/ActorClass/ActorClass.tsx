import type { CSSProperties, ReactNode } from 'react';
import { isValidElement } from 'react';
import { classNames } from '../../primitives/class-names';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { nearestGlyphSize } from '../AppShell/ShellGlyph.logic';
import { ACTOR_GLYPH } from './ActorClass.logic';
import type { ActorClassName, ActorClassProps, ActorClassSpec } from './ActorClass.types';
import { ACTOR_CLASSES, actorClassOptions, actorWords } from './ActorClass.types';

interface WebActorClassProps extends ActorClassProps {
  className?: string;
  style?: CSSProperties;
}

/** The class's glyph. The agent's is a gradient object, not an outlined icon (ICONOGRAPHY). */
export function ActorGlyph({
  actorClass = 'system',
  size = 13,
}: {
  actorClass?: ActorClassName;
  size?: number;
}) {
  if (actorClass === 'agent') {
    const vars = { '--hg-actor-glyph-size': `${size - 2}px` } as CSSProperties;
    return <span aria-hidden="true" className="hg-actor-glyph-agent" style={vars} />;
  }
  const glyph = ACTOR_CLASSES[actorClass].glyph;
  return (
    <span className="hg-actor-glyph">
      <ShellGlyph name={ACTOR_GLYPH[glyph]} size={nearestGlyphSize(size)} tone="current" />
    </span>
  );
}

/**
 * Who or what did this, in words, with a glyph as the second channel. `form="origin"` plus `verb`
 * is how a human reopen stays distinguishable from an automatic resurface.
 */
export function ActorClass({
  actorClass = 'system',
  actor,
  form = 'stream',
  verb,
  rule,
  words,
  size = 12,
  color = 'var(--text-secondary)',
  className,
  style,
}: WebActorClassProps) {
  const descriptor = ACTOR_CLASSES[actorClass];
  const vars = { '--hg-actor-fs': `${size}px`, color } as CSSProperties;
  return (
    <span className={classNames('hg-actor-class', className)} style={{ ...vars, ...style }}>
      <span className="hg-actor-class-mark" data-tone={descriptor.tone}>
        <ActorGlyph actorClass={actorClass} size={size + 1} />
      </span>
      <span className="hg-actor-class-words">
        {actorWords({ actorClass, actor, form, verb, rule, words })}
      </span>
    </span>
  );
}

/** Accepts a spec object or a ready node — so every host offers one prop. */
export function renderActorClass(
  spec?: ActorClassSpec,
  extra?: Partial<ActorClassProps>,
): ReactNode {
  if (spec === undefined) return null;
  if (isValidElement(spec)) return spec;
  return <ActorClass {...spec} {...extra} />;
}

ActorClass.options = actorClassOptions;
ActorClass.classes = ACTOR_CLASSES;
ActorClass.Glyph = ActorGlyph;
