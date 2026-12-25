import type { WiringMarketFacts } from '../format/wiring-facts';
import {
  type Counted,
  CUT_SPARE,
  mm2Named,
  type Piped,
  partNamed,
  pipesOf,
  sizedPart,
  smallPart,
  smallSized,
} from './bom-lines';
import { type StringCable, type WiringCables, wayLengthM } from './cables';
import type { StudioWiring } from './wiring';
import type { BoxId, StringId } from './wiring-ids';
import type { BoxFacts } from './wiring-lengths';
import { type StringWork, surgeAskedOf, type WiringWorked } from './wiring-protect';
import { SPARE_TIMES } from './wiring-protect-grid';
import type { BoxLoad, WiringRead } from './wiring-reads';

/**
 * The panels' side of a BOM: the red and the black cable, their connectors, the box before each inverter,
 * the pipes, and the cables of combiners and batteries.
 */

/** What the count of a wiring reads: what the Wiring step worked out. */
export interface WiredAsk {
  readonly wiring: StudioWiring;
  readonly read: WiringRead;
  readonly cables: WiringCables;
  readonly worked: WiringWorked;
  readonly facts: WiringMarketFacts;
}

/** The glands and lugs of a string's two cables, in and out of what they go through, and at a combiner; and of any one cable: ours, confirm. */
const ENDS_A_STRING = 4;
const ENDS_ON_COMBINER = 2;
export const ENDS_A_CABLE = 2;
/** Connectors: at both ends of a string, and one for each cable between two rows. */
const PAIRS_A_STRING = 2;

/** The red and the black cable of one string: its two ways, half of what lies between its rows, and its room. */
function redAndBlack({ ends, jumps, metres }: StringCable): readonly [number, number] {
  const [plus, minus] = [ends[0], ends[1]].map((way) => (way === undefined ? 0 : wayLengthM(way)));
  const between = jumps.reduce((sum, way) => sum + wayLengthM(way), 0);
  const room = metres - (plus ?? 0) - (minus ?? 0) - between;
  const half = (between + room) / 2;
  return [(plus ?? 0) + half, (minus ?? 0) + half];
}

/** A pair of cables of one size, plus and minus, `metres` each. */
const pairOf = (
  parts: readonly [
    'dc_red' | 'combiner_red' | 'battery_red',
    'dc_black' | 'combiner_black' | 'battery_black',
  ],
  mm2: number,
  spec: Counted['spec'],
  metres: readonly [number, number],
): readonly Counted[] =>
  parts.map((part, i) => ({
    ...{ group: 'dc', key: part, name: sizedPart(part, mm2Named(mm2)), rank: mm2 },
    ...{ spec: spec ?? null, amount: metres[i] ?? 0, spare: CUT_SPARE, unit: 'm' },
  }));

/** Whether an inverter has an SPD of its own inside that is enough: a type 3 is not, and neither is a silent datasheet. */
export const surgeInside = (type: BoxFacts['surgeDc']): boolean =>
  type != null && type !== 'none' && type !== 'type_3';

/**
 * Whether a DC box stands before an inverter: not where its datasheet has the isolator and the SPD
 * inside and no string needs a fuse (MNRE 6.1). A datasheet that says nothing keeps the box.
 */
function boxStands({ spec }: BoxLoad, strings: readonly StringWork[]): boolean {
  if (strings.some(({ needsFuse }) => needsFuse)) return true;
  return spec?.dcSwitch !== 'yes' || !surgeInside(spec.surgeDc);
}

/** The DC box of each inverter that has one, and the strings that go through it. */
export function dcBoxesOf({ read, cables, worked }: WiredAsk) {
  const combined = new Set(cables.combinerStands.map(({ box }) => box));
  return read.boxes.flatMap((load) => {
    if (combined.has(load.box.id) || load.strings.length === 0) return [];
    const strings = worked.strings.filter(({ nth }) => load.strings.includes(nth));
    return boxStands(load, strings) ? [{ load, strings }] : [];
  });
}

function dcdbsOf(ask: WiredAsk): readonly Counted[] {
  return dcBoxesOf(ask).map(({ load, strings }) => {
    const { inputs } = load;
    const used = inputs.filter((input) => input.strings.length > 0).length;
    const isolators = inputs.length === 0 ? null : used;
    const fuses = strings.flatMap(({ fuseA }) => fuseA ?? []);
    const fuseA = fuses.length === 0 ? null : Math.max(...fuses);
    return {
      ...{ group: 'dc', key: 'dcdb', name: partNamed('dcdb'), amount: 1 },
      spec: { kind: 'dcdb', isolators, surge: surgeAskedOf(ask.worked), fuseA },
    };
  });
}

/**
 * What stands on a string's cable besides the DC box: an SPD at the panels where the way is long, one for
 * each string since each has cables of its own there, and an isolator for each input in use where the
 * cable enters a house. A combiner is the SPD of its strings.
 */
function dcGuardsOf(ask: WiredAsk): readonly Counted[] {
  const { read, cables, worked, facts } = ask;
  const combined = new Set(cables.combinerStands.flatMap(({ strings }) => strings));
  const far = worked.strings.filter(
    ({ string, wayM }) => wayM > facts.surge.bothEndsPastM && !combined.has(string),
  );
  const isolators = read.boxes.map(({ box, inputs }) => {
    const used = inputs.filter(({ strings }) => strings.length > 0).length;
    return entersHouse(ask).has(box.id) ? Math.max(1, used) : 0;
  });
  return [
    {
      ...{ group: 'dc', key: 'dc_spd', name: partNamed('dc_spd'), amount: far.length },
      spec: { kind: 'surge', surge: surgeAskedOf(worked), at: 'panels' },
    },
    {
      ...{ group: 'dc', key: 'dc_isolator', name: partNamed('dc_isolator') },
      amount: isolators.reduce((sum, count) => sum + count, 0),
    },
  ];
}

