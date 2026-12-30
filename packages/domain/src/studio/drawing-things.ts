import type { StudioDocument } from './document';
import { roofHeights } from './drawing-heights';
import { wordsWide } from './drawing-letters';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { boxDrawn, marksOf, shapesDrawn, wordsAmid } from './drawing-pen';
import { type Stood, stoodOf } from './drawing-standing';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';
import { objectGroupsOf } from './objects-list';
import { rodNumbersOf } from './panels-safety';
import { belongsTo, roofKindOf } from './roof-kind';
import type { RoofFacts } from './roof-levels';
import { type RoofName, roofNameOf } from './roof-names';
import { edgesOf, parapetNow } from './roof-open-edges';
import type { RoofScene } from './roof-scene';

/** What stands on the roofs and beside them, each with the name the studio gives it. */

export interface Thing extends Pick<Stood, 'id' | 'on' | 'highM' | 'ring'> {
  readonly says: string;
}

export function thingsOf(document: StudioDocument, words: DrawingWords): readonly Thing[] {
  const rods = rodNumbersOf(document);
  const objects = new Map(
    objectGroupsOf(document).flatMap(({ things }) =>
      things.map(({ id, kind, number }) => [
        id,
        words.thing(kind, rods.get(id) ?? (rods.has(id) || things.length === 1 ? null : number)),
      ]),
    ),
  );
  const boxes = document.wiring?.boxes ?? [];
  const says = ({ id, as }: Stood): string => {
    if (as.is === 'object') return objects.get(id) ?? '';
    if (as.is === 'rod') return words.thing('lightning_arrester', as.nth);
    const { thing } = as;
    if (thing.of === 'battery') return words.battery;
    return words.inverter(
      boxes.length === 1 ? null : boxes.findIndex((box) => box.id === thing.box) + 1,
    );
  };
  return stoodOf(document).map((stood) => ({ ...stood, says: says(stood) }));
}

export const thingsDrawn = (rings: readonly (readonly Spot[])[]): readonly SheetMark[] =>
  rings.length === 0
    ? []
    : marksOf('thing', [shapesDrawn({ ink: 'soft', fill: 'thing', wide: 0.25 }, rings)]);

/** Some roofs of the design with their names. */
export const roofsNamed = (
  document: StudioDocument,
  roofs: readonly number[],
): readonly { readonly index: number; readonly name: RoofName }[] =>
  roofs.flatMap((index) => {
    const name = roofNameOf(document, index);
    return name === null ? [] : [{ index, name }];
  });

/** A thing on a roof of a sheet. */
export interface ThingNamed {
  readonly says: string;
  readonly high: string;
  /** The letter that names it there, and the ground it takes; `null` for the wall round a roof, which has none. */
  readonly tag: { readonly letter: string; readonly ring: readonly GroundPoint[] } | null;
}

/** The parapets and the railings at the edges of some roofs: what each is and how high, alike ones once. */
export function wallsRound(
  document: StudioDocument,
  roofs: readonly number[],
  facts: RoofFacts,
  words: DrawingWords,
  highOf = words.length,
): readonly (readonly [string, string])[] {
  const found = roofsNamed(document, roofs).flatMap(({ index, name }) => {
    const roof = document.roofs[index];
    if (roof === undefined) return [];
    const { build } = parapetNow(document, roof, facts);
    return edgesOf(document, index, facts)
      .flat()
      .filter(({ wall, metres }) => wall && metres > 0)
      .map(({ metres }) => ({ name, build, high: highOf(metres) }));
  });
  const once = (named: boolean) => [
    ...new Map(
      found.map(({ name, build, high }) => {
        const says = words.layout.wall(build, named ? words.roof(name) : null);
        return [`${says} ${high}`, [says, high] as const];
      }),
    ).values(),
  ];
  // Where two roofs have different walls, each says whose it is.
  const plain = once(false);
  return plain.length > 1 && new Set(found.map(({ name }) => name)).size > 1 ? once(true) : plain;
}

/** What stands on the roofs of a sheet: the parts of the house, the things, and the walls round the roofs. */
export function thingsNamed(
  {
    document,
    facts,
    scene,
  }: { document: StudioDocument; facts: RoofFacts; scene: Pick<RoofScene, 'levels' | 'faces'> },
  roofs: readonly number[],
  words: DrawingWords,
): readonly ThingNamed[] {
  const ids = new Set(roofs.map((i) => document.roofs[i]?.id));
  const parts = roofsNamed(document, roofs).flatMap(({ index, name }) => {
    const [roof, level] = [document.roofs[index], scene.levels[index]];
    if (roof === undefined || level === undefined || name.kind === 'roof') return [];
    if (roofKindOf(roof) === 'hole') return [];
    // Over the roof it is on or cut out of: one that lies lower stands under it.
    const under = belongsTo(document, roof);
    const fromM = under === null ? level.footM : (scene.levels[under]?.topM ?? level.footM);
    const topM = roofHeights(scene, index)?.topM ?? level.topM;
    return [{ says: words.roof(name), highM: topM - fromM, ring: roof.corners }];
  });
  const stood = thingsOf(document, words).filter(({ on }) => on !== null && ids.has(on));
  return [
    ...[...parts, ...stood].map(({ says, highM, ring }, i) => ({
      ...{ says, high: words.layout.over(highM), tag: { letter: letterOf(i), ring } },
    })),
    ...wallsRound(document, roofs, facts, words).map(([says, high]) => ({ says, high, tag: null })),
  ];
}

const FIRST_LETTER = 'A'.charCodeAt(0);
const LETTERS = 26;

/** `A` to `Z`, then `AA`. */
export function letterOf(index: number): string {
  const last = String.fromCharCode(FIRST_LETTER + (index % LETTERS));
  return index < LETTERS ? last : `${letterOf(Math.floor(index / LETTERS) - 1)}${last}`;
}

const TAG = 3.4;

/** A letter on a dark square: the thing that a table of the sheet names. */
export function letterTag(says: string, [x, y]: Spot): readonly DrawingMark[] {
  const half = Math.max(2.7, wordsWide(says, TAG) / 2 + 0.9);
  return [
    boxDrawn(
      { ink: 'ink', fill: 'ink', wide: 0 },
      { x: x - half, y: y - 2.7, w: half * 2, h: 5.4 },
    ),
    wordsAmid(says, [x, y], TAG, { ink: 'paper', bold: true }),
  ];
}
