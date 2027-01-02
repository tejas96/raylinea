import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { LayoutGroup } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import { SlideBox } from '../../primitives/SlideBox';
import { useReducedMotion } from '../../primitives/use-reduced-motion';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import { dropStateOf, isNarrow, moveItems, sharedTracks } from './Board.logic';
import type { BoardColumn, BoardProps } from './Board.types';
import { BoardCard } from './BoardCard';
import { BoardColumnView } from './BoardColumnView';
import { BoardStrip } from './BoardStrip';
import { useBoardDrag } from './use-board-drag';
import { HEAD, useShownColumns } from './use-shown-columns';

export function Board<Card, Stage extends string>({
  columns: read,
  empty,
  ...board
}: BoardProps<Card, Stage>) {
  const t = useT();
  return (
    <ReadFrame read={read} isNone={isNone} empty={empty} failed={t('list.failed')}>
      {(columns) =>
        columns === null ? (
          <WaitingBoard label={board.label} />
        ) : (
          <BoardColumns {...board} columns={columns} />
        )
      }
    </ReadFrame>
  );
}

const isNone = (columns: readonly { count: number }[]) => columns.every(({ count }) => count === 0);

type BoardColumnsProps<Card, Stage extends string> = Omit<
  BoardProps<Card, Stage>,
  'columns' | 'empty'
> & {
  columns: readonly BoardColumn<Card, Stage>[];
};

function BoardColumns<Card, Stage extends string>({
  label,
  columns,
  keyOf,
  nameOf,
  hrefOf,
  body,
  face,
  onOpen,
  movesOf,
  onMove,
  acts,
  fits = false,
}: BoardColumnsProps<Card, Stage>) {
  const t = useT();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const hand = useBoardDrag<Stage>(box);
  // As the last read has it: another person may move the card while it is in hand.
  const home =
    hand.drag === null
      ? undefined
      : columns.find(({ cards }) => cards.some((card) => keyOf(card) === hand.drag?.card))?.key;
  const shown = useShownColumns(box, columns.map(({ key }) => key).join(' '));
  // The row over the board neither comes nor goes under a card in hand: the board would jump.
  const [strip, setStrip] = useState(false);
  const cut = shown !== null && shown.size < columns.length;
  if (hand.drag === null && strip !== cut) setStrip(cut);
  const { ask, said } = useMoved(box, columns, keyOf, nameOf);

  const looks = columns.map((column) => {
    const drop = dropStateOf(hand.drag, column.key, column.key === home);
    return { drop, narrow: isNarrow(column, drop) };
  });

  const move = (card: Card, to: Stage, byKeys: boolean) => {
    ask({ card: keyOf(card), to, byKeys });
    onMove(card, to);
  };

  return (
    <LayoutGroup id={id}>
      {shown === null || !strip || fits ? null : (
        <BoardStrip
          label={t('board.columns')}
          columns={columns}
          shown={shown}
          over={hand.drag?.over ?? null}
          home={home}
          onColumn={(key) =>
            box.current?.querySelector(`[${HEAD}="${CSS.escape(key)}"]`)?.scrollIntoView({
              behavior: calm ? 'auto' : 'smooth',
              block: 'nearest',
              inline: 'start',
            })
          }
        />
      )}
      <section aria-label={label}>
        <SlideBox
          ref={box}
          className="grid h-[calc(100dvh-var(--header-h)-var(--sp-16)*2)] min-h-96 scroll-px-1 scroll-pt-11 auto-cols-max grid-flow-col gap-3 overflow-auto overscroll-x-contain p-1 select-none [--board-column:--spacing(64)] [--board-strip:--spacing(12)] md:[--board-column:--spacing(36)] xl:[--board-column:--spacing(31)] xl:[--board-strip:minmax(--spacing(28),1fr)]"
          style={
            fits
              ? { gridTemplateColumns: sharedTracks(looks.map(({ narrow }) => narrow)) }
              : undefined
          }
        >
          {columns.map((column, at) => (
            <BoardColumnView
              key={column.key}
              id={`${id}-${column.key}`}
              column={column}
              fits={fits}
              drop={looks[at]?.drop}
              narrow={looks[at]?.narrow === true}
              home={column.key === home}
            >
              {column.cards.map((card) => {
                const to = movesOf(card);
                const name = nameOf(card);
                return (
                  <BoardCard
                    key={keyOf(card)}
                    id={keyOf(card)}
                    name={name}
                    href={hrefOf(card)}
                    face={face?.(card)}
                    acts={[
                      ...moveItems(columns, to, t, (key) => move(card, key, true)).map((act) => ({
                        ...act,
                        icon: <ShellGlyph name="arrow-right" size="sm" />,
                      })),
                      ...(acts?.(card) ?? []),
                    ]}
                    actsLabel={t('list.acts', { name })}
                    moves={to.length > 0}
                    onOpen={() => onOpen(card)}
                    onDragStart={(point) => hand.start(keyOf(card), to, point)}
                    onDrag={hand.move}
                    onDragEnd={() => {
                      const over = hand.end();
                      if (over !== null) move(card, over, false);
                    }}
                  >
                    {body(card)}
                  </BoardCard>
                );
              })}
            </BoardColumnView>
          ))}
        </SlideBox>
      </section>
      <span role="status" className="rl-spoken-only">
        {said}
      </span>
    </LayoutGroup>
  );
}

