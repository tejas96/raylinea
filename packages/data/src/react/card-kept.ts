import {
  type KeptRow,
  kindNamed,
  kwOfPanels,
  type PanelKind,
  type PanelRow,
  type PanelsStepState,
  panelsIn,
  panelsInRows,
  panelsOf,
  type RoofScene,
  rowIsOwn,
  type StudioDocument,
} from '@raylinea/domain';
import {
  type HandDesign,
  handReadyOf,
  rowSurfaceOf,
  rowsWithKind,
} from '@raylinea/domain/studio-kernel';
import type { PanelSuns } from './use-panel-suns';

/** The rows that stay while a card lays their roofs again. */
export interface CardKept {
  /** What stands before the new rows on the card's layouts: the two below, as it counts them. */
  readonly rows: readonly KeptRow[];
  /** Rows that stay as they are. */
  readonly stays: readonly PanelRow[];
  /** A person's rows with the new panel in their place, as long as it fits there. */
  readonly again: readonly PanelRow[];
  /** What their panels differ in size from as many new ones, in kW. */
  readonly offKw: number;
  /** How many panels the rows a person changed hold on these roofs. */
  readonly own: number;
}

export const NOTHING_KEPT: CardKept = { rows: [], stays: [], again: [], offKw: 0, own: 0 };

export interface KeptInput {
  readonly card: Pick<PanelsStepState['card'], 'on' | 'changes' | 'keep'>;
  readonly document: StudioDocument;
  readonly scene: RoofScene;
  readonly suns: PanelSuns;
  /** What a row is checked by, beside the design itself; `null` before the pin is read. */
  readonly design: Omit<HandDesign, 'document'> | null;
}

/** These rows with another panel; none where the design names as many as it may. */
export function rowsInPanel(
  { document, design }: Pick<KeptInput, 'document' | 'design'>,
  [first, ...others]: readonly string[],
  kind: PanelKind,
): readonly PanelRow[] {
  const named = kindNamed(document, kind);
  if (named === null || first === undefined || design === null) return [];
  const ready = handReadyOf({ ...design, document: named }, first, others);
  return ready === null ? [] : rowsWithKind(ready, kind.id).rows;
}

/** A row that stays, with the sun its panels keep, in panels of the model the card lays. */
function keptRowOf(
  row: PanelRow,
  { document, scene, suns }: KeptInput,
  watts: { readonly own: number; readonly laid: number },
): KeptRow {
  const { ground, side } = rowSurfaceOf(
    scene,
    document.roofs.findIndex(({ id }) => id === row.on),
    row.at,
  );
  const read = suns.byRow?.get(row.id);
  const out = new Set(row.out);
  const inIt = (values: Float32Array | undefined) =>
    [...(values ?? [])].filter((_, cell) => !out.has(cell));
  const [worths, shares] = [inIt(read?.worths), inIt(read?.shares)];
  const mean = worths.length === 0 ? 1 : worths.reduce((sum, w) => sum + w, 0) / worths.length;
  return {
    ...{ row, ground, side },
    worth: mean * (watts.laid === 0 ? 1 : watts.own / watts.laid),
    leastSun: Math.min(1, ...shares),
  };
}

/** The rows of the card's roofs that stay: those a person locked, and, with the switch on, changed. */
export function keptOn(input: KeptInput, kind: PanelKind): CardKept {
  const { card, document } = input;
  const { rows, kinds } = panelsOf(document);
  const here = rows.filter((row) => card.on === null || row.on === card.on);
  const own = here.filter(rowIsOwn);
  const open = own.filter((row) => row.locked !== true);
  const again =
    card.changes === 'panel'
      ? rowsInPanel(
          input,
          open.map(({ id }) => id),
          kind,
        )
      : [];
  const changed = new Set(again.map(({ id }) => id));
  const stays = own.filter((row) => row.locked === true || (card.keep && !changed.has(row.id)));
  const laid = kind.spec.watt ?? 0;
  const wattOf = new Map(kinds.map(({ id, spec }) => [id, spec.watt ?? 0]));
  const kept = [
    ...stays.map((row) => ({ row, watt: wattOf.get(row.kind) ?? laid })),
    ...again.map((row) => ({ row, watt: laid })),
  ];
  return {
    rows: kept.map(({ row, watt }) => keptRowOf(row, input, { own: watt, laid })),
    ...{ stays, again, own: panelsInRows(own) },
    offKw: kept.reduce((sum, { row, watt }) => sum + kwOfPanels(panelsIn(row), watt - laid), 0),
  };
}
