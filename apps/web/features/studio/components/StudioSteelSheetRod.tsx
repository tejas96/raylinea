'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { type SteelBarActs, steelLengthTypingOf } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph, type ShellGlyphName, useFormat } from '@raylinea/ui';
import { type ReactNode, type Ref, useState } from 'react';
import { steelLookSaid } from './StudioSteelLook';
import { StudioSteelNumber } from './StudioSteelNumber';
import { SteelPartAct } from './StudioSteelPart';
import { type SheetStudio, StudioSteelSheetFrame } from './StudioSteelSheetFrame';

/** A press on an arrow moves the rod this far. */
const NUDGE_M = 0.05;

type Rod = Extract<SteelBarActs, { kind: 'rod' }>;
type RodPage = 'pill' | 'height' | 'move';

/** The picked rod in the bar's own place (`E24`): its name, where it stands, its acts, Undo and Done. */
function RodPill({
  title,
  sub,
  over,
  studio,
  words,
  footRef,
  onPage,
}: {
  title: TranslatedText;
  sub: TranslatedText;
  over: ReactNode;
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
  onPage: (page: RodPage) => void;
}) {
  const { hand } = words.steel;
  const own = words.steel.rows.act;
  const editable = studio.editing.kind === 'editor';
  const look = steelLookSaid(studio.editing, words);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-steel-bar hg-steel-picked"
      data-part="steel-rod"
      data-acts={editable}
      aria-live="polite"
    >
      <span className="hg-steel-picked-name">
        <span className="hg-steel-picked-said">
          <b>{title}</b>
          <small>{sub}</small>
          {over}
        </span>
      </span>
      {editable ? (
        <span className="hg-steel-picked-acts" role="toolbar" aria-label={title}>
          <SteelPartAct
            glyph="chevrons-up-down"
            label={hand.act.height}
            onPress={() => onPage('height')}
          />
          <SteelPartAct glyph="move" label={own.move} onPress={() => onPage('move')} />
          <SteelPartAct
            glyph="trash"
            label={hand.act.out}
            onPress={studio.steel.hand.moves.rodDrop}
          />
        </span>
      ) : null}
      {look === null ? null : <span className="hg-steel-picked-look">{look}</span>}
      <span className="hg-steel-picked-end">
        {editable ? (
          <IconButton
            label={words.undo}
            variant="ghost"
            disabled={!studio.canUndo}
            onClick={studio.moves.undo}
          >
            <ShellGlyph name="undo" size="md" />
          </IconButton>
        ) : null}
        <Button variant="primary" size="md" onClick={studio.steel.moves.close}>
          {words.steel.done}
        </Button>
      </span>
    </section>
  );
}

/**
 * A lightning rod: the Panels step's own rod, on its own foot beside
 * the row, never on the frame, with its own pit. It opens as the picked part does, in the bar's place —
 * which rod of the design it is, how far it stands from the row, *Height*, *Move it*, *Delete* — and
 * *Height* or *Move it* opens its own sheet, with the way back to the pill. The row's two earth points
 * stand on the steel.
 */
export function StudioSteelSheetRod({
  rod,
  studio,
  words,
  footRef,
}: {
  rod: Rod;
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const own = words.steel.rows.act;
  const { moves } = studio.steel.hand;
  const [page, setPage] = useState<{ readonly rod: string; readonly on: RodPage }>({
    rod: rod.id,
    on: 'pill',
  });
  // Another rod opens on its own pill.
  const on = page.rod === rod.id ? page.on : 'pill';
  const open = (next: RodPage) => setPage({ rod: rod.id, on: next });
  const far = rod.fromRowM === null ? null : format.steelLength(rod.fromRowM, studio.units);
  const title = own.rodName(rod.n);
  const sub = own.rodSaid(far);
  const overSaid =
    rod.overM === null
      ? null
      : own.rodOver(format.steelLength(Math.abs(rod.overM), studio.units), rod.overM < 0);
  const lower = rod.overM !== null && rod.overM < 0;
  const inWalk = rod.walk === null ? null : own.rodWalk(rod.walk);
  if (on === 'pill') {
    const over = (
      <>
        {overSaid === null ? null : <small data-warn={lower}>{overSaid}</small>}
        {inWalk === null ? null : <small data-warn={true}>{inWalk}</small>}
      </>
    );
    return <RodPill onPage={open} {...{ title, sub, over, studio, words, footRef }} />;
  }
  // A nudge goes as far as a wall or the roof's edge; there its arrow stands off.
  const nudges: readonly [ShellGlyphName, TranslatedText, number, number, boolean][] = [
    ['chevron-up', own.north, 0, NUDGE_M, rod.free.north],
    ['arrow-down', own.south, 0, -NUDGE_M, rod.free.south],
    ['chevron-left', own.west, -NUDGE_M, 0, rod.free.west],
    ['chevron-right', own.east, NUDGE_M, 0, rod.free.east],
  ];
  return (
    <StudioSteelSheetFrame
      name="rod"
      title={title}
      sub={sub}
      scope={null}
      back={{ label: words.back, onPress: () => open('pill') }}
      {...{ studio, words, footRef }}
    >
      {overSaid === null ? null : (
        <p className="hg-steel-hand-line" data-warn={lower}>
          {overSaid}
        </p>
      )}
      {inWalk === null ? null : (
        <p className="hg-steel-hand-line" data-warn={true}>
          {inWalk}
        </p>
      )}
      {on === 'height' ? (
        <StudioSteelNumber
          name={own.rodHeight}
          length={rod.height}
          units={studio.units}
          typing={steelLengthTypingOf(studio.units)}
          words={{ slideIt: words.slideIt, typeIt: words.typeIt, marks: words.steel.marks }}
          onSet={moves.rodHeight}
          onAuto={() => undefined}
        />
      ) : (
        <div className="hg-steel-hand-row">
          <ShellGlyph name="move" size="md" tone="current" />
          <span className="hg-steel-hand-row-name">{own.move}</span>
          <span className="hg-steel-hand-count">
            {nudges.map(([glyph, label, east, north, free]) => (
              <IconButton
                key={label}
                label={label}
                variant="ghost"
                disabled={!free}
                onClick={() => moves.rodBy(east, north)}
              >
                <ShellGlyph name={glyph} size="md" />
              </IconButton>
            ))}
          </span>
        </div>
      )}
    </StudioSteelSheetFrame>
  );
}
