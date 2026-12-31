import type { StudioDocument } from './document';
import type { PlanAsk } from './drawing-plan';
import { sidesAlong } from './drawing-steel-boxes';
import { thingsOf } from './drawing-things';
import { grouped } from './grouped';
import { objectsOf } from './objects-edit';
import { thingSolidsOf } from './objects-shade';
import { floorUpAt } from './panel-stand';
import type { ProgramColour } from './program-colours';
import { type Placing, type ProgramGroup, type ProgramPart, partOf } from './program-parts';
import {
  crownSolid,
  faceSolid,
  prismSides,
  prismTop,
  prismWhole,
  type Solid,
  solidsJoined,
  UNIT_BOX,
  wallSolid,
} from './program-solids';
import type { ProgramWords } from './program-words';
import { roofNameOf } from './roof-names';
import type { ScenePrism } from './roof-scene';
import { objectKindOf } from './site-objects';
import { minus3, times3, UP, type V3 } from './steel-maker';

/** The house, what stands on it and round it, and its walkways, as parts of a file for another program. */

type Planned = Pick<PlanAsk, 'document' | 'scene'>;

interface Body {
  readonly solid: Solid;
  readonly colour: ProgramColour;
}

/** Some bodies of one name, those of one colour as one part. */
const partsOf = (name: string, bodies: readonly Body[]): readonly ProgramPart[] =>
  [...grouped(bodies, ({ colour }) => colour)].map(([colour, alike]) =>
    partOf(name, solidsJoined(alike.map(({ solid }) => solid)), colour),
  );

/** Each roof with its walls: its top in the colour that a person picked, else in the first that its material is sold in. */
export function housesIn(
  { document, scene }: Planned,
  words: Pick<ProgramWords, 'house' | 'roof'>,
): readonly ProgramGroup[] {
  return document.roofs.map((_, index): ProgramGroup => {
    const skin = scene.skins[index];
    const top: ProgramColour = skin === undefined ? 'wall' : `roof_${skin.swatch ?? skin.start}`;
    const isOwn = ({ roof }: { readonly roof: number }) => roof === index;
    const bodies = [
      ...scene.prisms.filter(isOwn).flatMap((prism): Body[] => {
        const solid = prismTop(prism);
        const over: Body[] =
          solid === null ? [] : [{ solid, colour: prism.top === 'roof' ? top : 'wall' }];
        return [{ solid: prismSides(prism), colour: 'wall' }, ...over];
      }),
      ...scene.faces.filter(isOwn).map((face): Body => ({ solid: faceSolid(face), colour: top })),
      ...scene.walls.filter(isOwn).map(
        (wall): Body => ({
          solid: wallSolid(wall),
          colour: wall.kind === 'glass' ? 'glass' : 'wall',
        }),
      ),
    ];
    const roofName = roofNameOf(document, index);
    const name = roofName === null ? words.house : words.roof(roofName);
    return { name, groups: [], parts: partsOf(name, bodies) };
  });
}

const GREEN: ReadonlySet<string> = new Set(['tree', 'palm', 'bush']);
/** A shape that stops this much of the sun is as solid as it looks. */
const SOLID = 0.5;
/** One that stops less than this and begins over the thing's foot is the wires of a pole or the blades of a turbine: no body. */
const NOTHING = 0.2;

const stopsOf = ({ opacity = 1 }: ScenePrism): number => opacity;

const widthOf = ({ outer }: ScenePrism): number =>
  Math.max(...outer.map(({ east }) => east)) - Math.min(...outer.map(({ east }) => east));

/** A tree's trunk, and its crown by the widest round at each height: the inner ones are there for the shade alone. */
function treeOf(prisms: readonly ScenePrism[]): readonly Body[] {
  const rounds = grouped(
    prisms.filter((prism) => stopsOf(prism) < 1),
    ({ footM }) => footM,
  );
  const widest = [...rounds.values()].map((round) =>
    round.reduce((wide, each) => (widthOf(each) > widthOf(wide) ? each : wide)),
  );
  return [
    ...prisms
      .filter((prism) => stopsOf(prism) === 1)
      .map((prism): Body => ({ solid: prismWhole(prism), colour: 'trunk' })),
    { solid: crownSolid(widest), colour: 'crown' },
  ];
}

/** What of a thing is a body, and what the sun gets by; `kind`: `null` for what the panels and the wiring need. */
function bodiesOf(prisms: readonly ScenePrism[], kind: string | null): readonly Body[] {
  const footM = Math.min(...prisms.map((prism) => prism.footM));
  // What a tank or a shed stands on stops as little of the sun, but is there.
  const bodies = prisms.filter((prism) => stopsOf(prism) >= NOTHING || prism.footM === footM);
  const plain: ProgramColour = kind === null ? 'equipment' : 'thing';
  return bodies.map((prism) => ({
    solid: prismWhole(prism),
    colour: stopsOf(prism) < SOLID ? 'airy' : plain,
  }));
}

export interface Standing {
  readonly id: string;
  /** Its name in the studio. */
  readonly name: string;
  readonly parts: readonly ProgramPart[];
  readonly isTree: boolean;
  /** The sun gets through it, or through a part of it. */
  readonly isSeeThrough: boolean;
}

/** What stands on the roofs and round them, each by its name in the studio. */
export function standsOf(
  { document, scene }: Planned,
  words: Pick<ProgramWords, 'thing' | 'battery' | 'inverter' | 'things'>,
): readonly Standing[] {
  const says = new Map(thingsOf(document, words).map(({ id, says: name }) => [id, name]));
  const kinds = new Map(objectsOf(document).map(({ id, kind }) => [id, objectKindOf(kind)]));
  return thingSolidsOf(document, scene).map(({ id, prisms }) => {
    const kind = kinds.get(id) ?? null;
    const name = says.get(id) || words.things;
    const lets = prisms.some((prism) => stopsOf(prism) < 1);
    const isTree = kind !== null && GREEN.has(kind) && lets;
    return {
      ...{ id, name, isTree },
      parts: partsOf(name, isTree ? treeOf(prisms) : bodiesOf(prisms, kind)),
      isSeeThrough: !isTree && prisms.some((prism) => stopsOf(prism) < SOLID),
    };
  });
}

/** How thick a walkway is drawn. */
const WALK_THICK_M = 0.03;

const walksOf = ({ steel }: StudioDocument) =>
  // A path is a mark on the roof, not a thing on it.
  (steel?.walks ?? []).filter(({ kind }) => kind !== 'path');

/** Each stretch of a walkway as a plank as wide as it is; its rails and its stairs are not in it. */
export function walksIn({ document, scene }: Planned, words: ProgramWords): readonly ProgramPart[] {
  const shape = { name: words.walkway, solid: UNIT_BOX };
  return walksOf(document).flatMap(({ on, line, widthM, heightM }) => {
    const roof = document.roofs.findIndex(({ id }) => id === on);
    if (roof < 0) return [];
    const points = line.map(
      (at): V3 => [at.east, at.north, floorUpAt(scene, roof, at) + (heightM?.metres ?? 0)],
    );
    return points.slice(1).map((to, i): ProgramPart => {
      const from = points[i] as V3;
      const way = minus3(to, from);
      const [, across, up] = sidesAlong(way, UP);
      const at: Placing = [
        way,
        times3(across, widthM.metres),
        times3(up, WALK_THICK_M),
        minus3(from, times3(across, widthM.metres / 2)),
      ];
      return { name: words.walkway, shape, at, colour: 'walkway' };
    });
  });
}
