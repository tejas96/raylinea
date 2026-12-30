import { buildingsWithTables } from './drawing-buildings';
import { type CoverAsk, placeRows } from './drawing-cover';
import { heightKnown, roofHeights } from './drawing-heights';
import { countedNotes, roofBuilt } from './drawing-loads-facts';
import { pressSaid, roofKilos, sumOf } from './drawing-loads-lists';
import {
  heaviestFoot,
  type LoadsSeen,
  loadsSeen,
  type SteelAsked,
  type TableLoaded,
} from './drawing-loads-seen';
import type { Fact } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { HouseFact, HouseFacts, HouseSaid } from './roof-certificate';
import { roofNameOf } from './roof-names';

/** What stands on each building, for its roof certificate: from the same sums as the loads sheet. */

/** A building of the design, and what its certificate says of it. */
export interface HouseCertified extends HouseSaid {
  /** The ids of all its roofs, one with no table on it too. */
  readonly roofIds: readonly string[];
}

type HousesAsk = Omit<CoverAsk, 'legs' | 'wired' | 'yearKwh' | 'people'> & {
  readonly steel: SteelAsked;
};

/** A part of the marks of a roof; metres to the decimetre, so two machines say the same. */
const TENTHS = 10;
const tenths = (value: number): number => Math.round(value * TENTHS) / TENTHS;

const plain = ([name, says]: Fact): HouseFact => ({ name, says, warns: false });

/** What one roof is and carries, as facts and as its part of the mark. */
function roofSaid(
  { document, facts, scene }: HousesAsk,
  tables: readonly TableLoaded[],
  index: number,
  words: DrawingWords,
) {
  const [roof, name] = [document.roofs[index], roofNameOf(document, index)];
  if (roof === undefined || name === null) return [];
  const { roof: says, roofs, kg: kilos, place } = words.steel.loads;
  const { shape, material, materialName, checked, slab } = roofBuilt(document, roof, facts);
  const { m2, kg, lacks } = roofKilos(document, tables, index);
  const at = roofHeights(scene, index);
  const is = says.is(shape, material, materialName);
  const known = heightKnown(document, index);
  const onEach = m2 === 0 ? [] : [roofs.onEach(pressSaid(kg, m2, words))];
  const weight = sumOf(kg, lacks, [kilos(kg), ...onEach].join(', '), words);
  const said: readonly HouseFact[] = [
    { name: says.kind, says: checked ? is : says.unchecked(is), warns: !checked },
    ...(at === null
      ? []
      : [{ name: place.height, says: words.place.over(at, known), warns: !known }]),
    ...(slab === 'none'
      ? []
      : [
          {
            name: says.thick,
            says: slab.mm === null ? says.ask : says.unchecked(says.slab(slab.mm)),
            warns: true,
          },
        ]),
    plain([roofs.heads.area, words.area(m2)]),
    typeof weight === 'string'
      ? plain([roofs.heads.weight, weight])
      : { name: roofs.heads.weight, says: weight.warns, warns: true },
  ];
  const heights = at && [tenths(at.lowM), tenths(at.topM)];
  const thick = slab === 'none' ? slab : slab.mm;
  const carries = [Math.round(m2), Math.round(kg), lacks];
  const mark = [shape, material, materialName, heights, thick, ...carries];
  return [{ title: words.roof(name), facts: said, mark }];
}

function houseSeen(
  ask: HousesAsk,
  { tables: all, feet: every }: LoadsSeen,
  members: readonly number[],
  words: DrawingWords,
): HouseCertified {
  const { document, steel } = ask;
  const tables = all.filter(({ roof }) => members.includes(roof));
  const feet = every.filter(({ roof }) => members.includes(roof));
  const carry = [...new Set(tables.map(({ roof }) => roof))].sort((a, b) => a - b);
  const roofs = carry.flatMap((roof) => roofSaid(ask, tables, roof, words));
  const heaviest = heaviestFoot(feet);
  const footKg = heaviest && heaviest.kg + heaviest.block;
  const { loads } = words.steel;
  const own: HouseFacts = {
    title: null,
    facts: [
      ...(footKg === null ? [] : [plain([loads.roofs.heaviest, loads.kg(footKg)])]),
      ...placeRows(ask, words).map(plain),
    ],
  };
  const walksKg = members.map((at) =>
    Math.round(steel.walksApartKg.get(document.roofs[at]?.id ?? '') ?? 0),
  );
  return {
    roofIds: members.flatMap((roof) => document.roofs[roof]?.id ?? []),
    groups: [...roofs.map(({ title, facts }) => ({ title, facts })), own],
    notes: [
      ...countedNotes(ask, { tables, feet }, members, words),
      loads.notes.perM2Roof,
      loads.only,
    ],
    mark: JSON.stringify([roofs.map(({ mark }) => mark), footKg, walksKg]),
  };
}

/** The buildings that carry tables, each with what its certificate says. */
export function housesSeen(ask: HousesAsk, words: DrawingWords): readonly HouseCertified[] {
  const seen = loadsSeen(ask, ask.steel);
  return buildingsWithTables(ask).map((members) => houseSeen(ask, seen, members, words));
}
