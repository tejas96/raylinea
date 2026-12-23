'use client';
import type { EngineerScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { EngineerGroup, EngineerLine, lookOf } from './StudioSteelEngineerLines';
import { faultFiguresOf } from './steel-note-line';

/**
 * The checker's marks at the head of the engineer's list (`T-M05-005`, `E25`, plan §7.5): each place by
 * its row (and leg), what is there and what the rule asks; the same places stand orange on the steel
 * while the list is open, and a tap flies to the row.
 */
export function StudioSteelEngineerFaults({
  engineer,
  words,
  units,
}: {
  engineer: EngineerScreen;
  words: StudioCanvasWords;
  units: MeasurementSystem;
}) {
  const format = useFormat();
  const said = words.steel.follow.engineer.checked;
  const { faults, sagRodM } = engineer;
  if (faults.length === 0) return null;
  const sag = format.steelLength(sagRodM, units);
  return (
    <EngineerGroup head={said.group}>
      {faults.map((one, i) => {
        const { fault } = one;
        const past = fault.kind === 'span' && fault.m > sagRodM;
        const figures = { ...faultFiguresOf(fault, format, units), sag };
        const [fact, from] = said.fault(fault, figures, past);
        return (
          <EngineerLine
            // A row may hold two marks of a kind: the place in the list keeps each its own.
            // biome-ignore lint/suspicious/noArrayIndexKey: the checker's marks have no id of their own
            key={i}
            glyph="alert-triangle"
            fact={fact}
            from={from}
            onLook={lookOf(engineer, { kind: 'rows', rows: one.rows })}
          />
        );
      })}
    </EngineerGroup>
  );
}
