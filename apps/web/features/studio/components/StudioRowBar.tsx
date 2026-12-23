'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { RowInBar, RowMoves } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph, type ShellGlyphName, useFormat } from '@raylinea/ui';
import { useHeldWord } from '../hooks/use-held-word';

interface BarFacts {
  readonly row: RowInBar;
  readonly moves: RowMoves;
  readonly words: StudioCanvasWords['panel'];
  readonly phone: boolean;
}

/** What is in hand: a row of so many panels, or so many rows. */
export const rowsName = (row: Pick<RowInBar, 'rows' | 'count'>, words: BarFacts['words']) =>
  row.rows > 1 ? words.rowsOf(row.rows) : words.rowOf(row.count);

/**
 * Whether the rows lie flat on their roof: tilted up from a roof of sheets or tiles, they stand on a frame
 * as any other row does.
 */
export const liesFlat = ({ hold, tiltDeg }: Pick<RowInBar, 'hold' | 'tiltDeg'>): boolean =>
  hold === 'flat_on' && tiltDeg === 0;

/** How the roof holds the rows, in their bar and over their numbers; `null` where no one word says it. */
export const holdSaid = (row: Pick<RowInBar, 'hold' | 'tiltDeg'>) =>
  row.hold === 'flat_on' && !liesFlat(row) ? null : row.hold;

/** While a hand holds the row, or its panels have their − and +: one line, so the roof keeps the screen. */
function RowLine({ row, moves, words, phone }: BarFacts) {
  if (row.mode === 'panels') {
    return (
      <span className="hg-panels-pill hg-row-line" data-mode="panels">
        <span>{words.rowTouch(phone)}</span>
        <b aria-live="polite">{words.panels(row.inAll)}</b>
        <Button variant="primary" size="md" onClick={() => moves.setMode('row')}>
          {words.rowDone}
        </Button>
      </span>
    );
  }
  return (
    <span className="hg-panels-pill hg-row-line">
      {row.holds === 'move' && row.rows === 1 ? (
        <span>{words.rowDrag(phone)}</span>
      ) : (
        <b>{words.panels(row.count)}</b>
      )}
    </span>
  );
}

/** Several rows are to be picked and none is yet: what the press does, *Pick all*, and the way out. */
export function StudioPickPill({
  moves,
  onClose,
  close,
  words,
  phone,
}: Omit<BarFacts, 'row'> & { onClose: () => void; close: TranslatedText }) {
  return (
    <span className="hg-panels-pill hg-row-line" data-mode="pick">
      <span>{words.pickAsk(phone)}</span>
      <Button variant="secondary" size="md" onClick={moves.pickAll}>
        {words.pickAll}
      </Button>
      <IconButton label={close} variant="ghost" onClick={onClose}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </span>
  );
}

interface Act {
  readonly label: TranslatedText;
  readonly glyph: ShellGlyphName;
  readonly onClick: () => void;
  readonly disabled?: boolean;
  readonly pressed?: boolean;
}

/** Every act the bar holds, in order; a locked row takes only a copy and its lock. */
function actsOf({ row, moves, words, picking }: BarFacts & { picking: boolean }): readonly Act[] {
  const { locked: disabled, splits } = row;
  const one = row.rows === 1;
  const panels = { label: words.rowPanels, glyph: 'grid-plus', disabled } as const;
  const split = { label: words.rowSplit, glyph: 'columns', disabled: disabled || !splits } as const;
  return [
    ...(picking
      ? [{ label: words.pickAll, glyph: 'check-check', onClick: moves.pickAll } as const]
      : []),
    ...(one ? [{ ...panels, onClick: () => moves.setMode('panels') }] : []),
    { label: words.rowNumbers, glyph: 'ruler', disabled, onClick: () => moves.setMode('numbers') },
    { label: words.rowOther, glyph: 'solar-panel', disabled, onClick: moves.otherPanel },
    { label: words.rowTurn, glyph: 'turn', disabled, onClick: moves.quarterTurn },
    { label: words.rowCopy, glyph: 'copy', onClick: moves.copyRow },
    ...(one ? [{ ...split, onClick: moves.splitRow }] : []),
    {
      label: one ? words.rowDelete : words.rowsDelete,
      ...{ glyph: 'trash', disabled, onClick: moves.deleteRow },
    },
    // Last, under a phone's ×: a finger that misses × never deletes a row.
    {
      label: words.rowLock,
      glyph: 'lock',
      pressed: disabled,
      onClick: () => moves.lockRow(!disabled),
    },
  ];
}

/**
 * The row in hand at the foot: how many panels, what size and tilt, how the roof
 * holds them, and every act a hand on the model does not do — its panels one by one, another panel, a
 * quarter turn, a copy, a split, Delete and the lock. Of several rows (S31) each act is for them all. A
 * held finger says an act's word and does nothing. On a phone the tools are away: Undo stands here.
 */
export function StudioRowBar(
  facts: BarFacts & {
    readonly picking: boolean;
    readonly close: TranslatedText;
    readonly onClose: () => void;
    /** Beside the tools, which have their own, `null`. */
    readonly undo: { readonly label: TranslatedText; readonly onPress: () => void } | null;
  },
) {
  const { row, words, undo } = facts;
  const format = useFormat();
  const spoken = useHeldWord();
  if (row.mode === 'panels' || row.holds !== null) return <RowLine {...facts} />;
  const name = rowsName(row, words);
  const kwp = format.number(row.kwp);
  return (
    <fieldset className="hg-studio-object-bar hg-row-bar" aria-label={name} data-acts {...spoken}>
      <span className="hg-row-bar-head">
        {undo === null ? null : (
          <IconButton label={undo.label} variant="ghost" onClick={undo.onPress}>
            <ShellGlyph name="undo" size="md" />
          </IconButton>
        )}
        <span className="hg-studio-object-bar-name">
          {name}
          <span className="hg-studio-object-bar-size">
            {words.rowHeld(
              row.rows > 1
                ? words.rowsFigures(row.count, kwp)
                : words.rowFigures(kwp, liesFlat(row) ? null : format.number(row.tiltDeg)),
              holdSaid(row),
            )}
          </span>
        </span>
      </span>
      {actsOf(facts).map(({ glyph, ...act }) => (
        <span key={glyph} className="hg-tip" data-tip={act.label}>
          <IconButton {...act}>
            <ShellGlyph name={glyph} size="md" />
          </IconButton>
        </span>
      ))}
      <span className="hg-row-bar-close">
        <IconButton label={facts.close} variant="ghost" onClick={facts.onClose}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </span>
    </fieldset>
  );
}
