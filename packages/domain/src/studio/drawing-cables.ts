import type { ConduitSize, WiringMarketFacts } from '../format/wiring-facts';
import { GI_STRIP } from './bom-count';
import { conduitFor } from './bom-lines';
import type { EarthPart, EarthWire } from './cables';
import type { CableGoes, CableMarked } from './drawing-electric';
import { batteryAt } from './wiring-battery';
import { type CableName, cableNameOf, type StringId } from './wiring-ids';
import { CORES, type Phased, type WiredAsk } from './wiring-parts';
import { earthSizesOf } from './wiring-protect-earth';
import { SPARE_TIMES } from './wiring-protect-grid';
import type { Earthed } from './wiring-shapes';

/** Every cable of a wiring with its mark, W1, W2 and so on: the diagram and the cable schedule say the same one. */

const pipeOf = (sizes: readonly ConduitSize[], mm2: number): number | 'tray' =>
  conduitFor(sizes, mm2)?.mm ?? 'tray';

/** The place in a list as a person reads it; `null` in a list of one. */
const nthOf = <Item>(items: readonly Item[], is: (item: Item) => boolean): number | null =>
  items.length < 2 ? null : items.findIndex(is) + 1;

type Row = Omit<CableMarked, 'mark'>;
const NOT_MADE = {
  ...{ made: null, metres: null, lossPercent: null, state: null, pipe: null },
} as const satisfies Omit<Row, 'goes' | 'cable'>;

/** One cable of the grid's side, as it is worked out. */
function gridRow(
  { cable, goes }: Pick<Row, 'cable' | 'goes'>,
  phased: Phased | undefined,
  facts: WiringMarketFacts,
): Row {
  if (phased === undefined) return { cable, goes, ...NOT_MADE };
  const { part, phases } = phased;
  const { pick, hotKind: hot, metres, lossPercent } = part;
  return {
    ...{ cable, goes, lossPercent, metres: metres / SPARE_TIMES },
    // With no breaker of the list an engineer groups what feeds it: no cable is at fault.
    state: part.breakerA === null ? null : part.state,
    made: { is: 'ac', pick, hot, cores: CORES[phases] },
    pipe: pipeOf(facts.conduit.ac, pick.mm2),
  };
}

/** The strings, and the AC lines of small inverters: the mark of each is its own number. */
function stringRows(
  { wiring, read, cables, worked, facts }: WiredAsk,
  gridBy: ReadonlyMap<CableName, Phased>,
): readonly Row[] {
  const works = new Map(worked.strings.map((work) => [work.string, work]));
  const laid = new Map(cables.strings.map((cable) => [cable.string, cable]));
  const combiners = cables.combinerStands;
  const at = (id: StringId) => combiners.findIndex(({ strings }) => strings.includes(id));
  return read.strings.map(({ string: { id }, nth, box }): Row => {
    const name = cableNameOf({ of: 'string', string: id });
    if (box === null) {
      const board = nthOf(cables.stands.boards, ({ from }) => from.includes(id));
      const goes = { from: 'string', nth, to: 'board', at: board } as const;
      return gridRow({ cable: name, goes }, gridBy.get(name), facts);
    }
    const combiner = at(id);
    const goes: CableGoes = {
      ...{ from: 'string', nth },
      ...(combiner < 0
        ? { to: 'inverter', at: wiring.boxes.length < 2 ? null : box }
        : { to: 'combiner', at: combiners.length < 2 ? null : combiner + 1 }),
    };
    const [cable, work] = [laid.get(id), works.get(id)];
    if (cable === undefined) return { cable: name, goes, ...NOT_MADE };
    const metres = cable.metres / 2;
    if (work === undefined) return { cable: name, goes, ...NOT_MADE, metres };
    const { pick, lossPercent, state } = work;
    return {
      ...{ cable: name, goes, metres, lossPercent, state, made: { is: 'solar', pick } },
      pipe: pipeOf(facts.conduit.dc, pick.mm2),
    };
  });
}

