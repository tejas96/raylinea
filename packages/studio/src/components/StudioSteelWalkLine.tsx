'use client';
import { railWalksOf, type SteelScreen, type WalksLine } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';

/**
 * The walkways' one line while the step rests: every rail the market's
 * rule asks that is not there, said once for all the walkways that lack one, with *Add a rail*; a market
 * with no rule; the legs that carry a raised walkway, which an engineer sizes. A line that only says
 * something stands at the top; one with an act takes a phone's foot, with ×, and the bar comes back after
 * it.
 */

type WalksStep = Pick<SteelScreen, 'here' | 'foot' | 'walks' | 'footOpen' | 'editable'>;

const acts = (line: WalksLine | null): boolean => line !== null && line.kind !== 'legs';

/** On a phone the rail line, with its act, holds the foot by itself. */
export const walkLineAtFoot = (steel: WalksStep, phone: boolean): boolean =>
  phone && steel.here && steel.foot === null && steel.editable && acts(steel.walks.line);

function useLineWords(
  line: WalksLine,
  words: StudioCanvasWords,
  units: MeasurementSystem,
  short: boolean,
) {
  const format = useFormat();
  const own = words.steel.walks.line;
  const metres = (value: number) => format.steelLength(value, units);
  switch (line.kind) {
    case 'legs':
      return own.legs(line.code, short);
    case 'no_rule':
      return own.noRule(line.walks.length, metres(line.fallM));
    case 'no_rail':
      return own.rail(
        {
          count: railWalksOf(line),
          fall: metres(line.fallM),
          toGround: line.toGround,
          clause: line.clause,
          from: line.fromM === null ? null : metres(line.fromM),
        },
        short,
      );
  }
}

/** *Add a rail*: a real button a finger finds, for every walkway the line names. */
function AddRail({ steel, words }: { steel: WalksStep; words: StudioCanvasWords }) {
  if (steel.walks.line?.kind !== 'no_rail' || !steel.editable) return null;
  return (
    <Button variant="secondary" size="md" onClick={steel.walks.moves.addRail}>
      {words.steel.walks.line.addRail}
    </Button>
  );
}

/** The line at the top, under the step's name: the legs' line on both, the rail's on a laptop. */
export function StudioSteelWalkLine({
  steel,
  words,
  units,
  phone,
}: {
  steel: WalksStep;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  phone: boolean;
}) {
  const line = steel.walks.line;
  if (line === null || !steel.here || steel.footOpen || steel.foot !== null) return null;
  if (phone && acts(line)) return null;
  return <TopLine line={line} steel={steel} words={words} units={units} phone={phone} />;
}

function TopLine({
  line,
  steel,
  words,
  units,
  phone,
}: {
  line: WalksLine;
  steel: WalksStep;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  phone: boolean;
}) {
  const said = useLineWords(line, words, units, phone);
  const warn = acts(line);
  return (
    <p className="hg-studio-glass hg-walks-top" data-warn={warn} role="status">
      <ShellGlyph name={warn ? 'alert-triangle' : 'info'} size="md" tone="current" />
      <span>{said}</span>
      <AddRail steel={steel} words={words} />
    </p>
  );
}

/** The rail line at a phone's foot, alone and full width: its words, *Add a rail* and ×. */
export function StudioSteelWalkFootLine({
  steel,
  words,
  units,
  footRef,
}: {
  steel: WalksStep;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  footRef: Ref<HTMLElement> | null;
}) {
  const line = steel.walks.line;
  if (line === null) return null;
  return <FootLine line={line} steel={steel} words={words} units={units} footRef={footRef} />;
}

function FootLine({
  line,
  steel,
  words,
  units,
  footRef,
}: {
  line: WalksLine;
  steel: WalksStep;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  footRef: Ref<HTMLElement> | null;
}) {
  const said = useLineWords(line, words, units, true);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-walks-foot-line"
      data-part="steel-walk-line"
      aria-label={said}
    >
      <ShellGlyph name="alert-triangle" size="md" tone="current" />
      <p className="hg-walks-foot-said" role="status">
        {said}
      </p>
      <AddRail steel={steel} words={words} />
      <IconButton label={words.closeCard} variant="ghost" onClick={steel.walks.moves.hideLine}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </section>
  );
}
