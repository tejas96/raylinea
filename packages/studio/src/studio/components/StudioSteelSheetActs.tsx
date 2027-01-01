'use client';
import type { SteelBarActs, SteelRowsMoves } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { useEffect } from 'react';
import { keyForScene } from '../hooks/key-field';
import { partDropped, partNudged } from '../hooks/steel-part-keys';

/** One act on the picked part: its glyph over its word, a whole finger tall. */
function Tool({
  glyph,
  label,
  disabled = false,
  onPress,
}: {
  glyph: ShellGlyphName;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      className="hg-steel-place"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
    >
      <span className="hg-steel-place-glyph">
        <ShellGlyph name={glyph} size="md" tone="current" />
      </span>
      <span>{label}</span>
    </Pressable>
  );
}

/**
 * Delete on a picked part that is no leg takes it out where it may go, wherever the focus is but a
 * control that answers Delete itself. Its arrows are the 3D's own keys (`useMapKeys`): one key, one act.
 */
function usePartKeys(acts: SteelBarActs | null, moves: SteelRowsMoves, editable: boolean) {
  useEffect(() => {
    if (acts === null || !editable) return;
    const onKey = (event: KeyboardEvent) => {
      if (!keyForScene(event) || (event.key !== 'Delete' && event.key !== 'Backspace')) return;
      event.preventDefault();
      partDropped(acts, moves);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [acts, moves, editable]);
}

/**
 * A long bar's join (`M15`): moved back or on along the row, *Heat gap here* where the row is past the
 * frame's longest run, and *Delete* — grey where a bar is only so long.
 */
function JoinActs({
  acts,
  moves,
  words,
  barM,
}: {
  acts: Extract<SteelBarActs, { kind: 'join' }>;
  moves: SteelRowsMoves;
  words: StudioCanvasWords;
  barM: string;
}) {
  const own = words.steel.rows.act;
  return (
    <>
      <Tool glyph="chevron-left" label={own.back} onPress={() => partNudged(acts, moves, -1)} />
      <Tool glyph="chevron-right" label={own.on} onPress={() => partNudged(acts, moves, 1)} />
      {acts.heat?.due === true ? (
        <Tool glyph="thermometer" label={own.heatGap} onPress={moves.heatGap} />
      ) : null}
      <Tool
        glyph="trash"
        label={acts.drop === null ? own.barIs(barM) : words.steel.hand.act.out}
        disabled={acts.drop === null}
        onPress={moves.joinDrop}
      />
    </>
  );
}

/**
 * The acts of a picked part that is no leg, in the part's pill:
 * a purlin moved up or down its panel, one more, or one less; a brace copied to the next
 * bay or taken out; a long bar's join moved along the row or taken out — grey where a bar is only so
 * long; a beam moved a line along or taken away; *Shape*, the part's section; a rail's *Supports*.
 */
export function StudioSteelSheetActs({
  acts,
  moves,
  words,
  editable,
  barM,
  onShape,
  onSupports,
}: {
  acts: SteelBarActs;
  moves: SteelRowsMoves;
  words: StudioCanvasWords;
  editable: boolean;
  /** A stock bar, in the reader's units: what a join that stays says. */
  barM: string;
  /** *Shape*: the picked part's section sheet, the leg's own, named for the part. */
  onShape: () => void;
  /** *Supports*: a rail's supports, apart in the middle and near the edges (`R14`). */
  onSupports: () => void;
}) {
  usePartKeys(acts, moves, editable);
  if (!editable) return null;
  const own = words.steel.rows.act;
  const { act } = words.steel.hand;
  const shape = <Tool glyph="shapes" label={act.shape} onPress={onShape} />;
  const joint = acts.kind === 'purlin' ? acts.joint : null;
  return (
    <span className="hg-steel-picked-acts" role="toolbar" aria-label={words.steel.hand.acts}>
      {acts.kind === 'purlin' ? (
        <>
          <Tool
            glyph="chevron-up"
            label={own.up}
            disabled={!acts.canMove[1]}
            onPress={() => partNudged(acts, moves, 1)}
          />
          <Tool
            glyph="chevron"
            label={own.down}
            disabled={!acts.canMove[0]}
            onPress={() => partNudged(acts, moves, -1)}
          />
          <Tool glyph="plus" label={own.addOne} onPress={moves.purlinAdd} />
          {shape}
          {joint === null ? null : (
            <Tool glyph="nut" label={own.joint} onPress={() => moves.openJointOf(joint)} />
          )}
          <Tool glyph="trash" label={act.out} disabled={!acts.canDrop} onPress={moves.purlinDrop} />
        </>
      ) : null}
      {acts.kind === 'brace' ? (
        <>
          {acts.canCopy ? <Tool glyph="copy" label={act.copy} onPress={moves.braceCopy} /> : null}
          {shape}
          <Tool glyph="trash" label={act.out} onPress={moves.braceDrop} />
        </>
      ) : null}
      {acts.kind === 'rafter' ? shape : null}
      {acts.kind === 'rail' ? (
        <Tool glyph="resize" label={words.steel.rails.supports.act} onPress={onSupports} />
      ) : null}
      {acts.kind === 'join' ? (
        <JoinActs acts={acts} moves={moves} words={words} barM={barM} />
      ) : null}
      {acts.kind === 'beam' ? (
        <>
          {shape}
          <Tool
            glyph="chevron-left"
            label={own.back}
            disabled={!acts.canMove[0]}
            onPress={() => moves.beamBy(-1)}
          />
          <Tool
            glyph="chevron-right"
            label={own.on}
            disabled={!acts.canMove[1]}
            onPress={() => moves.beamBy(1)}
          />
          <Tool glyph="trash" label={act.out} onPress={moves.beamDrop} />
        </>
      ) : null}
    </span>
  );
}

/**
 * What the pill's second line says of a part that is no leg: a purlin's section and its pieces, a
 * join's distance from a leg, a beam's section and its bolts; `null` where the part's own section and
 * length say it (a brace, a rafter, a rail).
 */
export function steelBarSaid(
  acts: SteelBarActs | null,
  section: string | null,
  words: StudioCanvasWords['steel']['rows']['act'],
  length: (metres: number) => string,
): string | null {
  if (acts === null) return null;
  switch (acts.kind) {
    case 'purlin':
      return section === null
        ? null
        : words.purlinSaid(section, acts.lengths.map(length).join(' + '));
    case 'join':
      return words.fromLeg(length(acts.fromLegM));
    case 'beam':
      return section === null
        ? words.beamFree
        : words.beamSaid(section, acts.bolt.n, `M${acts.bolt.d}`);
    case 'brace':
    case 'rod':
    case 'rafter':
    case 'rail':
      return null;
  }
}

/** The pill's name of a part the maker's list names no better: a long bar's join. */
export const steelBarName = (
  acts: SteelBarActs | null,
  words: StudioCanvasWords['steel']['rows']['act'],
) => (acts?.kind === 'join' ? words.join : null);