/** What lies between combiners and inverters, and between batteries and theirs. */
function pairRows({ wiring, cables, worked, facts }: WiredAsk): readonly Row[] {
  const boxNth = (id: string) => nthOf(wiring.boxes, (box) => box.id === id);
  const pair = (
    { cable, goes }: Pick<Row, 'cable' | 'goes'>,
    work: (typeof worked.combiners | typeof worked.batteries)[number] | undefined,
    laidM: number | undefined,
  ): Row => {
    if (work === undefined) return { cable, goes, ...NOT_MADE, metres: laidM ?? null };
    const { pick, hotKind: hot, metres, lossPercent, state } = work;
    return {
      ...{ cable, goes, lossPercent, state, metres: metres / SPARE_TIMES / 2 },
      ...{ made: { is: 'pair', pick, hot }, pipe: pipeOf(facts.conduit.dc, pick.mm2) },
    };
  };
  const { combinerStands } = cables;
  return [
    ...combinerStands.map((stand) => {
      const same = (one: { readonly box: string; readonly nth: number }) =>
        one.box === stand.box && one.nth === stand.nth;
      const nth = nthOf(combinerStands, same);
      const goes = { from: 'combiner', nth, at: boxNth(stand.box) } as const;
      const cable = cableNameOf({ of: 'combiner', box: stand.box, nth: stand.nth });
      const laidM = cables.combiners.find(same)?.metres;
      return pair({ cable, goes }, worked.combiners.find(same), laidM);
    }),
    ...(wiring.batteries ?? []).flatMap(({ joins }) => {
      if (joins === 'ac') return [];
      const goes = { from: 'battery', nth: null, at: boxNth(joins.box) } as const;
      const mine = ({ box }: { readonly box: string }) => box === joins.box;
      const cable = cableNameOf({ of: 'battery', joins: joins.box });
      const laidM = cables.batteries.find(mine)?.metres;
      return [pair({ cable, goes }, worked.batteries.find(mine), laidM)];
    }),
  ];
}

/** The cables of the grid's side from the inverters on, in the order the power goes. */
function gridRows(
  { wiring, cables, facts }: WiredAsk,
  gridBy: ReadonlyMap<CableName, Phased>,
): readonly Row[] {
  const { boards, mains } = cables.stands;
  const lost = new Set(cables.gridLost.map(({ cable }) => cable));
  const boardOf = (id: string) => nthOf(boards, ({ from }) => from.some((each) => each === id));
  const row = (cable: CableName, goes: CableGoes): readonly Row[] =>
    gridBy.has(cable) || lost.has(cable)
      ? [gridRow({ cable, goes }, gridBy.get(cable), facts)]
      : [];
  const onAc = batteryAt(wiring, 'ac') !== null;
  return [
    ...wiring.boxes.flatMap(({ id }, i) =>
      row(cableNameOf({ of: 'box', box: id }), {
        ...{ from: 'inverter', nth: wiring.boxes.length < 2 ? null : i + 1, at: boardOf(id) },
      }),
    ),
    ...(onAc ? row('battery:ac', { from: 'ac_battery', nth: null, at: boardOf('ac') }) : []),
    ...(mains.length === 0
      ? []
      : boards.flatMap(({ cable, main }, i) =>
          row(cable, {
            ...{ from: 'board', nth: boards.length < 2 ? null : i + 1 },
            at: mains.length < 2 ? null : main + 1,
          }),
        )),
    ...row('meter', { from: 'last', main: mains.length > 0 }),
  ];
}

const EARTH_ORDER = [
  'frames',
  'boxes',
  'lightning',
  'joint',
] as const satisfies readonly EarthPart[];

const pitsAt = (wires: readonly EarthWire[]): readonly Earthed[] => [
  ...new Set(wires.flatMap(({ to }) => to ?? [])),
];

/** The earth: the wires of one kind and one size together. */
function earthRows({ cables, worked, facts }: WiredAsk): readonly Row[] {
  const { wires } = cables.earth;
  const picks = [...worked.grid, ...worked.batteries, ...worked.combiners];
  const mm2Of = earthSizesOf(wires, worked.earthMm2, picks, facts.earth);
  return EARTH_ORDER.flatMap((part): Row[] => {
    const mine = wires.filter((wire) => wire.part === part);
    const sizes = [...new Set(mine.map(mm2Of))].sort((a, b) => a - b);
    return sizes.map((mm2) => {
      const same = mine.filter((wire) => mm2Of(wire) === mm2);
      const strip = part === 'lightning';
      return {
        ...{ cable: null, goes: { from: 'earth', part, wires: same.length, to: pitsAt(same) } },
        ...{ lossPercent: null, state: null },
        made: strip ? { is: 'strip', size: GI_STRIP } : { is: 'earth', mm2 },
        metres: same.reduce((sum, { metres }) => sum + metres, 0),
        pipe: strip ? facts.conduit.strapMm : null,
      };
    });
  });
}

/** The strings that have two rows with no way between them, by their numbers: their metres lack that cable. */
export function cutStringsOf({
  read,
  cables,
}: Pick<WiredAsk, 'read' | 'cables'>): readonly number[] {
  const cut = new Set(
    cables.strings.flatMap(({ string, jumpsLost }) => (jumpsLost > 0 ? [string] : [])),
  );
  return read.strings.flatMap(({ string, nth }) => (cut.has(string.id) ? [nth] : []));
}

/** The cables of a wiring in the order of their marks: the strings, then what carries their power on, then the earth. */
export function cablesMarked(ask: WiredAsk, phased: readonly Phased[]): readonly CableMarked[] {
  const gridBy = new Map(phased.map((each) => [each.part.cable, each]));
  const rows = [
    ...stringRows(ask, gridBy),
    ...pairRows(ask),
    ...gridRows(ask, gridBy),
    ...earthRows(ask),
  ];
  return rows.map((row, i) => ({ mark: i + 1, ...row }));
}
