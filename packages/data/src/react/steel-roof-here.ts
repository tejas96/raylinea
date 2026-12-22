import {
  type EdgeStripRule,
  MM_PER_M,
  msOfKmh,
  type RoofFacts,
  type RoofHere,
  type RoofScene,
  type StudioDocument,
} from '@raylinea/domain';
import { roofsWithPanels, weatherEdgesOf } from './weather-roofs';

/**
 * This roof's own facts beside a company frame's signed limits (`T-M05-005`): the longest panel,
 * the highest low edge, the widest spacing a row takes, the steepest tilt, the code's wind, the house's
 * height, the panels in the code's edge strip and the land a person named. Each the worst of the rows
 * with steel, so a line goes orange where any row goes past.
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
  /** The code's wind of the place, each band in km/h; `null` where not known. */
  readonly windKmh: readonly number[] | null;
}): RoofHere {
  const { document, scene } = input;
  const steel = document.steel;
  const onSteel = new Map((steel?.rows ?? []).map((row) => [row.row, row]));
  const frames = new Map((steel?.frames ?? []).map((frame) => [frame.id, frame]));
  const rows = (document.panels?.rows ?? []).filter((row) => onSteel.has(row.id));
  const specOf = new Map((document.panels?.kinds ?? []).map((kind) => [kind.id, kind.spec]));
  const longs = rows.flatMap((row) => {
    const spec = specOf.get(row.kind);
    const sides = [spec?.lengthMm ?? null, spec?.widthMm ?? null].filter(
      (side): side is number => side !== null,
    );
    return sides.length === 0 ? [] : [Math.max(...sides) / MM_PER_M];
  });
  const spans = rows.flatMap((row) => {
    const own = onSteel.get(row.id);
    const span = own?.hand?.spanM ?? (own === undefined ? undefined : frames.get(own.frame)?.spanM);
    return span === undefined ? [] : [span.metres];
  });
  const roofsOn = new Set(rows.map((row) => row.on));
  const tops = document.roofs.flatMap((roof, at) =>
    roofsOn.has(roof.id) ? [scene.levels[at]?.topM ?? 0] : [],
  );
  const panelRoofs = roofsWithPanels(document);
  const edges = weatherEdgesOf(document, scene, input.facts, input.rule, panelRoofs).shown;
  const wind = most(input.windKmh ?? []);
  return {
    panelLongM: most(longs),
    edgeStrip: edges?.inStrip ?? null,
    lowM: most(rows.map((row) => row.low.metres)),
    spanM: most(spans),
    tiltDeg: most(rows.map((row) => row.tilt.degrees)),
    windMs: wind === null ? null : msOfKmh(wind),
    houseM: most(tops),
    ground: steel?.land?.terrain ?? null,
  };
}
