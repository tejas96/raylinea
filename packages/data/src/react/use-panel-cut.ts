'use client';
import {
  type GroundUnderRow,
  lowOver,
  matesTaken,
  objectKindOf,
  objectsOf,
  type PanelFault,
  type PanelMarketFacts,
  type PanelPlaces,
  type PanelRow,
  type PanelsCut,
  pairedCount,
  panelsCutOf,
  type RoofFacts,
  type RoofScene,
  type RowDraft,
  risesOver,
  roofNameOf,
  rowsOffered,
  rowsRaised,
  rowsTakenOut,
  type StudioDocument,
  withTables,
} from '@raylinea/domain';
import { panelFaultsOf, type RoofAsk } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { PanelCutView } from './panel-cut-view';
import { roofAsksOf } from './panels-asks';
import { type LayoutRead, type LayoutWanted, layoutWanted } from './use-panel-layouts';

/** What the question over the panels that no longer fit needs to know of the design. */
export interface CutInput {
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly faults: readonly PanelFault[];
  readonly facts: RoofFacts;
  readonly panel: PanelMarketFacts;
  readonly groundUnder: GroundUnderRow;
  /** The question is open: only then are the free places worked out. */
  readonly open: boolean;
}

export interface CutAsks {
  readonly cut: PanelsCut | null;
  readonly wanted: LayoutWanted | null;
  readonly groundUnder: GroundUnderRow;
  /** How high the rows must stand to go over the thing in their place; `null` where they may not. */
  readonly raiseTo: number | null;
}

/** The rows that stay once the cut panels are out, each roof's as the new places go round them. */
function staysOn(input: CutInput, groundUnder: GroundUnderRow): readonly PanelRow[] {
  const { document, faults } = input;
  if (document === null) return [];
  let made = 0;
  const newId = () => {
    made += 1;
    return `stays:${made}`;
  };
  return rowsTakenOut(document, faults, groundUnder, newId);
}

/** The height that clears the thing, where every panel of those rows fits there. */
function raisedTo(input: CutInput, cut: PanelsCut): number | null {
  const { document, facts, panel, scene } = input;
  if (document === null || cut.thing === null || cut.mixed) return null;
  const { rows = [] } = document.panels ?? {};
  if (rows.some(({ id, hold }) => cut.rows.has(id) && !risesOver(hold))) return null;
  const lowM = lowOver(document, cut.thing, panel);
  if (lowM === null) return null;
  const raised = rowsRaised(document, cut.rows, lowM);
  // Its whole table goes up with a row, so all of it must fit there.
  const whole = withTables(document, cut.rows);
  const left = panelFaultsOf({ document: raised, facts, panel, scene }, whole);
  return left.length === 0 ? lowM : null;
}

export function useCutAsks(input: CutInput): CutAsks {
  const { document, scene, faults, facts, panel, groundUnder, open } = input;
  return useMemo(() => {
    const cut = document === null ? null : panelsCutOf(faults, document.panels?.rows ?? []);
    if (!open || cut === null || document === null) {
      return { cut, wanted: null, groundUnder, raiseTo: null };
    }
    const asked = { document, scene, faults, facts, panel, groundUnder, open };
    const { rows = [], kinds = [] } = document.panels ?? {};
    const first = rows.find((row) => cut.rows.has(row.id));
    const kind = kinds.find(({ id }) => id === first?.kind);
    const stays = staysOn(asked, groundUnder);
    const asks = roofAsksOf(document, {})
      .filter(({ on }) => cut.roofs.includes(on))
      .map((ask): RoofAsk => ({ ...ask, stays: stays.filter((row) => row.on === ask.on) }));
    return {
      cut,
      wanted: kind === undefined || asks.length === 0 ? null : layoutWanted(kind, asks),
      groundUnder,
      raiseTo: raisedTo(asked, cut),
    };
  }, [document, scene, faults, facts, panel, groundUnder, open]);
}

/** The question as it stands, and the panels it would place elsewhere. */
export interface CutNow {
  readonly view: PanelCutView;
  readonly elsewhere: readonly RowDraft[];
  /** The panels that go beside those that no longer fit. */
  readonly mates: PanelPlaces;
}

export function cutNowOf(
  input: CutInput,
  asks: CutAsks,
  layoutOf: (wanted: LayoutWanted) => LayoutRead,
): CutNow | null {
  const { document, faults } = input;
  const { cut, wanted, raiseTo } = asks;
  if (document === null || cut === null || !input.open) return null;
  const mates = matesTaken(document.panels?.rows ?? [], faults);
  const takes = faults.length + mates.length;
  const read = wanted === null ? null : layoutOf(wanted);
  const layout = typeof read === 'string' ? null : read;
  const most = Math.min(takes, layout?.order.length ?? 0);
  const fits = layout === null ? most : pairedCount(layout, most, false);
  const elsewhere =
    layout === null || wanted === null ? [] : rowsOffered(layout, fits, wanted.kind.spec);
  const object = objectsOf(document).find(({ id }) => id === cut.thing);
  const [on, ...others] = cut.roofs;
  const index = document.roofs.findIndex(({ id }) => id === on);
  const name = document.roofs.length > 1 ? roofNameOf(document, index) : null;
  return {
    ...{ elsewhere, mates },
    view: {
      ...{ count: cut.count, why: cut.why, mixed: cut.mixed, takes, mates: mates.length },
      thing: object === undefined ? null : { id: object.id, kind: objectKindOf(object.kind) },
      stood: cut.stood,
      roof: on === undefined || others.length > 0 ? null : { id: on, name },
      elsewhere: typeof read === 'string' ? read : fits,
      raises: raiseTo !== null,
    },
  };
}

/** What every step may tell of the panels that no longer fit: how many, and the inverter or the battery in their place. */
export const cutToldOf = (faults: CutInput['faults'], { cut }: CutAsks) => ({
  cutCount: faults.length,
  cutStood: cut?.stood ?? null,
});
