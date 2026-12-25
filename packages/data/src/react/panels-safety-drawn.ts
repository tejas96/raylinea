import {
  type GroundPoint,
  type PanelMarketFacts,
  panelsOf,
  type RoofScene,
  type SafetyKind,
  type StudioDocument,
} from '@raylinea/domain';
import { type RailStand, rowSurfaceOf } from '@raylinea/domain/studio-kernel';
import { areaRing } from './panels-safety-near';
import type { SafetyDrawn, SafetyHeld } from './panels-safety-view';

/** What the scene draws of Safety and free space. */

/** The lines this build knows; one a later build wrote is left to it. */
const LINE_KINDS = ['rail', 'lifeline'] as const;

export const NOTHING_DRAWN: SafetyDrawn = { lines: [], rods: [], areas: [], open: [] };

/** Everything of it on its roofs, as the model stands them, with the one in the hand. */
export function safetyDrawnOf(input: {
  readonly shown: StudioDocument | null;
  readonly scene: RoofScene;
  readonly panel: PanelMarketFacts;
  /** Where each saved line stands as a rail, in their order, and each edge with none (`railStandsOf`). */
  readonly stands: readonly RailStand[];
  readonly open: readonly (RailStand & { readonly on: string })[];
  readonly picked: string | null;
  readonly height: number | null;
  readonly held: SafetyHeld | null;
  readonly what: SafetyKind | null;
}): SafetyDrawn {
  const { shown, scene, panel, stands, open, picked, height, held, what } = input;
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
    lines: [...safety.lines, ...drawnLine].flatMap((line, i) => {
      const kind = LINE_KINDS.find((one) => one === line.kind);
      if (kind === undefined) return [];
      const metres = ('height' in line ? line.height?.metres : undefined) ?? panel.fallWallM;
      const at = onto(line.on);
      const stand = kind === 'rail' ? stands[i] : undefined;
      const ends = stand ?? line;
      return [
        {
          ...{ id: line.id, kind, heightM: highOf(line.id, metres), wallM: stand?.wallM ?? 0 },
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
    open: open.map(({ on, from, to, wallM }) => {
      const onWall = (at: GroundPoint) => {
        const floor = onto(on)(at);
        return { ...floor, up: floor.up + wallM };
      };
      return [onWall(from), onWall(to)] as const;
    }),
  };
}
