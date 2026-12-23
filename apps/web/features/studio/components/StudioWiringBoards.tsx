'use client';
import type { BoardRow, BoardView, BoxesView, BoxRow } from '@raylinea/data/react';
import { ShellGlyph } from '@raylinea/ui';
import { useEffect, useRef } from 'react';
import { DoneButton, WiringCard, type WiringFacts } from './StudioWiringCard';
import { WiringRow } from './StudioWiringParts';

/** The inverters of a big site, by the board they end at (`T-M05-006`, `E52` `E53`). */

const Opens = () => <ShellGlyph name="chevron-right" size="sm" tone="current" />;

function Board({ row, at, facts }: { row: BoardRow; at: number; facts: WiringFacts }) {
  const { string, big } = facts.words.wiring;
  return (
    <WiringRow
      lead={<ShellGlyph name="layers" size="md" tone="current" />}
      title={big.board(row.nth)}
      line={big.holds(row.boxes, string.panels(row.panels))}
      tone={row.tone}
      end={<Opens />}
      onPress={() => facts.studio.wiring.moves.openBoard(at)}
    />
  );
}

/** Every board, with how many inverters end at it; then the ones that end at none. */
export const WiringBoards = ({
  boards: { rows, boardless },
  facts,
}: {
  boards: NonNullable<BoxesView['boards']>;
  facts: WiringFacts;
}) => (
  <ul className="hg-wiring-list">
    {rows.map((row, at) => (
      <Board key={row.nth} {...{ row, at, facts }} />
    ))}
    {boardless.map((row) => (
      <Box key={row.box} {...{ row, facts }} />
    ))}
  </ul>
);

function Box({ row, facts }: { row: BoxRow; facts: WiringFacts }) {
  const { string, big } = facts.words.wiring;
  return (
    <WiringRow
      lead={<span className="hg-wiring-nth">{row.nth}</span>}
      title={string.panels(row.panels)}
      line={big.strings(row.strings, row.span)}
      tone={row.tone}
      end={<Opens />}
      onPress={() => facts.studio.wiring.moves.openBox(row.box)}
    />
  );
}

/** The inverters of one board, each with its panels and the numbers of its strings. */
export function StudioWiringBoard({ facts, board }: { facts: WiringFacts; board: BoardView }) {
  const { big, marks } = facts.words.wiring;
  const list = useRef<HTMLUListElement>(null);
  const at = board.boxes.findIndex(({ box }) => box === board.near);
  useEffect(() => {
    if (at > 0) list.current?.children[at]?.scrollIntoView({ block: 'center' });
  }, [at]);
  return (
    <WiringCard
      facts={facts}
      part="board"
      title={big.board(board.nth)}
      sub={marks.inverters(board.boxes.length)}
      undo={false}
      onClose={facts.studio.wiring.moves.close}
      foot={{ act: <DoneButton facts={facts} /> }}
    >
      <ul ref={list} className="hg-wiring-list">
        {board.boxes.map((row) => (
          <Box key={row.box} {...{ row, facts }} />
        ))}
      </ul>
    </WiringCard>
  );
}
