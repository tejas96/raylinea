import { type ReactNode, useRef } from 'react';
import { type FocusAfter, useFocusAfter } from '../../primitives/FocusAfter';
import { cn } from '../../shadcn/cn';
import { Button } from '../Button';
import { useFormat } from '../MarketProvider';
import type { BoardColumn, BoardMore, BoardWords } from './Board.types';
import { ToneDot } from './BoardStrip';
import { DROP } from './use-board-drag';
import { HEAD } from './use-shown-columns';

interface BoardColumnViewProps {
  id: string;
  column: BoardColumn<unknown>;
  /** What a card in hand makes of it: a place it may go, the one under it, or neither. */
  drop: 'open' | 'over' | 'closed' | undefined;
  /** The card in hand stands here, so it cannot be let go here. */
  home: boolean;
  words: BoardWords;
  children: ReactNode;
}

/** One stage. With no card it is a narrow strip, and it opens under a card that may come in. */
export function BoardColumnView({ id, column, drop, home, words, children }: BoardColumnViewProps) {
  const format = useFormat();
  const frame = useRef<HTMLElement>(null);
  const { key, label, tone, count, sum, cards, more } = column;
  const narrow = count === 0 && drop !== 'over';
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
        narrow ? 'w-12' : 'w-72',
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
      </div>
      <ul className="m-0 flex flex-col gap-2 p-2 pt-0">{children}</ul>
      {left <= 0 || more === undefined ? null : (
        <MoreCards {...more} left={left} words={words} focusAfter={frame} />
      )}
    </section>
  );
}

interface MoreCardsProps extends BoardMore {
  left: number;
  words: BoardWords;
  focusAfter: FocusAfter;
}

/** The way to the cards not read yet. It leaves with the last of them. */
function MoreCards({ onMore, loading, failed, left, words, focusAfter }: MoreCardsProps) {
  const leaving = useFocusAfter(focusAfter);
  return (
    <div className="grid gap-1 p-2 pt-0">
      <span role="status" className="px-1 text-xs text-muted-foreground empty:hidden">
        {failed && !loading ? words.moreFailed : null}
      </span>
      <Button variant="ghost" size="sm" fullWidth loading={loading} onClick={leaving(onMore)}>
        {failed ? words.retry : words.more(left)}
      </Button>
    </div>
  );
}
