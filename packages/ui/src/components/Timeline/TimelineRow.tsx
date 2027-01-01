import { useT } from '@raylinea/i18n/react';
import { useRef } from 'react';
import { type FocusAfter, useFocusWhenLeaving } from '../../primitives/FocusAfter';
import { isPlainPress } from '../../primitives/plain-press';
import { cn } from '../../shadcn/cn';
import { Unfold } from '../../shadcn/unfold';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../LanguageProvider/use-format';
import { Menu } from '../Menu/Menu';
import type { TimelineEntry } from './Timeline.types';

interface TimelineRowProps {
  entry: TimelineEntry;
  /** The hour has a column of its own, before the mark. */
  apart: boolean;
  /** The day's last: the wire ends at it. */
  last: boolean;
  /** What takes the focus when the entry is deleted by its own menu. */
  focusAfter: FocusAfter;
}

/** One entry: when, its mark on the day's wire, and what happened. */
export function TimelineRow({ entry, apart, last, focusAfter }: TimelineRowProps) {
  const t = useT();
  const row = useRef<HTMLDivElement>(null);
  useFocusWhenLeaving(row, focusAfter);
  const format = useFormat();
  const { at, glyph, title, note, more, acts } = entry;
  const hour = (
    <time
      dateTime={at}
      className={cn(
        'text-xs text-muted-foreground tabular-nums',
        apart && 'flex h-7 w-14 shrink-0 items-center',
      )}
    >
      {format.clockAt(at)}
    </time>
  );
  return (
    <Unfold as="li">
      {/* The fold cuts what stands out of it: room over the menu's button and its focus ring. */}
      <div ref={row} data-slot="timeline-row" className="flex gap-3 pe-1 pt-2">
        {apart ? hour : null}
        <span aria-hidden="true" className="flex shrink-0 flex-col items-center">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <ShellGlyph name={glyph} size="sm" tone="current" />
          </span>
          {last ? null : <span className="mt-2 w-px flex-1 bg-input" />}
        </span>
        <div className={cn('flex min-w-0 flex-1 flex-col gap-1', last ? 'pb-1' : 'pb-5')}>
          <div className="flex items-start gap-1">
            <div className="flex min-h-7 min-w-0 flex-col justify-center gap-0.5">
              <RowTitle title={title} link={entry.link} />
              {apart ? null : hour}
            </div>
            {acts === undefined || acts.length === 0 ? null : (
              <span className="-my-1 shrink-0">
                <Menu items={acts} label={t('timeline.acts', { title })} />
              </span>
            )}
          </div>
          {note === undefined ? null : (
            <p
              // Its own way, whatever the page's: a person writes in their own language.
              dir="auto"
              className="m-0 w-fit max-w-prose text-sm text-pretty wrap-anywhere whitespace-pre-line text-muted-foreground"
            >
              {note}
            </p>
          )}
          {more === undefined ? null : <div className="pt-1">{more}</div>}
        </div>
      </div>
    </Unfold>
  );
}

function RowTitle({ title, link }: Pick<TimelineEntry, 'title' | 'link'>) {
  const look = 'text-sm text-pretty wrap-anywhere text-foreground';
  if (link === undefined) return <span className={look}>{title}</span>;
  return (
    <a
      href={link.href}
      className={cn(look, 'self-start rounded-xs no-underline hover:underline')}
      onClick={(event) => {
        if (!isPlainPress(event)) return;
        event.preventDefault();
        link.onOpen();
      }}
    >
      {title}
    </a>
  );
}
