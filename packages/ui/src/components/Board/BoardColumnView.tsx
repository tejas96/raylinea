import { useT } from '@raylinea/i18n/react';
import { type ReactNode, useRef } from 'react';
import { cn } from '../../shadcn/cn';
import { MoreButton } from '../Button/MoreButton';
import { useFormat } from '../LanguageProvider/use-format';
import type { BoardColumn } from './Board.types';
import { ToneDot } from './BoardStrip';
import { DROP } from './use-board-drag';
import { HEAD } from './use-shown-columns';

interface BoardColumnViewProps {
  id: string;
  column: BoardColumn<unknown>;
  /** What a card in hand makes of it: a place it may go, the one under it, or neither. */
  drop: 'open' | 'over' | 'closed' | undefined;
  narrow: boolean;
  /** As wide as the board gives it, else the width of a card. */
  fits: boolean;
  /** The card in hand stands here, so it cannot be let go here. */
  home: boolean;
  children: ReactNode;
}

/** One stage. With no card it is a narrow strip, and it opens under a card that may come in. */
export function BoardColumnView({
  id,
  column,
  drop,
  narrow,
  fits,
  home,
  children,
}: BoardColumnViewProps) {
  const t = useT();
  const format = useFormat();
  const frame = useRef<HTMLElement>(null);
  const { key, label, tone, count, sum, about, cards, more } = column;
  const left = count - cards.length;
  return (
    <section
      ref={frame}
      tabIndex={-1}
      aria-labelledby={id}
      {...{ [DROP]: home ? undefined : key }}
      data-drop-state={drop}
      className={cn(
        'rl-focus-target flex flex-col rounded-xl bg-track transition-[width,opacity] data-[drop-state=closed]:opacity-50 data-[drop-state=over]:outline-2 data-[drop-state=over]:outline-ring',
        !fits && (narrow ? 'w-12' : 'w-72'),
      )}
    >
      <div
        {...{ [HEAD]: key }}
        className="sticky -top-1 z-2 overflow-hidden rounded-xl bg-track px-3 py-3"
      >
        <h3
          id={id}
          className={cn(
            'm-0 flex items-center gap-2 font-heading text-sm font-medium whitespace-nowrap',
            narrow && '[writing-mode:vertical-rl]',
            // There a strip has the room for its name as it is read.
            narrow && fits && 'xl:[writing-mode:horizontal-tb]',
          )}
        >
          <ToneDot tone={tone} />
          <span className="min-h-0 min-w-0 truncate">{label}</span>
          <span className="shrink-0 font-sans text-xs font-normal text-muted-foreground tabular-nums">
            {format.number(count)}
          </span>
          {sum === undefined || narrow ? null : (
            <span className="ms-auto shrink-0 font-sans text-xs font-normal text-muted-foreground tabular-nums">
              {sum}
            </span>
          )}
        </h3>
        {about === undefined || narrow ? null : (
          <p className="m-0 mt-1 truncate text-xs text-muted-foreground">{about}</p>
        )}
      </div>
      <ul className="m-0 flex flex-col gap-2 p-2 pt-0">{children}</ul>
      {left <= 0 || more === undefined ? null : (
        <div className="p-2 pt-0">
          <MoreButton
            more={more}
            label={t('board.more', { count: left })}
            failedLabel={t('board.moreFailed')}
            focusAfter={frame}
          />
        </div>
      )}
    </section>
  );
}
