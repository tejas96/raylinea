import type { SteelBolt, SteelFoot, SteelSize } from './steel';
import type { BoltFit, SteelBoltMade } from './steel-bolt-fit';
import {
  type BoltKey,
  barCodeOf,
  type FootKey,
  length3,
  minus3,
  NO_KEY,
  NO_LINE,
  type PlateKey,
  type SizeKey,
  type SteelPieces,
  type SteelPlateMade,
  spotCodeOf,
  type V3,
} from './steel-maker';

/**
 * The emitters of `steel-maker.ts`, writing into plain lists that become typed arrays once, at the
 * end: the maker pushes numbers as it goes, and the answer is one set of lists a worker hands over.
 */

/**
 * A section as the yard sells it: two parts of one section are one line of the cut plan, the marks and
 * the list, whoever set them (`setBy`) and in whatever order the stored keys came back.
 */
const sizeBought = (size: SteelSize): string =>
  [size.shape, size.h, size.b, size.t, size.lip ?? '', size.mat, size.grade, size.kgM].join('|');
/** A foot by what it is made of: its kind, block, anchor, plate and bars. */
const footBought = (foot: SteelFoot): string =>
  [
    foot.kind,
    foot.sizeMm.join('x'),
    foot.anchorMm,
    foot.plateMm.join('x'),
    foot.bars === undefined ? '' : `${foot.bars.n}x${foot.bars.dMm}x${foot.bars.deepMm}`,
    foot.aboveSoilMm ?? '',
  ].join('|');
/** A bolt by its size, length, count, finish and torque, and what goes on it. */
const boltBought = (bolt: SteelBoltMade): string =>
  [
    bolt.d,
    bolt.long,
    bolt.n,
    bolt.finish,
    bolt.torqueNm ?? '',
    bolt.sleevesMm.join('x'),
    bolt.washer === null ? '' : `${bolt.washer.mm.join('x')}x${bolt.washer.n}`,
  ].join('|');
/** A bolt as made, its own fields only: one with no fit takes no sleeve and no washer. */
const boltMade = (bolt: SteelBolt & Partial<BoltFit>): SteelBoltMade => ({
  d: bolt.d,
  long: bolt.long,
  n: bolt.n,
  finish: bolt.finish,
  torqueNm: bolt.torqueNm,
  sleevesMm: bolt.sleevesMm ?? [],
  washer: bolt.washer ?? null,
  kg: bolt.kg ?? 0,
});
/** A plate by its sides and its holes. */
const plateBought = (plate: SteelPlateMade): string =>
  [
    plate.mm.join('x'),
    ...plate.holes.map((hole) => `${hole.atMm},${hole.acrossMm},${hole.mm}`),
  ].join('|');

/** A list of things each kept once, by itself or by one bought the same. */
function keysOf<T, Key extends number>(bought: (one: T) => string) {
  const list: T[] = [];
  const known = new Map<unknown, Key>();
  return {
    list,
    key(one: T): Key {
      const byObject = known.get(one);
      if (byObject !== undefined) return byObject;
      const text = bought(one);
      const key = known.get(text) ?? ((list.push(one) - 1) as Key);
      known.set(one, key);
      known.set(text, key);
      return key;
    },
  };
}

/** A sum of each kind kept by all it reads, one level of the map for each thing read. */
function sumsKept(): SteelPieces['once'] {
  const root = new Map<unknown, unknown>();
  return <Made>(reads: readonly unknown[], make: () => Made): Made => {
    let at = root;
    for (const read of reads) {
      const next = (at.get(read) as Map<unknown, unknown> | undefined) ?? new Map();
      at.set(read, next);
      at = next;
    }
    if (!at.has(root)) at.set(root, make());
    return at.get(root) as Made;
  };
}

const push3 = (list: number[], a: V3) => list.push(a[0], a[1], a[2]);

const listsOf = <Name extends string>(names: readonly Name[]): Record<Name, number[]> =>
  Object.fromEntries(names.map((name) => [name, []])) as unknown as Record<Name, number[]>;

const BAR_LISTS = [
  'kind',
  'size',
  'from',
  'to',
  'up',
  'long',
  'row',
  'line',
  'end',
  'tentSide',
] as const;
const SPOT_LISTS = [
  'kind',
  'key',
  'at',
  'up',
  'along',
  'long',
  'side',
  'bolt',
  'row',
  'line',
  'end',
  'tentSide',
] as const;
/** How many numbers each list keeps for one part. */
const WIDE: Readonly<Record<string, number>> = { from: 3, to: 3, up: 3, at: 3, along: 3 };

