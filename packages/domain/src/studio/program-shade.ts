import { nameOf } from './drawing-parts';
import type { PlanAsk } from './drawing-plan';
import { objectsOf } from './objects-edit';
import { daeName } from './program-dae';
import { type GlassFace, glassOf } from './program-glass';
import type { PanelSheet } from './program-numbers';
import { type ActiveFace, type ProgramGroup, partsIn } from './program-parts';
import type { PvsystWords } from './program-pvsyst-words';
import { housesIn, standsOf } from './program-standing';
import { objectSwitchOf } from './site-objects';

/** The 3D that PVsyst counts the shade with: what throws a shadow, and the glass of each table as one flat face. */

export interface ShadeModel {
  readonly groups: readonly ProgramGroup[];
  readonly faces: readonly ActiveFace[];
  readonly glass: readonly GlassFace[];
  /** A tree is in it, as solid as a wall. */
  readonly hasTree: boolean;
  /** By their names: what lets most of the sun through, all of it or a part, and what a person says throws no shadow. */
  readonly leaves: { readonly seeThrough: readonly string[]; readonly noShadow: readonly string[] };
}

const MATERIAL = 'PVmodule';

export function programShadeOf(
  plan: PlanAsk,
  panels: readonly PanelSheet[],
  words: PvsystWords['program'],
): ShadeModel {
  const { document } = plan;
  const off = new Set(
    objectsOf(document)
      .filter((object) => !objectSwitchOf(object, 'castsShadow'))
      .map(({ id }) => id),
  );
  const stands = standsOf(plan, words);
  const casts = stands.filter(({ id }) => !off.has(id));
  const glass = glassOf(plan);
  const materials = new Map(
    panels.flatMap((sheet, i) => {
      const material =
        panels.length === 1 ? MATERIAL : daeName(`${MATERIAL}_${i + 1}_${nameOf(sheet)}`);
      return sheet.ids.map((id) => [id, material] as const);
    }),
  );
  const groups: readonly ProgramGroup[] = [
    { name: words.house, parts: [], groups: housesIn(plan, words) },
    {
      ...{ name: words.things, groups: [] },
      // PVsyst has no half shadow: what lets most of the sun through would stop all of it there.
      parts: casts.flatMap(({ parts }) => parts.filter(({ colour }) => colour !== 'airy')),
    },
  ];
  const namesOf = (of: typeof stands) => [...new Set(of.map(({ name }) => name))];
  return {
    groups: groups.filter((group) => partsIn([group]).length > 0),
    faces: glass.map(({ row, table, corners }) => ({
      ...{ name: words.table(table), corners },
      material: materials.get(row.kind) ?? MATERIAL,
    })),
    glass,
    hasTree: casts.some(({ isTree }) => isTree),
    leaves: {
      seeThrough: namesOf(casts.filter(({ isSeeThrough }) => isSeeThrough)),
      noShadow: namesOf(stands.filter(({ id }) => off.has(id))),
    },
  };
}
