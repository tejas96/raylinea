import { DRAWING_COLUMN } from './drawing-frame';
import type { JointSeen } from './drawing-joints-kinds';
import { boltsOfJoint, type PieceToMake, pieceOfJoint } from './drawing-joints-says';
import type { LoadsAsk } from './drawing-loads-facts';
import { tablesSaid } from './drawing-loads-plan';
import { loadsSeen } from './drawing-loads-seen';
import type { ShopSeen } from './drawing-shop';
import { bareTables, isZinced, tablesWaiting } from './drawing-shop-notes';
import { spanSaid } from './drawing-size-lines';
import { type Block, type Fact, factsBlock, gridBlock, notesBlock } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { drilledByMaker } from './steel-holes';
import { CAST_FEET } from './steel-list-feet';
import { hangerPart, hangerSize } from './steel-list-lines';
import { steelBoltName } from './steel-section-name';

/** What stands beside the connection details: each bolt with its torque, the plates to make, and how it is read. */

/** What the drawing is made of. */
export interface JointsAsk {
  readonly ask: LoadsAsk;
  readonly shop: ShopSeen;
}

/** Numbers that follow one another, as one: 2 to 5. */
const numbersOf = (numbers: readonly number[], words: DrawingWords): string =>
  tablesSaid([...new Set(numbers)], words);

/** Each bolt of the steel, with the joints that it is in and how far it is turned. */
function boltsBlock(joints: readonly JointSeen[], words: DrawingWords): Block {
  const { bolts } = words.steel.joints;
  const kinds = new Map<string, { name: string; nm: number | null; at: number[] }>();
  joints.forEach((joint, i) => {
    for (const { bolt } of boltsOfJoint(joint)) {
      const name = steelBoltName(bolt);
      const key = `${name} ${bolt.torqueNm}`;
      const had = kinds.get(key) ?? { name, nm: bolt.torqueNm, at: [] };
      had.at.push(i + 1);
      kinds.set(key, had);
    }
  });
  return gridBlock({
    title: bolts.title,
    columns: [
      { head: bolts.bolt, share: 1.7, side: 'start' },
      { head: bolts.joint, share: 1, side: 'start' },
      { head: bolts.nm, share: 0.7, side: 'end', bold: true },
    ],
    rows: [...kinds.values()].map(({ name, nm, at }) => [
      name,
      numbersOf(at, words),
      nm === null ? bolts.maker : words.count(nm),
    ]),
  });
}

/** The plates and short pieces to make, those of one kind and size together. */
function platesBlock(joints: readonly JointSeen[], words: DrawingWords): readonly Block[] {
  const { plates } = words.steel.joints;
  const pieces = new Map<string, PieceToMake>();
  for (const joint of joints) {
    const piece = pieceOfJoint(joint);
    if (piece === null) continue;
    const key = `${piece.of} ${piece.size}`;
    pieces.set(key, { ...piece, many: piece.many + (pieces.get(key)?.many ?? 0) });
  }
  if (pieces.size === 0) return [];
  return [
    gridBlock({
      title: plates.title,
      columns: [
        { head: plates.part, share: 1.1, side: 'start' },
        { head: plates.mm, share: 1.5, side: 'start' },
        { head: plates.nos, share: 0.5, side: 'end', bold: true },
      ],
      rows: [...pieces.values()].map(({ of, size, many }) => [
        plates.name[of],
        size,
        words.count(many),
      ]),
    }),
  ];
}

/** The screws and the bolts that hold the rails to their roof. */
function fixingsBlock({ ask }: JointsAsk, words: DrawingWords): readonly Block[] {
  const { fixings } = words.steel.joints;
  const { lines, hangers } = ask.steel.fixings;
  const rows = [
    ...lines.map(({ kind, name, n }) => [fixings.name(kind), name, words.count(n)]),
    ...hangers.map((one) => [fixings.name(hangerPart(one)), hangerSize(one), words.count(one.n)]),
  ];
  if (rows.length === 0) return [];
  return [
    gridBlock({
      title: fixings.title,
      columns: [
        { head: '', share: 1.5, side: 'start' },
        { head: '', share: 1.1, side: 'start' },
        { head: '', share: 0.5, side: 'end', bold: true },
      ],
      rows,
    }),
  ];
}

/** What stands on one leg, and the concrete of its block. */
function feetBlock({ ask }: JointsAsk, words: DrawingWords, cast: boolean): readonly Block[] {
  const { feet } = words.steel.joints;
  const kilos = loadsSeen(ask, ask.steel).feet.flatMap(({ leg, kg }) => (leg ? [kg] : []));
  const { loads, span } = words.steel;
  const facts: readonly Fact[] = [
    ...(kilos.length === 0 ? [] : [[feet.load, spanSaid(kilos, loads.kg, span)] as const]),
    ...(cast ? [[feet.concrete, ask.concrete] as const] : []),
  ];
  return facts.length === 0 ? [] : [factsBlock(feet.title, facts)];
}

function notesOf(joints: readonly JointSeen[], asked: JointsAsk, words: DrawingWords) {
  const { notes } = words.steel.joints;
  // The joint of legs that lean has its own box, which says that it waits.
  const waits = tablesWaiting(asked.ask, asked.shop, ({ why }) => why !== 'tilted');
  const bare = bareTables(asked.ask);
  const has = (is: (joint: JointSeen) => boolean, note: string) => (joints.some(is) ? [note] : []);
  const ofMaker = (joint: JointSeen) =>
    boltsOfJoint(joint).some(({ bolt }) => bolt.torqueNm === null);
  return [
    notes.scale,
    ...has(({ of }) => of === 'leg_top', notes.fromTop),
    ...has(ofMaker, notes.maker),
    ...has(({ of }) => of === 'holder', notes.rails),
    ...(asked.shop.frames.some(drilledByMaker) ? [notes.kit] : []),
    ...(isZinced(asked.shop.made) ? [notes.paint] : []),
    ...(waits.length === 0 ? [] : [notes.byEngineer(tablesSaid(waits, words))]),
    ...(bare.length === 0 ? [] : [words.steel.ga.notes.noSteel(tablesSaid(bare, words))]),
    notes.engineer,
  ];
}

const castsFeet = (joint: JointSeen): boolean =>
  joint.of === 'foot' && CAST_FEET.includes(joint.foot.kind);

export const jointsColumn = (
  joints: readonly JointSeen[],
  asked: JointsAsk,
  words: DrawingWords,
): readonly Block[] => [
  boltsBlock(joints, words),
  ...platesBlock(joints, words),
  ...fixingsBlock(asked, words),
  ...feetBlock(asked, words, joints.some(castsFeet)),
  notesBlock(words.notes, notesOf(joints, asked, words), DRAWING_COLUMN.w),
];
