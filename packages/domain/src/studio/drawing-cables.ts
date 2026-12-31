import type { ConduitSize, WiringMarketFacts } from '../format/wiring-facts';
import { GI_STRIP } from './bom-count';
import { conduitFor } from './bom-lines';
import type { EarthPart } from './cables';
import type { CableGoes, CableMarked } from './drawing-electric';
import { batteryAt } from './wiring-battery';
import { type CableName, cableNameOf, type StringId } from './wiring-ids';
import { CORES, type Phased, type WiredAsk } from './wiring-parts';
import { earthSizesOf } from './wiring-protect-earth';
import { SPARE_TIMES } from './wiring-protect-grid';

/** Every cable of a wiring with its mark, W1, W2 and so on: the diagram and the cable schedule say the same one. */

const pipeOf = (sizes: readonly ConduitSize[], mm2: number): number | 'tray' =>
  conduitFor(sizes, mm2)?.mm ?? 'tray';

/** The place in a list as a person reads it; `null` in a list of one. */
const nthOf = <Item>(items: readonly Item[], is: (item: Item) => boolean): number | null =>
  items.length < 2 ? null : items.findIndex(is) + 1;

type Row = Omit<CableMarked, 'mark'>;
const NOT_MADE = {
  ...{ made: null, metres: null, lossPercent: null, state: null, pipe: null },
} as const satisfies Omit<Row, 'goes'>;

/** One cable of the grid's side, as it is worked out. */
function gridRow(goes: CableGoes, phased: Phased | undefined, facts: WiringMarketFacts): Row {
  if (phased === undefined) return { goes, ...NOT_MADE };
  const { part, phases } = phased;
  const { pick, hotKind: hot, metres, lossPercent } = part;
  return {
    ...{ goes, lossPercent, metres: metres / SPARE_TIMES },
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
    if (box === null) {
      const board = nthOf(cables.stands.boards, ({ from }) => from.includes(id));
      const goes = { from: 'string', nth, to: 'board', at: board } as const;
      return gridRow(goes, gridBy.get(cableNameOf({ of: 'string', string: id })), facts);
    }
    const combiner = at(id);
    const goes: CableGoes = {
      ...{ from: 'string', nth },
      ...(combiner < 0
        ? { to: 'inverter', at: wiring.boxes.length < 2 ? null : box }
        : { to: 'combiner', at: combiners.length < 2 ? null : combiner + 1 }),
    };
    const [cable, work] = [laid.get(id), works.get(id)];
    if (cable === undefined) return { goes, ...NOT_MADE };
    const metres = cable.metres / 2;
    if (work === undefined) return { goes, ...NOT_MADE, metres };
    const { pick, lossPercent, state } = work;
    return {
      ...{ goes, metres, lossPercent, state, made: { is: 'solar', pick } },
      pipe: pipeOf(facts.conduit.dc, pick.mm2),
    };
  });
}

/** What lies between combiners and inverters, and between batteries and theirs. */
function pairRows({ wiring, cables, worked, facts }: WiredAsk): readonly Row[] {
  const boxNth = (id: string) => nthOf(wiring.boxes, (box) => box.id === id);
  const pair = (
    goes: CableGoes,
    work: (typeof worked.combiners | typeof worked.batteries)[number] | undefined,
    laidM: number | undefined,
  ): Row => {
    if (work === undefined) return { goes, ...NOT_MADE, metres: laidM ?? null };
    const { pick, hotKind: hot, metres, lossPercent, state } = work;
    return {
      ...{ goes, lossPercent, state, metres: metres / SPARE_TIMES / 2 },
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
      return pair(goes, worked.combiners.find(same), cables.combiners.find(same)?.metres);
    }),
    ...(wiring.batteries ?? []).flatMap(({ joins }) => {
      if (joins === 'ac') return [];
      const goes = { from: 'battery', nth: null, at: boxNth(joins.box) } as const;
      const mine = ({ box }: { readonly box: string }) => box === joins.box;
      return [pair(goes, worked.batteries.find(mine), cables.batteries.find(mine)?.metres)];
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
    gridBy.has(cable) || lost.has(cable) ? [gridRow(goes, gridBy.get(cable), facts)] : [];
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
        ...{ goes: { from: 'earth', part, wires: same.length }, lossPercent: null, state: null },
        made: strip ? { is: 'strip', size: GI_STRIP } : { is: 'earth', mm2 },
        metres: same.reduce((sum, { metres }) => sum + metres, 0),
        pipe: strip ? facts.conduit.strapMm : null,
      };
    });
  });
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
