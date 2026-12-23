import {
  type GroundPoint,
  type PanelMarketFacts,
  panelsOf,
  type Roof,
  type RoofScene,
  type SafetyKind,
  type StudioDocument,
} from '@raylinea/domain';
import { insideRings, type RoofStretch, rowSurfaceOf } from '@raylinea/domain/studio-kernel';
import { areaRing } from './panels-safety-near';
import type { SafetyDrawn, SafetyHeld } from './panels-safety-view';

/** What the scene draws of Safety and free space. */

/** A rail, and the mark of an edge with none, stands this far inside the roof's edge, so it shows beside the edge's own line. */
const RAIL_IN_M = 0.2;

/** A rail's ends, a step in from the edge it guards. */
function standsIn(
  { from, to }: { readonly from: GroundPoint; readonly to: GroundPoint },
  roof: Roof | undefined,
): { readonly from: GroundPoint; readonly to: GroundPoint } {
  const [e, n] = [to.east - from.east, to.north - from.north];
  const length = Math.hypot(e, n);
  if (roof === undefined || length === 0) return { from, to };
  const step = { east: (-n / length) * RAIL_IN_M, north: (e / length) * RAIL_IN_M };
  const middle = {
    east: (from.east + to.east) / 2 + step.east,
    north: (from.north + to.north) / 2 + step.north,
  };
  const turn = insideRings(middle, [roof.corners]) ? 1 : -1;
  const by = (at: GroundPoint) => ({
    east: at.east + step.east * turn,
    north: at.north + step.north * turn,
  });
  return { from: by(from), to: by(to) };
}

/** The lines this build knows; one a later build wrote is left to it. */
const LINE_KINDS = ['rail', 'lifeline'] as const;

export const NOTHING_DRAWN: SafetyDrawn = { lines: [], rods: [], areas: [], open: [] };

/** Everything of it on its roofs, as the model stands them, with the one in the hand. */
export function safetyDrawnOf(input: {
  readonly shown: StudioDocument | null;
  readonly scene: RoofScene;
  readonly panel: PanelMarketFacts;
  readonly open: readonly RoofStretch[];
  readonly picked: string | null;
  readonly height: number | null;
  readonly held: SafetyHeld | null;
  readonly what: SafetyKind | null;
}): SafetyDrawn {
  const { shown, scene, panel, open, picked, height, held, what } = input;
  if (shown === null) return NOTHING_DRAWN;
  const { safety, keepFree } = panelsOf(shown);
  const index = new Map(shown.roofs.map((roof, i) => [roof.id, i]));
  const onto = (on: string) => (at: GroundPoint) => {
    const { deck } = rowSurfaceOf(scene, index.get(on) ?? -1, at);
    return { ...at, up: deck.a + deck.b * at.east + deck.c * at.north };
  };
  const highOf = (id: string, metres: number) => (id === picked ? (height ?? metres) : metres);
  const drawnLine = held !== null && what === 'lifeline' ? [{ ...held, kind: what, id: '' }] : [];
  const drawnArea =
    held !== null && what === 'area'
      ? [
          {
            id: '',
            on: held.on,
            corners: areaRing(shown.roofs[index.get(held.on) ?? -1], held.from, held.to),
          },
        ]
      : [];
  return {
    lines: [...safety.lines, ...drawnLine].flatMap((line) => {
      const kind = LINE_KINDS.find((one) => one === line.kind);
      if (kind === undefined) return [];
      const metres = ('height' in line ? line.height?.metres : undefined) ?? panel.fallWallM;
      const at = onto(line.on);
      const ends = kind === 'rail' ? standsIn(line, shown.roofs[index.get(line.on) ?? -1]) : line;
      return [
        {
          ...{ id: line.id, kind, heightM: highOf(line.id, metres) },
          ...{ from: at(ends.from), to: at(ends.to), picked: line.id === picked },
        },
      ];
    }),
    rods: safety.rods.map((rod) => ({
      ...{ id: rod.id, at: onto(rod.on)(rod.at), picked: rod.id === picked },
      heightM: highOf(rod.id, rod.height.metres),
    })),
    areas: [...keepFree, ...drawnArea].map((area) => ({
      ...{ id: area.id, picked: area.id === picked, corners: area.corners.map(onto(area.on)) },
    })),
    open: open.map((edge) => {
      const { from, to } = standsIn(edge, shown.roofs[index.get(edge.on) ?? -1]);
      return [onto(edge.on)(from), onto(edge.on)(to)] as const;
    }),
  };
}
