'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { PanelsMoves, WhyView } from '@raylinea/data/react';
import type { EmptyReason, MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, type ShellGlyphName, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioPanelsNote } from './StudioPanelsNote';

const GLYPH: Readonly<Record<EmptyReason['kind'], ShellGlyphName>> = {
  none: 'minus-circle',
  side_off: 'sun',
  edge: 'ruler',
  photo: 'ruler',
  wall: 'ruler',
  thing: 'box',
  opening: 'box',
  stairs: 'person-standing',
  way_up: 'person-standing',
  shed: 'canopy',
  free: 'minus-circle',
  rod: 'bolt',
  box: 'inverter',
  battery: 'battery',
  walk: 'person-standing',
  winter: 'sun',
  shade: 'sun',
  open: 'solar-panel',
};

const glyphOf = ({ reason, tank }: WhyView): ShellGlyphName =>
  tank ? 'droplet' : GLYPH[reason.kind];

/** The length a reason speaks of: a gap, or the spare a measured side gives back. */
const gapOf = (reason: EmptyReason): number =>
  'gapM' in reason ? reason.gapM : reason.kind === 'photo' ? reason.spareM : 0;

/** What the reason's one button says. */
function actWord(
  { act, thing }: WhyView,
  words: StudioCanvasWords['panel'],
): TranslatedText | null {
  if (act === null) return null;
  switch (act.kind) {
    case 'change_gap':
      return words.changeInRoof;
    case 'change_type':
      return words.changeRoofType;
    case 'move_thing':
      return thing === null ? words.changeInObjects : words.cutMove(thing);
    case 'change_thing':
      return words.changeInObjects;
    case 'move_stood':
      return words.moveStood[act.of];
    default:
      return words.whyAct(act.kind, 'count' in act ? act.count : 1);
  }
}

/**
 * Why is this empty? (`T-M05-004`, S6 to S8, G13): the place pressed is lit on the roof, one line says
 * what keeps panels off it, and one button changes that. What it adds already stands there in glass.
 */
export function StudioPanelsWhy({
  why,
  moves,
  words,
  units,
  phone,
  footRef,
}: {
  readonly why: WhyView;
  readonly moves: PanelsMoves;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
  readonly phone: boolean;
  readonly footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const { panel } = words;
  const { act, reason } = why;
  const gap = format.roofLength(gapOf(reason), units, false);
  const label = actWord(why, panel);
  const kwh = act?.kind === 'closer' ? act.kwh : null;
  return (
    <StudioPanelsNote
      title={panel.whyTitle}
      glyph={glyphOf(why)}
      line={panel.why(reason, { ...why, gap }, phone)}
      under={kwh === null ? null : panel.closerGives(format.number(kwh), phone)}
      act={
        why.working ? (
          <span className="hg-panel-bone" />
        ) : label === null ? null : (
          <Button variant="secondary" size="md" onClick={moves.whyAct}>
            {label}
          </Button>
        )
      }
      close={words.closeCard}
      onClose={moves.close}
      footRef={footRef}
    />
  );
}