/** The emitters, each table's parts after the last. */
export function steelPiecesOf(): SteelPieces {
  const sizes = keysOf<SteelSize, SizeKey>(sizeBought);
  const feet = keysOf<SteelFoot, FootKey>(footBought);
  const bolts = keysOf<SteelBoltMade, BoltKey>(boltBought);
  const plates = keysOf<SteelPlateMade, PlateKey>(plateBought);
  // A bolt given again as the same object is made once.
  const madeBolts = new Map<object, SteelBoltMade>();
  const bar = listsOf(BAR_LISTS);
  const spot = listsOf(SPOT_LISTS);
  let row = 0;
  let tentSide = 0;
  return {
    row: (index) => {
      row = index;
      tentSide = 0;
    },
    tentSide: (side) => {
      tentSide = side;
    },
    bar(kind, size, from, to, up, line = NO_LINE, end = 0) {
      bar.kind.push(barCodeOf(kind));
      bar.size.push(size === null ? NO_KEY : sizes.key(size));
      push3(bar.from, from);
      push3(bar.to, to);
      push3(bar.up, up);
      bar.long.push(length3(minus3(to, from)));
      bar.row.push(row);
      bar.line.push(line);
      bar.tentSide.push(tentSide);
      return bar.end.push(end) - 1;
    },
    spot(kind, at, up, along, ...given) {
      // Every field of a part's own list, whichever kind it is.
      const more: Partial<Record<'long' | 'side' | 'key' | 'bolt' | 'line' | 'end', number>> =
        given[0] ?? {};
      spot.kind.push(spotCodeOf(kind));
      spot.key.push(more.key ?? NO_KEY);
      push3(spot.at, at);
      push3(spot.up, up);
      push3(spot.along, along);
      spot.long.push(more.long ?? 0);
      spot.side.push(more.side ?? 0);
      spot.bolt.push(more.bolt ?? NO_KEY);
      spot.row.push(row);
      spot.line.push(more.line ?? NO_LINE);
      spot.tentSide.push(tentSide);
      return spot.end.push(more.end ?? 0) - 1;
    },
    footKey: (foot) => feet.key(foot),
    boltKey(one) {
      const made = madeBolts.get(one) ?? boltMade(one);
      madeBolts.set(one, made);
      return bolts.key(made);
    },
    plateKey: (plate) => plates.key(plate),
    sizeKey: (size) => sizes.key(size),
    once: sumsKept(),
    counts: () => ({ bars: bar.kind.length, spots: spot.kind.length }),
    backTo(to) {
      for (const [name, list] of Object.entries(bar)) list.length = to.bars * (WIDE[name] ?? 1);
      for (const [name, list] of Object.entries(spot)) list.length = to.spots * (WIDE[name] ?? 1);
    },
    made: (rows) => ({
      sizes: sizes.list,
      feet: feet.list,
      bolts: bolts.list,
      plates: plates.list,
      bars: {
        count: bar.kind.length,
        kind: Uint8Array.from(bar.kind),
        size: Uint16Array.from(bar.size),
        from: Float32Array.from(bar.from),
        to: Float32Array.from(bar.to),
        up: Float32Array.from(bar.up),
        long: Float32Array.from(bar.long),
        row: Uint32Array.from(bar.row),
        line: Uint16Array.from(bar.line),
        end: Uint8Array.from(bar.end),
        tentSide: Uint8Array.from(bar.tentSide),
      },
      spots: {
        count: spot.kind.length,
        kind: Uint8Array.from(spot.kind),
        key: Uint16Array.from(spot.key),
        at: Float32Array.from(spot.at),
        up: Float32Array.from(spot.up),
        along: Float32Array.from(spot.along),
        long: Float32Array.from(spot.long),
        side: Int8Array.from(spot.side),
        bolt: Uint16Array.from(spot.bolt),
        row: Uint32Array.from(spot.row),
        line: Uint16Array.from(spot.line),
        end: Uint8Array.from(spot.end),
        tentSide: Uint8Array.from(spot.tentSide),
      },
      rows,
    }),
  };
}
