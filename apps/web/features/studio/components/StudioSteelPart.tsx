'use client';
import type {
  SteadyStudio,
  SteelLegActs,
  SteelPartView,
  SteelPullSaid,
} from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import {
  Button,
  IconButton,
  Pressable,
  ShellGlyph,
  type ShellGlyphName,
  useFormat,
} from '@raylinea/ui';
import { type LegPullHeld, useLegHeld } from '../hooks/steel-leg-held';
import { SteelSectionGlyph } from './StudioSteelArt';
import { steelLookSaid } from './StudioSteelLook';
import { StudioSteelSheetActs, steelBarName, steelBarSaid } from './StudioSteelSheetActs';
import { stockLength } from './steel-bar-length';

type PartStudio = Pick<SteadyStudio, 'steel' | 'editing' | 'canUndo' | 'moves' | 'units'>;

/** One act on the picked part: its glyph over its word, a whole finger tall. */
export function SteelPartAct({
  glyph,
  label,
  onPress,
}: {
  glyph: ShellGlyphName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable className="hg-steel-place" accessibilityLabel={label} onPress={onPress}>
      <span className="hg-steel-place-glyph">
        <ShellGlyph name={glyph} size="md" tone="current" />
      </span>
      <span>{label}</span>
    </Pressable>
  );
}

/** The picked leg's acts (`M06`): copy, shape, height, foot, take out, each where it works. */
function Acts({
  acts,
  studio,
  words,
}: {
  acts: SteelLegActs;
  studio: PartStudio;
  words: StudioCanvasWords;
}) {
  const { hand } = words.steel;
  const { moves } = studio.steel.legs;
  return (
    <span className="hg-steel-picked-acts" role="toolbar" aria-label={hand.acts}>
      {acts.copy ? <SteelPartAct glyph="copy" label={hand.act.copy} onPress={moves.copy} /> : null}
      {acts.shape ? (
        <SteelPartAct
          glyph="shapes"
          label={hand.act.shape}
          onPress={() => moves.openSheet('shape')}
        />
      ) : null}
      {acts.height ? (
        <SteelPartAct
          glyph="chevrons-up-down"
          label={hand.act.height}
          onPress={() => moves.openSheet('height')}
        />
      ) : null}
      {acts.foot ? (
        <SteelPartAct glyph="post-plate" label={hand.act.foot} onPress={moves.openFoot} />
      ) : null}
      {acts.out ? (
        <SteelPartAct glyph="trash" label={hand.act.out} onPress={moves.takeOut} />
      ) : null}
    </span>
  );
}

/** What the pill's second line says: a pull's bays or its slide, else the part's section and length. */
function shownOf(
  part: SteelPartView,
  pull: LegPullHeld | null,
  said: SteelPullSaid | null,
  words: StudioCanvasWords['steel'],
  length: (metres: number) => string,
): string | null {
  const { hand, marks } = words;
  if (pull?.way === 'slide') return hand.slide(length(Math.abs(pull.by)));
  if (pull?.way === 'along' && said !== null) {
    const { before, after } = said;
    if (before !== null && after !== null) return hand.apart(length(before), length(after));
    const one = before ?? after;
    return one === null ? null : hand.between(length(one));
  }
  const own = part.lengthM === null ? null : length(part.lengthM);
  return part.section !== null && own !== null
    ? marks.partSaid(part.section, own)
    : (part.section ?? own);
}

/** A pull past the row's spacing: the one line that says so (`M07`). */
function PullPast({
  past,
  phone,
  words,
  length,
}: {
  past: NonNullable<SteelPullSaid['past']>;
  phone: boolean;
  words: StudioCanvasWords['steel']['hand'];
  length: (metres: number) => string;
}) {
  const { rule } = past;
  return (
    <span
      className="hg-steel-bar hg-steel-picked"
      data-phone={phone}
      data-said="true"
      aria-live="polite"
    >
      <ShellGlyph name="alert-triangle" size="md" tone="current" />
      <span className="hg-steel-picked-said">
        <b>{words.between(length(past.bayM))}</b>
        <small>
          {rule.rule === 'sag_rod'
            ? words.sagRod(length(rule.ruleM))
            : words.setMost(length(rule.ruleM))}
        </small>
      </span>
    </span>
  );
}

/**
 * A part picked on the steel: it stands in the bar's own place, in the
 * same pill, its name and its section and length, a picked leg's acts, then *Undo* and a blue *Done*
 * that lets it go. While a finger pulls it the line says the bays either side, and past the row's
 * spacing the pill gives its place to the one line that says so. A reader who may only look gets one
 * plain line in the acts' place, why it cannot change (`E09`, `E10`).
 */
export function StudioSteelPart({
  part,
  studio,
  words,
  phone,
}: {
  part: SteelPartView;
  studio: PartStudio;
  words: StudioCanvasWords;
  phone: boolean;
}) {
  const format = useFormat();
  const { pull } = useLegHeld();
  const { marks } = words.steel;
  const { legs } = studio.steel;
  const length = (metres: number) => format.steelLength(metres, studio.units);
  const said = pull?.way === 'along' ? legs.pullSaid(pull.by) : null;
  if (said !== null && said.past !== null)
    return <PullPast past={said.past} phone={phone} words={words.steel.hand} length={length} />;
  const name =
    steelBarName(studio.steel.hand.acts, words.steel.rows.act) ??
    (part.spot === null ? marks.part(part.part, part.end) : marks.spot(part.spot));
  // A part that is no leg (a purlin, a brace, a join, a beam) says and does its own (`M10`–`M15`, `E29`).
  const bar = studio.steel.hand.acts;
  const barSaid = steelBarSaid(bar, part.section, words.steel.rows.act, length);
  const shown = barSaid ?? shownOf(part, pull, said, words.steel, length);
  const editable = studio.editing.kind === 'editor';
  const look = steelLookSaid(studio.editing, words);
  return (
    <span
      className="hg-steel-bar hg-steel-picked"
      data-phone={phone}
      data-acts={legs.acts !== null}
      aria-live="polite"
    >
      <span className="hg-steel-picked-name">
        {part.size === null ? null : <SteelSectionGlyph size={part.size} />}
        <span className="hg-steel-picked-said">
          <b>{name}</b>
          {shown === null ? null : <small>{shown}</small>}
        </span>
      </span>
      {legs.acts === null ? null : <Acts acts={legs.acts} studio={studio} words={words} />}
      {look === null ? null : <span className="hg-steel-picked-look">{look}</span>}
      {legs.acts !== null || bar === null || bar.kind === 'rod' ? null : (
        <StudioSteelSheetActs
          acts={bar}
          moves={studio.steel.hand.moves}
          words={words}
          editable={editable}
          barM={bar.kind === 'join' ? stockLength(format, bar.barM, studio.units) : ''}
          onShape={() => legs.moves.openSheet('shape')}
          onSupports={() => studio.steel.hand.moves.openRails(part.pick)}
        />
      )}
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
        <Button variant="primary" size="md" onClick={() => studio.steel.moves.pickPart(null)}>
          {words.steel.done}
        </Button>
      </span>
    </span>
  );
}
