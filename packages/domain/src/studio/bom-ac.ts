import type { BomPlainPart } from './bom';
import { ENDS_A_CABLE } from './bom-dc';
import {
  type Counted,
  CUT_SPARE,
  mm2Named,
  type Piped,
  partNamed,
  pipesOf,
  smallPart,
  smallSized,
} from './bom-lines';
import type { CompanyCase } from './cables';
import type { SwitchPart } from './wiring-guards';
import type { SourceId } from './wiring-ids';
import { linesOf } from './wiring-lines';
import {
  type BoardParts,
  CORES,
  type Phased,
  phasedParts,
  powerGoesThrough,
  type WiredAsk,
  type WiringParts,
} from './wiring-parts';
import { type GridPart, SPARE_TIMES } from './wiring-protect-grid';

/**
 * The grid's side of a BOM: its cables in their pipes, the ACDBs with the breakers in them, and what the
 * power company asks for.
 */

/** What each case of the power company is bought as. */
const COMPANY = {
  solar_meter: 'generation_meter',
  lock_switch: 'lock_isolator',
  backup: 'changeover',
  controller: 'export_device',
} as const satisfies Readonly<Record<CompanyCase, BomPlainPart>>;

/**
 * How many pieces a cable is laid in: one more for each thing that stands in its way, the isolator beside
 * an inverter or a case of the power company.
 */
function piecesOf({ boxes, cases }: WiringParts, { goes, from }: GridPart): number {
  if (goes === 'to_meter') return 1 + cases.filter(({ kind }) => powerGoesThrough(kind)).length;
  const beside = boxes.some(
    ({ load, acSwitch }) => acSwitch !== null && from.includes(load.box.id),
  );
  return goes === 'to_board' && beside ? 2 : 1;
}

const cablesBought = (phased: readonly Phased[], parts: WiringParts): readonly Counted[] =>
  phased.flatMap(({ part, phases }): readonly Counted[] => {
    const { pick, metres, hotKind } = part;
    const { mm2, metal, sideBySide } = pick;
    const [cores, ends] = [CORES[phases], ENDS_A_CABLE * sideBySide * piecesOf(parts, part)];
    return [
      {
        ...{ group: 'ac', part: 'ac_cable' },
        name: { of: 'part', part: 'ac_cable', size: mm2Named(mm2), cores },
        spec: { kind: 'cable', metal, xlpe: hotKind },
        ...{ amount: (metres / SPARE_TIMES) * sideBySide, spare: CUT_SPARE, unit: 'm', rank: mm2 },
      },
      smallPart('ac', 'ac_gland', ends),
      smallSized('ac', 'ac_lug', mm2, ends * cores),
    ];
  });

/** What lies in a pipe: all of a cable, and of a line of small inverters only what is off the frames. */
function pipedAc({ wiring, cables, worked }: WiredAsk): readonly Piped[] {
  const offM = new Map<SourceId, number>(linesOf(wiring).map(({ string }) => [string.id, 0]));
  for (const { cables: ids, metres } of cables.stretches) {
    for (const id of ids) {
      const had = offM.get(id);
      if (had !== undefined) offM.set(id, had + metres);
    }
  }
  return worked.grid.map(({ from, pick, metres }) => {
    const [only] = from;
    const line = from.length === 1 && only !== undefined ? offM.get(only) : undefined;
    const mm2 = Array<number>(pick.sideBySide).fill(pick.mm2);
    return { mm2, metres: line ?? metres / SPARE_TIMES };
  });
}

/** The ACDBs that stand, and the main ones they end at. */
function boardsBought({ boards, mains, surge }: WiringParts): readonly Counted[] {
  const board =
    (part: 'acdb' | 'main_acdb') =>
    ({ breakers, out, leak }: BoardParts): Counted => ({
      ...{ group: 'ac', part, name: partNamed(part), amount: 1 },
      spec: { kind: 'acdb', breakers, out: out?.size ?? null, leak, surge },
    });
  return [...boards.map(board('acdb')), ...mains.map(board('main_acdb'))];
}

/** The SPDs at the ends of a long way that no ACDB stands at. */
function surgeBought({ boxes, atMeter, surge }: WiringParts): readonly Counted[] {
  const one = (at: 'inverter' | 'meter', amount: number, rank: number): Counted => ({
    ...{ group: 'ac', part: 'ac_spd', name: partNamed('ac_spd'), amount, rank },
    spec: { kind: 'surge', surge, at },
  });
  return [
    one('inverter', boxes.filter(({ acSurge }) => acSurge).length, 0),
    one('meter', atMeter ? 1 : 0, 1),
  ];
}

/** The isolators beside the inverters, the cases the power company asks for, and its own meter. */
function casesBought({ boxes, cases, netMeter }: WiringParts): readonly Counted[] {
  const sizeOf = (size: SwitchPart | null): Counted['spec'] => size && { kind: 'switch', ...size };
  return [
    ...boxes.flatMap(({ acSwitch }): readonly Counted[] =>
      acSwitch === null
        ? []
        : [
            {
              ...{ group: 'ac', part: 'ac_isolator', name: partNamed('ac_isolator'), amount: 1 },
              ...{ spec: sizeOf(acSwitch.size), rank: acSwitch.size?.amps ?? 0 },
            },
          ],
    ),
    ...cases.map(({ kind, size }): Counted => {
      const part = COMPANY[kind];
      return { group: 'ac', part, name: partNamed(part), spec: sizeOf(size), amount: 1 };
    }),
    { group: 'ac', part: 'net_meter', name: partNamed('net_meter'), amount: netMeter ? 1 : 0 },
  ];
}

/** The grid's side of a wiring. */
export const acBought = (ask: WiredAsk, parts: WiringParts): readonly Counted[] => [
  ...cablesBought(phasedParts(ask), parts),
  ...pipesOf('ac', pipedAc(ask), ask.facts.conduit),
  ...boardsBought(parts),
  ...surgeBought(parts),
  ...casesBought(parts),
];
