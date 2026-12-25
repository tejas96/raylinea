import type { Roof, StudioDocument } from './document';
import { objectsOf } from './objects-edit';
import { panelsInRows } from './panel-rows';
import { panelsOf } from './panels-edit';
import { roofWithItsParts } from './roof-kind';
import { heightCountedAgain, type RoofFacts } from './roof-levels';
import { type RoofName, roofNameOf } from './roof-names';

/**
 * What goes with a deleted roof, as its note names it. An inverter on one of the roofs does not go: it
 * keeps its strings, and the Wiring step asks for its new place.
 */
export interface RoofGoneWith {
  /** The roofs that stand on it or are part of it, by name. */
  readonly roofs: readonly RoofName[];
  readonly panels: number;
  readonly things: number;
  /** Steel stands under one of those panels, or a walkway or a floor on one of the roofs. */
  readonly steel: boolean;
  /** A string runs over one of those panels. */
  readonly wiring: boolean;
}

/** What the design loses with the roof at `index` besides the roof itself. */
export function roofGoneWith(document: StudioDocument, index: number): RoofGoneWith {
  const going = roofWithItsParts(document, index);
  const gone = new Set(going.map((at) => document.roofs[at]?.id));
  const rows = panelsOf(document).rows.filter((row) => gone.has(row.on));
  const under = new Set(rows.map((row) => row.id));
  const { steel, wiring } = document;
  const onRoof = ({ on }: { readonly on: string }) => gone.has(on);
  return {
    roofs: going.slice(1).flatMap((at) => roofNameOf(document, at) ?? []),
    panels: panelsInRows(rows),
    things: objectsOf(document).filter(({ on }) => on !== undefined && gone.has(on)).length,
    steel:
      steel !== undefined &&
      (steel.rows.some(({ row }) => under.has(row)) ||
        steel.floors.some(onRoof) ||
        steel.walks.some(onRoof)),
    wiring: (wiring?.strings ?? []).some(({ runs }) => runs.some(({ row }) => under.has(row))),
  };
}

/**
 * A roof left standing after others went: a link to a roof that is gone is dropped. A roof that
 * stood on one roof and belonged to another (an upper floor across two) now stands on the one it
 * belongs to: a height it was given is counted from there; with none, it stands as its kind does.
 */
function relinked(
  document: StudioDocument,
  roof: Roof,
  gone: ReadonlySet<string>,
  facts: RoofFacts,
): Roof {
  const { on, partOf, ...rest } = roof;
  const keptOn = on !== undefined && !gone.has(on) ? on : undefined;
  const keptPart = partOf !== undefined && !gone.has(partOf) ? partOf : undefined;
  if (keptOn === on && keptPart === partOf) return roof;
  if (keptOn === undefined && on !== undefined && keptPart !== undefined) {
    const now = { ...rest, on: keptPart };
    return { ...now, height: heightCountedAgain(document, roof, now, facts) };
  }
  return {
    ...rest,
    ...(keptOn === undefined ? {} : { on: keptOn }),
    ...(keptPart === undefined ? {} : { partOf: keptPart }),
  };
}

/**
 * The design without the roof at `index` and what goes with it — what stands on it or is part of
 * it — so no roof is left standing on one that is gone; with no roof left, no picture is kept as
 * drawn on.
 */
export function withoutRoof(
  document: StudioDocument,
  index: number,
  facts: RoofFacts,
): StudioDocument {
  const going = roofWithItsParts(document, index);
  const gone = new Set(going.map((i) => (document.roofs[i] as Roof).id));
  const roofs = document.roofs
    .filter((_, i) => !going.includes(i))
    .map((roof) => relinked(document, roof, gone, facts));
  return { ...document, roofs, drawnOn: roofs.length === 0 ? null : document.drawnOn };
}