interface Asked {
  card: string;
  to: string;
  /** Moved from its menu, so the keyboard goes with it. */
  byKeys: boolean;
}

/**
 * Says a move once the caller's read shows it. A card that moved is a new element in another column,
 * so the focus its menu's button had is given to it there.
 */
function useMoved<Card>(
  box: { readonly current: HTMLElement | null },
  columns: readonly BoardColumn<Card>[],
  keyOf: (card: Card) => string,
  nameOf: (card: Card) => string,
) {
  const t = useT();
  const [asked, ask] = useState<Asked | null>(null);
  const [said, say] = useState<TranslatedText | null>(null);
  useEffect(() => {
    if (asked === null) return;
    const column = columns.find(({ key }) => key === asked.to);
    const card = column?.cards.find((each) => keyOf(each) === asked.card);
    if (column === undefined || card === undefined) return;
    say(t('board.moved', { name: nameOf(card), stage: column.label }));
    ask(null);
    if (!asked.byKeys || !isFocusLost()) return;
    box.current
      ?.querySelector<HTMLElement>(`[data-board-card="${CSS.escape(asked.card)}"]`)
      ?.focus();
  }, [asked, columns, keyOf, nameOf, t, box]);
  return { ask, said };
}

/**
 * Whether the focus left with the menu that moved the card, or is still in it as it closes. The read
 * may answer late, or never: a focus the person moved elsewhere meanwhile is not taken back.
 */
function isFocusLost(): boolean {
  const now = document.activeElement;
  return now === null || now === document.body || now.closest('[role="menu"]') !== null;
}

/** Four columns of a wait, a card fewer in each. */
function WaitingBoard({ label }: { label: BoardProps<unknown>['label'] }) {
  return (
    <section aria-label={label} aria-busy="true" className="flex gap-3 overflow-hidden p-1">
      {[4, 3, 2, 1].map((cards) => (
        <div key={cards} className="flex w-72 shrink-0 flex-col gap-2 rounded-xl bg-track p-2">
          <span className="m-2 block h-4 w-1/2 rounded-sm bg-border" />
          {Array.from({ length: cards }, (_, card) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: bars of a wait, all alike
            <span key={card} className="rl-board-card grid gap-2.5 rounded-lg p-3">
              <span className="rl-skeleton block h-3.5 w-2/3" />
              <span className="rl-skeleton block h-3 w-1/2" />
            </span>
          ))}
        </div>
      ))}
    </section>
  );
}
