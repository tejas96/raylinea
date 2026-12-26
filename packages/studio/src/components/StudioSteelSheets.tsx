'use client';
import type { SteelScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph, useFormat } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';
import { StudioSteelSheetFeet } from './StudioSteelSheetFeet';
import type { SheetStudio } from './StudioSteelSheetFrame';
import { StudioSteelSheetJoint } from './StudioSteelSheetJoint';
import { StudioSteelSheetRails } from './StudioSteelSheetRails';
import { StudioSteelSheetRod } from './StudioSteelSheetRod';
import { StudioSteelSheetRow } from './StudioSteelSheetRow';
import { StudioSteelSheetRows } from './StudioSteelSheetRows';
import { StudioSteelSheetSlope, StudioSteelSheetSplit } from './StudioSteelSheetSlope';

/**
 * What the changes by hand to rows, joints and feet open at the foot: a row's sheet, a
 * joint's bolts, a leg's feet, All steel, the floor's fall, a rod, and with nothing else open the offer
 * to split a row a slab joint crosses. `null` with none of them.
 */
export function steelHandSheet({
  studio,
  words,
  footRef,
  onSite,
}: {
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
  /** Site details, where the site's district is set; `null` for a reader who may not change it. */
  onSite: (() => void) | null;
}): ReactNode {
  const { hand } = studio.steel;
  const facts = { studio, words, footRef };
  if (hand.row !== null) return <StudioSteelSheetRow sheet={hand.row} {...facts} />;
  if (hand.joint !== null) return <StudioSteelSheetJoint joint={hand.joint} {...facts} />;
  if (hand.feet !== null) {
    return <StudioSteelSheetFeet feet={hand.feet} onSite={onSite} {...facts} />;
  }
  if (hand.rows !== null) return <StudioSteelSheetRows rows={hand.rows} {...facts} />;
  if (hand.slope !== null) return <StudioSteelSheetSlope slope={hand.slope} {...facts} />;
  if (hand.acts?.kind === 'rod') return <StudioSteelSheetRod rod={hand.acts} {...facts} />;
  if (hand.rails !== null) return <StudioSteelSheetRails rails={hand.rails} {...facts} />;
  if (hand.split !== null) return <StudioSteelSheetSplit split={hand.split} {...facts} />;
  return null;
}

/**
 * The one line a picked purlin or join says at the top (`M10`, `M15`): where the panel's maker lets a
 * clamp hold it, with *Bolt through its holes*; how much the row grows in the heat, and where a heat
 * gap is due. It only says something, so it stands at the top, under the step's name.
 */
export function StudioSteelSheetNote({
  steel,
  words,
  units,
  phone,
}: {
  steel: Pick<SteelScreen, 'here' | 'hand' | 'editable'>;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  phone: boolean;
}) {
  const format = useFormat();
  const acts = steel.hand.acts;
  if (!steel.here || acts === null) return null;
  const own = words.steel.rows.act;
  const length = (metres: number) => format.steelLength(metres, units);
  if (acts.kind === 'purlin') {
    return (
      <p className="hg-studio-glass hg-walks-top" role="status">
        <ShellGlyph name="info" size="md" tone="current" />
        <span>{acts.bolted ? own.bolted : own.zone(phone)}</span>
        {steel.editable ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => steel.hand.moves.holdPanels(acts.bolted ? 'clamps' : 'bolts')}
          >
            {acts.bolted ? own.useClamps : own.holesAct(phone)}
          </Button>
        ) : null}
      </p>
    );
  }
  if (acts.kind !== 'join' || acts.heat === null) return null;
  const { heat } = acts;
  const mm = format.withUnit(heat.growMm, 'mm');
  const said = phone
    ? own.heatShort(mm)
    : own.heat(
        length(heat.lengthM),
        mm,
        format.withUnit(heat.lowC, '°C'),
        format.withUnit(heat.sunC, '°C'),
      );
  return (
    <p className="hg-studio-glass hg-walks-top" data-warn={heat.due} role="status">
      <ShellGlyph name="thermometer" size="md" tone="current" />
      <span>
        {[
          said,
          ...(heat.due ? [own.heatDue(length(heat.runM))] : []),
          ...(steel.hand.gapOff > 0 ? [words.steel.rows.split.off(steel.hand.gapOff)] : []),
        ].join(' ')}
      </span>
    </p>
  );
}
