'use client';
import {
  filledCells,
  type PanelAt,
  panelsOfRuns,
  type RoofScene,
  type StudioDocument,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { PanelsDrawn } from './panels-drawn';
import { NO_PANELS_DRAWN, rowsStanding } from './panels-shown';
import type { SteelHeldAsk, SteelStringsAsk } from './steel-held-ask';
import { NO_WIRING_DRAWN, type StringDrawn, type WiringDrawn } from './wiring-drawn';

const NO_PANELS: readonly PanelAt[] = [];

/** The panels that a change takes off: whole rows, and the ends of one row. */
export function panelsOff(before: StudioDocument | null, after: StudioDocument | null) {
  if (before === null || after === null) return NO_PANELS;
  const stay = new Map(after.panels?.rows.map((row) => [row.id, new Set(filledCells(row))]));
  return (before.panels?.rows ?? []).flatMap((row) =>
    filledCells(row)
      .filter((cell) => stay.get(row.id)?.has(cell) !== true)
      .map((cell) => ({ row: row.id, cell })),
  );
}

const stringsBefore = ({ before }: SteelStringsAsk): readonly StringDrawn[] =>
  (before.wiring?.strings ?? []).map(({ id, runs }, i) => ({
    ...{ id, nth: i + 1, panels: panelsOfRuns(runs) },
    ...{ tone: null, faint: false, picked: false },
  }));

/**
 * What the scene draws while a change asks about strings made by hand (`T-M05-006`, board `E41`), in the step
 * where it was made: the panels as they stand before it, each string in its colour, and the panels it would
 * take off in red.
 */
export function useWiringLost(
  ask: SteelHeldAsk | null,
  panels: PanelsDrawn,
  wiring: WiringDrawn,
  scene: RoofScene,
): { readonly panelsDrawn: PanelsDrawn; readonly wiringDrawn: WiringDrawn } {
  const held = ask?.kind === 'strings' ? ask : null;
  const rows = useMemo(() => rowsStanding(held?.before ?? null, scene), [held, scene]);
  const { boxes } = wiring;
  const asked = useMemo(() => {
    if (held === null) return null;
    const strings = stringsBefore(held);
    const off = panelsOff(held.before, held.after);
    return {
      panelsDrawn: { ...NO_PANELS_DRAWN, rows, hand: null },
      wiringDrawn: { ...NO_WIRING_DRAWN, here: true, boxes, strings, off },
    };
  }, [held, rows, boxes]);
  return asked ?? { panelsDrawn: panels, wiringDrawn: wiring };
}
