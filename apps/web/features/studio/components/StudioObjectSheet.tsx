'use client';
import { type ObjectPicked, type ObjectsScreen, objectNumberTyped } from '@raylinea/data/react';
import type { MeasurementSystem, NumberEntry, ObjectNumber, SetMetres } from '@raylinea/domain';
import { numberFieldWords, type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  type FocusAfter,
  IconButton,
  landFocusOn,
  NumberField,
  ShellGlyph,
  Slider,
  useFormat,
} from '@raylinea/ui';
import { type KeyboardEvent, type Ref, useEffect, useRef, useState } from 'react';
import { ShapeLine, SheetSwitches, StandsLine, TurnLine, TypeLine } from './StudioObjectSheetRows';

/** Slider or box, as the person picked last, and how to change it. */
export interface Entry {
  readonly entry: NumberEntry;
  readonly choose: (entry: NumberEntry) => void;
}

/**
 * One number's row, as a roof's number row is: its name, its value and the small switch that turns
 * its slider into a box to type, and back; under them the slider, always shown, with − and +.
 */
function NumberLine({
  label,
  number,
  set,
  ends,
  objects,
  units,
  entry,
  words,
}: {
  label: string;
  number: ObjectNumber;
  set: SetMetres;
  /** The slider's ends round the value (`objectSlideEnds`). */
  ends: readonly [number, number];
  objects: ObjectsScreen;
  units: MeasurementSystem;
  entry: Entry;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const t = useTranslate();
  const text = (metres: number) => format.roofHeight(metres, units);
  // A value past the slider's ends is typed: the slider would cut it to an end.
  const outside = set.metres < ends[0] || set.metres > ends[1];
  const typing = entry.entry === 'box' || outside;
  const [asked, setAsked] = useState(0);
  const typed = objectNumberTyped(number, set.metres, units);
  return (
    <div className="hg-sheet-row" data-open="true">
      <div className="hg-sheet-row-head">
        <span className="hg-sheet-row-label">{label}</span>
        <span className="hg-sheet-row-value">
          <span className="hg-sheet-number-value">{text(set.metres)}</span>
          <IconButton
            label={typing ? words.slideLength : words.typeLength}
            variant="ghost"
            pressed={typing}
            disabled={outside}
            onClick={() => {
              // Turned to typing here, its box takes the focus.
              if (!typing) setAsked((n) => n + 1);
              entry.choose(typing ? 'slider' : 'box');
            }}
          >
            <ShellGlyph name="keyboard" size="md" />
          </IconButton>
        </span>
      </div>
      <div className="hg-sheet-row-body">
        <fieldset className="hg-sheet-number" aria-label={label}>
          {typing ? (
            <NumberField
              label={label as never}
              labelSpokenOnly
              value={typed.value}
              min={typed.min}
              max={typed.max}
              step={typed.step}
              unit={typed.unit}
              density="functional"
              words={numberFieldWords(t)}
              focusRequest={asked}
              onCommit={(value) => objects.moves.set(number, typed.back(value))}
            />
          ) : (
            <Slider
              value={set.metres}
              min={ends[0]}
              max={ends[1]}
              step={0.05}
              label={label as never}
              labelSpokenOnly
              format={text}
              words={sliderWords(t)}
              onInput={(value) => objects.moves.slide(number, value)}
              onCommit={() => objects.moves.keep()}
              onEnd={objects.moves.dropHeld}
            />
          )}
        </fieldset>
      </div>
    </div>
  );
}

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
  entry: Entry;
}) {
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
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  };
  const line = (number: ObjectNumber, label: string, set: SetMetres) => (
    <NumberLine
      key={number}
      label={label}
      number={number}
      set={set}
      ends={picked.ends[number]}
      objects={objects}
      units={units}
      entry={entry}
      words={words}
    />
  );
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
        </div>
      )}
    </div>
  );
}
