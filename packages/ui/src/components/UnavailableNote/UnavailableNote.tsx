import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import type { ShellGlyphSize } from '../AppShell/AppShell.types';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { UnavailableNoteProps } from './UnavailableNote.types';
import { isBlockedState, SURFACE_STATES } from './UnavailableNote.types';

interface WebUnavailableNoteProps extends UnavailableNoteProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * A slashed circle: "not applicable here". Deliberately NOT the warning triangle/exclamation that
 * `error` uses — the mark is the second channel and it must not read as a fault.
 */
function Glyph({ size }: { size: ShellGlyphSize }) {
  return <ShellGlyph name="blocked" size={size} tone="current" />;
}

/**
 * THE FOURTH STATE, and the one renderer of it. An error says *something went wrong*; unavailable
 * says *this was never going to be here, and that is fine* — a different sentence, a different
 * tone and NO RETRY, EVER. It is not `empty` either: empty means "none yet", which invites; this
 * never invites.
 */
function UnavailableNoteBase({
  title,
  message,
  detail,
  icon,
  action,
  variant = 'note',
  align,
  className,
  style,
}: WebUnavailableNoteProps) {
  const region = variant === 'region';
  const centred = align === undefined ? region : align === 'center';

  if (region) {
    return (
      <div className={classNames('hg-unavailable-note-region', className)} style={style}>
        <span className="hg-unavailable-note-mark" data-size="region">
          {icon ?? <Glyph size="lg" />}
        </span>
        <div className="hg-unavailable-note-title">{title}</div>
        {message !== undefined ? (
          <div className="hg-unavailable-note-message">{message}</div>
        ) : null}
        {detail !== undefined ? <div className="hg-unavailable-note-detail">{detail}</div> : null}
        {/* Never a retry. A forward action goes somewhere else. */}
        {action !== undefined ? <div className="hg-unavailable-note-action">{action}</div> : null}
      </div>
    );
  }

  return (
    <div
      className={classNames('hg-unavailable-note', className)}
      data-align={centred ? 'center' : 'start'}
      style={style}
    >
      <span className="hg-unavailable-note-mark" data-size="note">
        {icon ?? <Glyph size="dense" />}
      </span>
      <div className="hg-unavailable-note-lines">
        <p className="hg-unavailable-note-line">
          <strong className="hg-unavailable-note-subject">
            {title}
            {message !== undefined ? ' — ' : ''}
          </strong>
          {message}
        </p>
        {detail !== undefined ? <span className="hg-unavailable-note-detail">{detail}</span> : null}
        {action}
      </div>
    </div>
  );
}

/** The `.states` / `.isBlockedState` statics the DS attaches to the component. */
/* `displayName` because the function is named `UnavailableNoteBase`. */
export const UnavailableNote = Object.assign(UnavailableNoteBase, {
  displayName: 'UnavailableNote',
  states: SURFACE_STATES,
  isBlockedState,
});
