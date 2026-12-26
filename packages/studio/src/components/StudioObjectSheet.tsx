'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { type ObjectPicked, type ObjectsScreen, objectNumberTyped } from '@raylinea/data/react';
import type { MeasurementSystem, ObjectNumber, SetMetres } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { type FocusAfter, IconButton, landFocusOn, ShellGlyph, useFormat } from '@raylinea/ui';
import { type KeyboardEvent, type Ref, useEffect, useRef } from 'react';
import { type NumberEntryPick, StudioNumberLine } from './StudioNumberLine';
import { ShapeLine, SheetSwitches, StandsLine, TurnLine, TypeLine } from './StudioObjectSheetRows';

/** A size's slider goes in 5 cm steps. */
const STEP_M = 0.05;

/**
 * The picked thing's sheet (owner 2026-12-05: the POC's sheets, every number in
 * sight): the roof's sheet — at the foot on every screen, sliding up, at most 40 % of the screen
 * high, its rows scrolling inside. As in the POC the bar opens it as Size — a tank's Stands on, its Shape,
 * then Width, Depth, Height and Turn, each slider shown without a tap, two to a line where the screen is
 * wide — or as Settings: Keep clear, the two switches, Casts shadow and Blocks panels, where it stands, and
 * Make it a roof. The
 * camera frames above it.
 */
export function StudioObjectSheet({
  footRef,
  map,
  picked,
  objects,
  units,
  words,
  phone,
  entry,
}: {
  /** The sheet holds the foot: the camera frames above it. */
  footRef: Ref<HTMLDivElement> | null;
  /** The map, where focus goes when the sheet closes. */
  map: FocusAfter;
  picked: ObjectPicked;
  objects: ObjectsScreen;
  units: MeasurementSystem;
  words: StudioCanvasWords;
  phone: boolean;
  /** Each number's slider or box, as the person picked last. */
  entry: NumberEntryPick;
}) {
  const format = useFormat();
  const { moves, state } = objects;
  // The POC's two sheets from the bar: Size (its numbers) and Settings (its gap and switches).
  const settings = state.panel === 'settings';
  const title = useRef<HTMLSpanElement>(null);
  // Each thing opened is a new place to land: a keyboard or a screen reader starts at its title.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each thing opened is a new place to land
  useEffect(() => {
    title.current?.focus();
  }, [picked.id, settings]);
  const close = () => {
    moves.closePanel();
    landFocusOn(map);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // A box had the Esc: it took its typing back, or went back to its slider.
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.stopPropagation();
    close();
  };
  const line = (number: ObjectNumber, name: TranslatedText, { metres }: SetMetres) => {
    const [min, max] = picked.ends[number];
    return (
      <StudioNumberLine
        key={number}
        name={name}
        text={(value) => format.roofHeight(value, units)}
        slide={{ value: metres, min, max, step: STEP_M }}
        typed={objectNumberTyped(number, metres, units)}
        entry={entry}
        words={words}
        onSlide={(value) => moves.slide(number, value)}
        onKeep={moves.keep}
        onEnd={moves.dropHeld}
        onSet={(value) => moves.set(number, value)}
      />
    );
  };
  return (
    <div
      ref={footRef}
      className="hg-studio-glass hg-roof-sheet hg-studio-object-sheet"
      data-room={phone ? 'phone' : 'desktop'}
      data-part="object"
      role="dialog"
      aria-label={words.objectKind(picked.kind)}
      onKeyDown={onKeyDown}
    >
      <div className="hg-roof-sheet-head">
        <span className="hg-roof-sheet-names">
          <span ref={title} className="hg-roof-sheet-title hg-focus-target" tabIndex={-1}>
            {words.objectKind(picked.kind)}
          </span>
          <span className="hg-roof-sheet-line">
            {settings ? words.objectSettings : words.objectSize}
          </span>
        </span>
        <span className="hg-roof-sheet-close">
          <IconButton label={words.objectClose} variant="ghost" onClick={close}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </span>
      </div>
      {settings ? (
        <div key={`${picked.id}-settings`} className="hg-roof-sheet-rows" data-part="settings">
          {line('keepClear', words.objectKeepClear, picked.keepClear)}
          <SheetSwitches picked={picked} objects={objects} words={words} />
          <StandsLine
            objects={objects}
            units={units}
            words={words}
            onMakeRoof={() => {
              // The sheet and the step go: the focus goes to the map, where the roof is drawn.
              if (moves.makeRoof()) landFocusOn(map);
            }}
          />
        </div>
      ) : (
        <div key={picked.id} className="hg-roof-sheet-rows" data-part="object">
          <div className="hg-studio-object-choices">
            <TypeLine picked={picked} objects={objects} words={words} />
            <ShapeLine picked={picked} objects={objects} words={words} />
          </div>
          <div className="hg-studio-object-numbers">
            {line('width', words.objectWidth, picked.width)}
            {picked.round ? null : line('depth', words.objectDepth, picked.depth)}
            {line('height', words.objectHeight, picked.height)}
            {/* A thing round in plan looks the same at any turn, and a find is turned by the scan. */}
            {picked.turnable ? <TurnLine {...{ picked, objects, entry, words }} /> : null}
          </div>
          {picked.overRoof ? (
            <p className="hg-sheet-line" data-waits="true" role="status">
              {words.objectOverRoof}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
