'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import { type KeyboardEvent, type ReactNode, type Ref, useEffect, useRef } from 'react';

/**
 * The frame of a line-up sheet: the studio's short sheet at the foot — the roof
 * sheet's own, so nothing is new to learn — with its title, its one line, × and its foot of acts.
 * The picture's line-up and the road view's are both this frame, each with its own rows. It takes
 * the focus when it opens. On a phone it spans the foot, and Back to automatic stands beside the
 * line.
 */
export function StudioLineUpFrame({
  footRef,
  phone,
  title,
  line,
  back,
  close,
  main,
  children,
  className,
  onKeyDown,
}: {
  /** The foot the camera measures: the sheet holds it. */
  footRef: Ref<HTMLDivElement> | null;
  phone: boolean;
  title: TranslatedText;
  line: TranslatedText;
  /** Back to automatic: beside the line on a phone, at the foot's start on a wide screen. */
  back: ReactNode;
  close: { readonly label: TranslatedText; readonly onPress: () => void };
  /** The foot's main acts, Done last. */
  main: ReactNode;
  /** The sheet's own rows. */
  children: ReactNode;
  /** The sheet's own place among the studio's parts. */
  className?: string;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
}) {
  const heading = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <div
      ref={footRef}
      className={`hg-studio-glass hg-roof-sheet hg-line-up-sheet${className === undefined ? '' : ` ${className}`}`}
      data-room={phone ? 'phone' : 'desktop'}
      role="dialog"
      aria-label={title}
      onKeyDown={onKeyDown}
    >
      <div className="hg-roof-sheet-head">
        <span className="hg-roof-sheet-names hg-line-up-names">
          <span ref={heading} className="hg-roof-sheet-title hg-focus-target" tabIndex={-1}>
            {title}
          </span>
          <span className="hg-line-up-line">
            <span className="hg-roof-sheet-line" role="status">
              {line}
            </span>
            {phone ? back : null}
          </span>
        </span>
        <span className="hg-roof-sheet-close">
          <IconButton label={close.label} variant="ghost" onClick={close.onPress}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </span>
      </div>
      {children}
      <div className="hg-roof-sheet-acts hg-line-up-acts">
        {phone ? null : back}
        <span className="hg-line-up-main">{main}</span>
      </div>
    </div>
  );
}
