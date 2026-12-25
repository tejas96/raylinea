'use client';
import {
  byEngineerStanding,
  type CardFrame,
  type RoofScene,
  type StudioDocument,
  tableByEngineer,
} from '@raylinea/domain';
import {
  SPOT_MARKS,
  STEEL_SPOT_KINDS,
  type SteelAnswer,
  type SteelSpotKind,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { PICKED, STANDING } from './steel-card-keys';
import {
  NO_STEEL_DRAWN,
  type SpotFamilies,
  type SpotFamily,
  type SteelDrawn,
  type SteelFallDrawn,
  type SteelRodDrawn,
  type SteelTapsDrawn,
} from './steel-drawn';
import type { SteelBarActs, SteelSplitView } from './steel-rows-view';
import { steelSplitDrawnOf } from './steel-split-of';
import type { WalksDrawn } from './steel-walks-view';
import type { StepSteels } from './use-steel-made';

/** How the page draws each kind of small part; a kind a later maker brings is a small piece. */
const FAMILY: Partial<Record<SteelSpotKind, SpotFamily>> = {
  block: 'block',
  cap: 'block',
  mat: 'block',
  plate: 'plate',
  roof_foot: 'plate',
  leg_cleat: 'flat',
  cleat: 'angle',
  bolt: 'bolt',
  brace_bolt: 'bolt',
  anchor: 'bolt',
  panel_bolt: 'bolt',
  screw: 'bolt',
  purlin_screw: 'bolt',
  j_hook: 'bolt',
  coach_screw: 'bolt',
  mid: 'clamp',
  end: 'clamp',
  seam_clamp: 'clamp',
};
const FAMILIES: SpotFamilies = STEEL_SPOT_KINDS.map((kind) =>
  SPOT_MARKS.has(kind) ? null : (FAMILY[kind] ?? 'small'),
);
const NO_ROWS: ReadonlySet<string> = new Set();
const NO_IDS: readonly string[] = [];

/** The rows whose steel an engineer draws, every row of their table. */
const byEngineerOf = (
  made: SteelAnswer['made'] | null,
  marked: ReadonlySet<string>,
): readonly string[] =>
  made === null || marked.size === 0
    ? NO_IDS
    : made.rows.flatMap((table) => (tableByEngineer(table, marked) ? table.rows : []));

/**
 * What the 3D draws: the card's picks in blue glass, else the design's own steel — and just after the
 * yes, until it is made, the picks it was chosen as, so nothing blinks. The offer rises again when
 * `frame`, the frame looked at, changes.
 */
function steelDrawnOf(
  { here, shown }: { readonly here: boolean; readonly shown: boolean },
  { drawn: answers, near }: Pick<StepSteels, 'drawn' | 'near'>,
  frame: CardFrame | null,
  cardShown: boolean,
  /** The rows a person marked *An engineer draws it* (`steelRowsByEngineer`). */
  marked: ReadonlySet<string> = NO_ROWS,
): Omit<SteelDrawn, 'weather' | 'walks' | 'zones' | 'lit' | 'marked' | 'taps' | 'rods' | 'fall'> {
  if (!here && !shown) return NO_STEEL_DRAWN;
  const own = cardShown ? undefined : answers.get(STANDING);
  const got = own ?? answers.get(PICKED);
  const made = got === undefined || got === 'failed' ? null : got.made;
  const first = near?.key === (cardShown ? PICKED : STANDING) ? near.made : null;
  const nearIds = new Set(first?.rows.flatMap((row) => row.rows));
  const over = (made?.rows ?? []).filter(({ rows }) => rows.some((id) => nearIds.has(id)));
  return {
    here,
    made,
    near: first === null ? null : { made: first, over: new Set(over.map(({ index }) => index)) },
    families: FAMILIES,
    look: cardShown ? 'offer' : 'steel',
    rise: cardShown ? frame : null,
    rows: new Set([...nearIds, ...(made?.rows ?? []).flatMap((row) => row.rows)]),
    byEngineer: byEngineerOf(made, marked),
  };
}

/**
 * What the 3D draws of the Structure step: the steel there is — the offer in blue glass, or
 * the design's own — the walkways, a picked purlin's clamp zones, the floor's own marks, and what the
 * roofs being tapped show; while a slab joint's split is asked, the joint on the floor, drawn as a tap
 * on it is (`E04`).
 */
export function useSteelStepDrawn(input: {
  readonly here: boolean;
  /** Another step draws the design's own steel under the panels: Wiring. */
  readonly shown: boolean;
  /** What the customer sees is open: no row is lit as one an engineer draws. */
  readonly customer: boolean;
  readonly steels: Pick<StepSteels, 'drawn' | 'near'>;
  readonly frame: CardFrame | null;
  readonly cardShown: boolean;
  readonly walks: WalksDrawn;
  readonly acts: SteelBarActs | null;
  readonly taps: SteelTapsDrawn | null;
  readonly split: SteelSplitView | null;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly floor: {
    readonly rods: readonly SteelRodDrawn[];
    readonly fall: readonly SteelFallDrawn[];
  };
}): Omit<SteelDrawn, 'weather' | 'lit' | 'marked'> {
  const { here, shown, customer, frame, cardShown, walks, acts, split, document, scene, floor } =
    input;
  const { drawn, near } = input.steels;
  const zones = useMemo(
    () => (acts?.kind === 'purlin' ? { row: acts.row, zones: acts.zones } : null),
    [acts],
  );
  const taps = useMemo(
    () =>
      input.taps ??
      (split === null || document === null ? null : steelSplitDrawnOf(document, scene, split)),
    [input.taps, split, document, scene],
  );
  const byEngineer = document?.steel?.byEngineer;
  const panels = document?.panels;
  const marked = useMemo(
    () => (customer ? NO_ROWS : byEngineerStanding(byEngineer, panels)),
    [customer, byEngineer, panels],
  );
  return useMemo(
    () => ({
      ...steelDrawnOf({ here, shown }, { drawn, near }, frame, cardShown, marked),
      walks,
      zones,
      taps,
      ...floor,
    }),
    [here, shown, drawn, near, frame, cardShown, marked, walks, zones, taps, floor],
  );
}
