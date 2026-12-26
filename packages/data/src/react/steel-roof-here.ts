import {
  type CodeWindRange,
  type EdgeStripRule,
  MM_PER_M,
  msOfKmh,
  type RoofFacts,
  type RoofHere,
  type RoofScene,
  type StudioDocument,
} from '@raylinea/domain';
import { type SteelMade, steelTablesOf } from '@raylinea/domain/studio-kernel';
import { roofsWithPanels, weatherEdgesOf } from './weather-roofs';

/**
 * This roof's own facts beside a company frame's signed limits: the longest panel, the highest low
 * edge of a table (a row joined up its slope stands higher, on the same frame), the widest gap between
 * legs as made, the steepest tilt, the code's wind, the house's height, the panels in the code's edge
 * strip and the land a person named. Each the worst of the rows with steel, so a line goes orange where
 * any row goes past.
 */

/** The worst of a list; `null` with nothing in it. */
const most = (values: readonly number[]): number | null =>
  values.length === 0 ? null : Math.max(...values);

export function roofHereOf(input: {
  readonly document: StudioDocument;
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
  /** The market's edge strip; `null`: its code names none. */
  readonly rule: EdgeStripRule | null;
  /** The code's wind of the place; `null` where not known. */
  readonly codeWind: CodeWindRange | null;
  /** The steel as the maker made it; `null`: not made yet, so its gaps are not known. */
  readonly made: Pick<SteelMade, 'rows'> | null;
}): RoofHere {
  const { document, scene } = input;
  const steel = document.steel;
  const onSteel = new Set((steel?.rows ?? []).map((row) => row.row));
  const rows = (document.panels?.rows ?? []).filter((row) => onSteel.has(row.id));
  const joined = steel === undefined ? null : steelTablesOf(document, steel).leadOf;
  const leading = rows.filter((row) => joined?.has(row.id) !== true);
  const specOf = new Map((document.panels?.kinds ?? []).map((kind) => [kind.id, kind.spec]));
  const longs = rows.flatMap((row) => {
    const spec = specOf.get(row.kind);
    const sides = [spec?.lengthMm ?? null, spec?.widthMm ?? null].filter(
      (side): side is number => side !== null,
    );
    return sides.length === 0 ? [] : [Math.max(...sides) / MM_PER_M];
  });
  const roofsOn = new Set(rows.map((row) => row.on));
  const tops = document.roofs.flatMap((roof, at) =>
    roofsOn.has(roof.id) ? [scene.levels[at]?.topM ?? 0] : [],
  );
  const panelRoofs = roofsWithPanels(document);
  const edges = weatherEdgesOf(document, scene, input.facts, input.rule, panelRoofs).shown;
  return {
    panelLongM: most(longs),
    edgeStrip: edges?.inStrip ?? null,
    lowM: most(leading.map((row) => row.low.metres)),
    spanM: most((input.made?.rows ?? []).flatMap((row) => row.spans)),
    tiltDeg: most(rows.map((row) => row.tilt.degrees)),
    windMs: input.codeWind === null ? null : msOfKmh(input.codeWind.highKmh),
    houseM: most(tops),
    ground: steel?.land?.terrain ?? null,
  };
}
