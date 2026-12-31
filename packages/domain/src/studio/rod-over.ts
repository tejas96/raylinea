import type { StudioDocument } from './document';
import { roofHeights } from './drawing-heights';
import { floorUpOf } from './drawing-side';
import { floorUpAt } from './panel-stand';
import { rodsOf } from './panels-safety';
import { buildingsOf } from './roof-buildings';
import { roofKindOf } from './roof-kind';
import { toCm } from './roof-length-centimetre';
import { roofNameOf } from './roof-names';
import type { RoofScene } from './roof-scene';
import { objectKindOf } from './site-objects';
import type { OverRod } from './wiring-check-kinds';

/**
 * What stands higher than the lightning arrestors of its building, by the highest points alone: no source in the app
 * gives how wide an LA protects. The panels are not here: the steel's own list says it of them.
 */

type High = Omit<OverRod, 'byM'> & { readonly upM: number };

/** Every roof of a building with all that a person placed on it, each by its highest point. */
function highIn(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  members: readonly number[],
): readonly High[] {
  const roofs = members.flatMap((index): readonly High[] => {
    const [roof, name] = [document.roofs[index], roofNameOf(document, index)];
    const heights = roofHeights(scene, index);
    if (roof === undefined || name === null || heights === null || roofKindOf(roof) === 'hole') {
      return [];
    }
    return [{ id: roof.id, is: { roof: name }, upM: heights.topM }];
  });
  const at = new Map(members.map((index) => [document.roofs[index]?.id, index]));
  const things = (document.objects ?? []).flatMap((object): readonly High[] => {
    const index = at.get(object.on);
    const thing = objectKindOf(object.kind);
    if (index === undefined || thing === 'lightning_arrester') return [];
    const upM = floorUpAt(scene, index, object.at) + object.height.metres;
    return [{ id: object.id, is: { thing }, upM }];
  });
  return [...roofs, ...things];
}

/**
 * The thing or the roof that stands highest over every LA of its building; `null` where none does, and where the design
 * has no LA. An LA on the ground stands for each building with panels.
 */
export function overRodOf(document: StudioDocument, scene: RoofScene): OverRod | null {
  const rods = rodsOf(document).map(({ on, at, highM }) => ({
    roof: document.roofs.findIndex(({ id }) => id === on),
    topM: highM + floorUpOf({ document, scene }, on, at),
  }));
  if (rods.length === 0) return null;
  const rows = new Set((document.panels?.rows ?? []).map(({ on }) => on));
  const [most = null] = buildingsOf(document)
    .flatMap(({ members }): readonly OverRod[] => {
      const own = rods.some(({ roof }) => members.includes(roof));
      const panels = members.some((index) => rows.has(document.roofs[index]?.id ?? ''));
      const tops = rods.filter(({ roof }) => roof === -1 || members.includes(roof));
      if (!(own || panels) || tops.length === 0) return [];
      const topM = Math.max(...tops.map((rod) => rod.topM));
      return highIn(document, scene, members).map(({ upM, ...is }) => ({
        ...is,
        byM: toCm(upM - topM),
      }));
    })
    .filter(({ byM }) => byM > 0)
    .sort((a, b) => b.byM - a.byM);
  return most;
}
