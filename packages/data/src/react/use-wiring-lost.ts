'use client';
import {
  filledCells,
  type PanelAt,
  panelsOfRuns,
  type RoofScene,
  type StudioDocument,
  stoodNamed,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { BoxInWay } from './box-in-way';
import type { PanelsDrawn } from './panels-drawn';
import type { PanelsScreen } from './panels-screen-view';
import { NO_PANELS_DRAWN, rowsStanding } from './panels-shown';
import type { SteelHeldAsk, SteelStringsAsk } from './steel-held-ask';
import { NO_WIRING_DRAWN, type StringDrawn, type WiringDrawn } from './wiring-drawn';
import { thingHere } from './wiring-things-drawn';

const NO_PANELS: readonly PanelAt[] = [];

/** Every panel of a design. */
export const panelsIn = (document: StudioDocument | null): readonly PanelAt[] =>
  (document?.panels?.rows ?? []).flatMap((row) =>
    filledCells(row).map((cell) => ({ row: row.id, cell })),
  );

/** The panels that a change takes off: whole rows, and the ends of one row. */
export function panelsOff(before: StudioDocument | null, after: StudioDocument | null) {
  if (before === null || after === null) return NO_PANELS;
  const stay = new Map(after.panels?.rows.map((row) => [row.id, new Set(filledCells(row))]));
  return panelsIn(before).filter(({ row, cell }) => stay.get(row)?.has(cell) !== true);
}

const stringsBefore = ({ before }: SteelStringsAsk): readonly StringDrawn[] =>
  (before.wiring?.strings ?? []).map(({ id, runs }, i) => ({
    ...{ id, nth: i + 1, panels: panelsOfRuns(runs) },
    ...{ tone: null, faint: false, picked: false },
  }));

/**
 * What the scene draws while a change asks about strings made by hand (`T-M05-006`, board `E41`), in the step
 * where it was made: the panels as they stand before it, each string in its colour, and the panels it would
 * take off in red. A row that an inverter or a battery stops, and what stands over one, mark it.
 */
export function useWiringLost(
  ask: SteelHeldAsk | null,
  panels: PanelsDrawn,
  wiring: WiringDrawn,
  scene: RoofScene,
  { row, cutStood }: Pick<PanelsScreen, 'row' | 'cutStood'>,
  /** The inverter or the battery that a thing or a walkway of the step in hand stands over. */
  inWay: BoxInWay | null,
): { readonly panelsDrawn: PanelsDrawn; readonly wiringDrawn: WiringDrawn } {
  const held = ask?.kind === 'strings' ? ask : null;
  const rows = useMemo(() => rowsStanding(held?.before ?? null, scene), [held, scene]);
  const { boxes, things } = wiring;
  // A row that stops before one of them: it says that it stands there, small as it is from above.
  const met = row?.stop?.with ?? null;
  const over = cutStood ?? inWay?.thing ?? null;
  const stands = useMemo(() => {
    const at = (met === null ? null : stoodNamed(met)) ?? over;
    const no = at === null ? null : thingHere({ boxes, things }, at);
    return no === null || wiring.here ? wiring : { ...wiring, no };
  }, [met, over, boxes, things, wiring]);
  const asked = useMemo(() => {
    if (held === null) return null;
    const strings = stringsBefore(held);
    const off = panelsOff(held.before, held.after);
    return {
      panelsDrawn: { ...NO_PANELS_DRAWN, rows, hand: null },
      wiringDrawn: { ...NO_WIRING_DRAWN, here: true, boxes, strings, off },
    };
  }, [held, rows, boxes]);
  return asked ?? { panelsDrawn: panels, wiringDrawn: stands };
}
