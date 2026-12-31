import { DRAWING_WHOLE } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import type { DrawingSheet } from './drawing-marks';
import { type Block, notesBlock, saidBlock, stackHigh, stackOf } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { ChangesTold } from './site-changes';

/** The sheets of G-01 after the cover, only of a set as built: each change, where it is drawn, and those that a person wrote. */

const COLUMNS = 3;
const APART = 6;
/** The lists keep clear of the frame. */
const BODY = {
  ...{ x: DRAWING_WHOLE.x + APART, w: DRAWING_WHOLE.w - 2 * APART },
  ...{ y: DRAWING_WHOLE.y + 2, h: DRAWING_WHOLE.h - 2 - APART },
};
const COLUMN_W = (BODY.w - APART * (COLUMNS - 1)) / COLUMNS;
const TOP = BODY.y + HEADING_H;
const COLUMN_H = BODY.h - HEADING_H;

/** A list in blocks that each stand in a column: so many of its lines as there is room for. `none`: what it says when it is empty. */
function blocksOf(title: string, notes: readonly string[], none: string): readonly Block[] {
  if (notes.length === 0) return [saidBlock(title, none)];
  const blocks: Block[] = [];
  for (let from = 0; from < notes.length; ) {
    let to = notes.length;
    const blockTo = () => notesBlock(title, notes.slice(from, to), COLUMN_W, from);
    while (to > from + 1 && blockTo().h > COLUMN_H) to -= 1;
    blocks.push(blockTo());
    from = to;
  }
  return blocks;
}

function columnsOf(blocks: readonly Block[]): readonly (readonly Block[])[] {
  const columns: Block[][] = [];
  for (const block of blocks) {
    const last = columns.at(-1);
    if (last !== undefined && stackHigh([...last, block]) <= COLUMN_H) last.push(block);
    else columns.push([block]);
  }
  return columns;
}

export function changesDrawing(
  { inDesign, byHand }: ChangesTold,
  { built }: Pick<DrawingWords, 'built'>,
): readonly DrawingSheet[] {
  const drawn = (inDesign?.changes ?? []).map((change) =>
    built.onSheets(built.change(change), change.codes),
  );
  const written = byHand.map(({ text, codes }) => built.onSheets(text, codes));
  const columns = columnsOf([
    ...(inDesign === null ? [] : blocksOf(built.inDesign, drawn, built.none)),
    ...blocksOf(built.byHand, written, built.noneByHand),
  ]);
  const since = inDesign?.since ?? null;
  const under = since === null ? built.noBase : built.since(since.version, since.day);
  return Array.from({ length: Math.ceil(columns.length / COLUMNS) }, (_, sheet) => ({
    ...{ code: 'G-01' as const, views: [] },
    page: [
      ...headingDrawn(built.title, under, BODY),
      ...columns.slice(sheet * COLUMNS, (sheet + 1) * COLUMNS).flatMap((blocks, i) =>
        stackOf(blocks, {
          ...{ x: BODY.x + i * (COLUMN_W + APART), y: TOP, w: COLUMN_W },
        }),
      ),
    ],
  }));
}
