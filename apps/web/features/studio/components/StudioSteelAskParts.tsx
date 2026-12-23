'use client';
import type { SteelAskView, SteelRoofMoves } from '@raylinea/data/react';
import {
  type MeasurementSystem,
  STEEL_PANEL_FRAME_MM,
  STEEL_PANEL_FRAME_SOLD_MM,
  STEEL_PANEL_FRAME_START_MM,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { numberFieldWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Chip, NumberField, ShellGlyph, Switch, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { StudioSteelAskNumber } from './StudioSteelAskNumber';

/** The parts of a question's sheet (`T-M05-005`): each question's own numbers and choices. */

export type Words = StudioCanvasWords;
export interface AskFacts {
  readonly ask: SteelAskView;
  readonly moves: SteelRoofMoves;
  readonly words: Words;
  /** Metres or feet: a length a question asks follows the design's units. */
  readonly units: MeasurementSystem;
}

export const person = { setBy: 'person' } as const;

/** A number of a question, in metres or mm, with the slider's words of this sheet. */
export function namedOf(words: Words) {
  return (name: ReturnType<Words['typeIt']>) => ({
    name,
    typeIt: words.typeIt(name),
    slideIt: words.slideIt(name),
    marks: words.steel.marks,
  });
}

/** A value outside what is usual, under its slider: it stands, and is checked on site. */
export function Unusual({ when, words }: { when: boolean; words: Words }) {
  if (!when) return null;
  return (
    <p className="hg-steel-ask-warn" role="status">
      <ShellGlyph name="alert-triangle" size="sm" tone="current" />
      {words.steel.roofs.sheets.unusual}
    </p>
  );
}

/** A slab's own numbers: its thickness and what is in it, the tiles and screed, a coba. */
export function Layers({ ask, moves, words }: AskFacts) {
  const said = words.steel.roofs.sheets;
  const named = namedOf(words);
  const { starts, floor } = ask;
  const layer = (
    name: ReturnType<Words['typeIt']>,
    value: number,
    set: (value: number) => void,
  ) => (
    <StudioSteelAskNumber
      {...named(name)}
      value={value}
      min={0}
      max={300}
      step={5}
      unit="mm"
      digits={0}
      onSet={set}
    />
  );
  return (
    <>
      {ask.ask === 'tile_mm'
        ? layer(said.tile, floor?.tileMm?.value ?? starts.tileMm, (value) =>
            moves.answer({ tileMm: { value, ...person } }),
          )
        : null}
      {ask.ask === 'coba_mm'
        ? layer(said.coba, floor?.cobaMm?.value ?? starts.cobaMm, (value) =>
            moves.answer({ cobaMm: { value, ...person } }),
          )
        : null}
      <StudioSteelAskNumber
        {...named(said.slab)}
        value={floor?.slabMm?.value ?? starts.slabMm}
        min={50}
        max={600}
        step={5}
        unit="mm"
        digits={0}
        onSet={(value) => moves.answer({ slabMm: { value, ...person } })}
      />
      <Unusual when={ask.unusual.slab} words={words} />
      <Switch
        label={said.slabHas}
        checked={floor?.slabHas !== undefined}
        onChange={(on) => moves.answer({ slabHas: on ? 'cables' : null })}
      />
    </>
  );
}

/**
 * Where the beams below stand (`R09`, `R12`): their spacing, and a tap on two of them on the roof for
 * where they lie and run; stone is never drilled; not known goes to the engineer.
 */
export function Beams({ ask, moves, words, units }: AskFacts) {
  const said = words.steel.roofs.sheets;
  const named = namedOf(words);
  return (
    <>
      {ask.material === 'stone_slab' ? (
        <p className="hg-steel-ask-warn">
          <ShellGlyph name="alert-triangle" size="sm" tone="current" />
          {said.stone}
        </p>
      ) : null}
      <StudioSteelAskNumber
        {...named(said.beams)}
        value={ask.floor?.beams?.every.metres ?? ask.starts.beamsM}
        min={0.3}
        max={8}
        step={0.05}
        unit="m"
        length={units}
        digits={2}
        mark={ask.starts.beamsM}
        onSet={moves.beams}
      />
      <Unusual when={ask.unusual.beams} words={words} />
      <p className="hg-steel-ask-quiet">{said.beamsLook}</p>
    </>
  );
}

/**
 * The panel's frame height from its datasheet, and under it, as the slider moves, what it makes of the
 * steel: the end clamp's height and its bolt.
 */
export function FrameHeight({ ask, moves, words }: AskFacts) {
  const said = words.steel.roofs.sheets;
  const format = useFormat();
  const [held, setHeld] = useState<number | null>(null);
  const now = held ?? ask.frameMm ?? STEEL_PANEL_FRAME_START_MM;
  const mm = (value: number) => format.withUnit(value, 'mm');
  return (
    <>
      <StudioSteelAskNumber
        {...namedOf(words)(said.frame)}
        value={ask.frameMm ?? STEEL_PANEL_FRAME_START_MM}
        min={STEEL_PANEL_FRAME_MM.min}
        max={STEEL_PANEL_FRAME_MM.max}
        step={1}
        unit="mm"
        digits={0}
        ticks={STEEL_PANEL_FRAME_SOLD_MM.map((value) => ({ value }))}
        onLive={setHeld}
        onSet={moves.frameMm}
      />
      {ask.clampBolts === null ? null : (
        <p className="hg-steel-ask-made">
          {said.frameClamp(mm(now), ask.clampBolts(now).map(mm).join(', '))}
        </p>
      )}
      <Unusual when={ask.unusual.frame} words={words} />
      <p className="hg-steel-ask-quiet">{said.frameWhere}</p>
    </>
  );
}

/** A panel's clamp range from its manual: both ends, then it is kept. */
export function ClampRange({ ask, moves, words }: AskFacts) {
  const t = useTranslate();
  const said = words.steel.roofs.sheets;
  const [from, setFrom] = useState(ask.clamp.fromMm);
  const [to, setTo] = useState(ask.clamp.toMm);
  const keep = (a: number | null, b: number | null) => {
    if (a !== null && b !== null) moves.clampRange(a, b);
  };
  const field = (label: typeof said.clampFrom, value: number | null, set: (v: number) => void) => (
    <NumberField
      label={label}
      min={0}
      max={3000}
      step={5}
      unit="mm"
      density="functional"
      words={numberFieldWords(t)}
      {...(value === null ? {} : { value })}
      onCommit={set}
    />
  );
  return (
    <>
      <div className="hg-steel-ask-pair">
        {field(said.clampFrom, from, (value) => {
          setFrom(value);
          keep(value, to);
        })}
        {field(said.clampTo, to, (value) => {
          setTo(value);
          keep(from, value);
        })}
      </div>
      <p className="hg-steel-ask-quiet">{said.clampWhere}</p>
    </>
  );
}

/** Chips for one answer of a short list. */
export function Choice<Value extends string>({
  values,
  now,
  wordOf,
  onPick,
}: {
  values: readonly Value[];
  now: Value | undefined;
  wordOf: (value: Value) => ReturnType<Words['typeIt']>;
  onPick: (value: Value) => void;
}) {
  return (
    <div className="hg-steel-ask-chips">
      {values.map((value) => (
        <Chip key={value} active={value === now} onClick={() => onPick(value)}>
          {wordOf(value)}
        </Chip>
      ))}
    </div>
  );
}