/** The inverters in a room that panels lead to: their cable goes through an isolator where it enters the house. */
const entersHouse = ({ worked, read }: WiredAsk): ReadonlySet<BoxId> => {
  const fed = new Set(read.boxes.flatMap(({ box, strings }) => (strings.length > 0 ? box.id : [])));
  return new Set(
    worked.boxes.flatMap(({ box, insideSwitch }) => (insideSwitch && fed.has(box) ? box : [])),
  );
};

/** The cables, connectors, glands and lugs of the strings. */
function stringsBought(ask: WiredAsk): readonly Counted[] {
  const { cables, worked } = ask;
  const inside = entersHouse(ask);
  const byId = new Map(cables.strings.map((cable) => [cable.string, cable]));
  const onCombiner = new Set(
    cables.combinerStands.flatMap(({ strings }) => strings.map((id): StringId => id)),
  );
  const boxed = new Set(dcBoxesOf(ask).flatMap(({ strings }) => strings.map(({ nth }) => nth)));
  return worked.strings.flatMap(({ string, nth, pick }): readonly Counted[] => {
    const cable = byId.get(string);
    if (cable === undefined || cable.box === null) return [];
    const combined = onCombiner.has(string);
    const through = (boxed.has(nth) ? 1 : 0) + (inside.has(cable.box) ? 1 : 0);
    const ends = combined ? ENDS_ON_COMBINER : through * ENDS_A_STRING;
    const pairs = (combined ? 1 : PAIRS_A_STRING) + cable.jumps.length;
    const spec = { kind: 'cable', metal: pick.metal, xlpe: false } as const;
    return [
      ...pairOf(['dc_red', 'dc_black'], pick.mm2, spec, redAndBlack(cable)),
      { ...smallPart('dc', 'mc4', pairs), unit: 'pairs' },
      smallPart('dc', 'dc_gland', ends),
      smallSized('dc', 'dc_lug', pick.mm2, ends),
    ];
  });
}

/** The combiners and their thick cables: there and back, each as many side by side as it takes. */
const combinersBought = (ask: WiredAsk): readonly Counted[] =>
  ask.worked.combiners.flatMap((each): readonly Counted[] => {
    const { box, strings, switchA, metres, pick, hotKind } = each;
    const oneM = (metres / SPARE_TIMES / 2) * pick.sideBySide;
    const pieces = entersHouse(ask).has(box) ? 2 : 1;
    const ends = 2 * pick.sideBySide * pieces * ENDS_A_CABLE;
    const spec = { kind: 'cable', metal: pick.metal, xlpe: hotKind } as const;
    return [
      {
        ...{ group: 'dc', key: 'combiner', name: partNamed('combiner'), amount: 1 },
        ...{ spec: { kind: 'combiner', strings, switchA }, rank: strings },
      },
      ...pairOf(['combiner_red', 'combiner_black'], pick.mm2, spec, [oneM, oneM]),
      smallPart('dc', 'dc_gland', ends),
      smallSized('dc', 'dc_lug', pick.mm2, ends),
    ];
  });

/** The cable of a battery on a hybrid's port, and the fuse at the battery. */
const batteriesBought = ({ worked }: WiredAsk): readonly Counted[] =>
  worked.batteries.flatMap(({ metres, pick, hotKind, fuseA }): readonly Counted[] => {
    const oneM = (metres / SPARE_TIMES / 2) * pick.sideBySide;
    const spec = { kind: 'cable', metal: pick.metal, xlpe: hotKind } as const;
    const fuse: Counted | null =
      typeof fuseA === 'number'
        ? {
            ...{ group: 'dc', key: 'battery_fuse', name: sizedPart('battery_fuse', `${fuseA} A`) },
            ...{ amount: 1, rank: fuseA },
          }
        : null;
    return [
      ...pairOf(['battery_red', 'battery_black'], pick.mm2, spec, [oneM, oneM]),
      ...(fuse === null ? [] : [fuse]),
    ];
  });

/** Everything of the panels' side that lies in a pipe: a stretch the strings share is there once. */
function pipedDc({ cables, worked }: WiredAsk): readonly Piped[] {
  const mm2Of = new Map(worked.strings.map(({ string, pick }) => [string, pick.mm2]));
  const shared = cables.stretches.map(
    ({ cables: ids, metres }): Piped => ({ mm2: ids.flatMap((id) => mm2Of.get(id) ?? []), metres }),
  );
  const thick = [...worked.combiners, ...worked.batteries].map(
    ({ pick, metres }): Piped => ({
      mm2: Array<number>(2 * pick.sideBySide).fill(pick.mm2),
      metres: metres / SPARE_TIMES / 2,
    }),
  );
  return [...shared, ...thick];
}

/** The panels' side of a wiring. */
export const dcBought = (ask: WiredAsk): readonly Counted[] => [
  ...stringsBought(ask),
  ...dcdbsOf(ask),
  ...dcGuardsOf(ask),
  ...combinersBought(ask),
  ...batteriesBought(ask),
  ...pipesOf('dc', pipedDc(ask), ask.facts.conduit),
];
