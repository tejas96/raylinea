import type { Bom, BomLeft, BomSpec } from './bom';
import { acBought } from './bom-ac';
import { dcBought } from './bom-dc';
import {
  bomGroupsOf,
  type Counted,
  CUT_SPARE,
  mm2Named,
  partNamed,
  pipeOf,
  sizedPart,
  smallPart,
  smallSized,
} from './bom-lines';
import { linesBought, type SteelAsk, steelBought, walksBought } from './bom-steel';
import type { StudioDocument } from './document';
import { panelsIn } from './panel-rows';
import type { WalkCount } from './steel-walks-count';
import { isSmall, linesOf, unitsOf, unitsUnder } from './wiring-lines';
import { phasedParts, type WiredAsk, type WiringParts, wiringPartsOf } from './wiring-parts';
import { SPARE_TIMES } from './wiring-protect-grid';
import { panelsOfRuns } from './wiring-runs';

/**
 * The BOM of a design, counted from what its steps worked out: nothing is worked out a second time here. A
 * step that is not done adds no line, and what a step left open is named (`left`), never counted as none.
 */

export interface BomAsk {
  readonly document: StudioDocument;
  /** The steel of every row; `null`: the design has none, or it is not worked out yet. */
  readonly steel: SteelAsk | null;
  /** The walkways, counted; and the screw that holds their short rails, as the trade writes it. */
  readonly walks: readonly WalkCount[];
  readonly screw: string | null;
  /** The wiring as the Wiring step worked it out; `null`: none, or not yet. */
  readonly wired: WiredAsk | null;
}

const nameOf = (brand: string, model: string) =>
  ({ of: 'model', name: `${brand} ${model}` }) as const;

function panelsBought({ panels }: StudioDocument): readonly Counted[] {
  const kinds = new Map((panels?.kinds ?? []).map((kind) => [kind.id, kind]));
  return (panels?.rows ?? []).flatMap((row): Counted[] => {
    const kind = kinds.get(row.kind);
    if (kind === undefined) return [];
    const { watt, lengthMm, widthMm, vocV, iscA, bifacialityPct } = kind.spec;
    const spec: BomSpec = {
      ...{ kind: 'panel', watt, lengthMm, widthMm, vocV, iscA },
      bifacial: (bifacialityPct ?? 0) > 0,
    };
    const name = nameOf(kind.brand, kind.model);
    const { brand: make, item } = kind;
    return [{ group: 'panels', part: 'panel', name, make, item, spec, amount: panelsIn(row) }];
  });
}

/** The inverters, the small ones, the optimisers and the batteries: a line for each model. */
function devicesBought({ wiring }: WiredAsk): readonly Counted[] {
  const boxes = wiring.boxes.map(({ model }) => ({ model, amount: 1 }));
  const small = linesOf(wiring).map(({ string, to }) => {
    const spec = wiring.models.find(({ id }) => id === to.line)?.spec;
    const amount = spec !== undefined && isSmall(spec) ? unitsOf(spec, string.runs) : 0;
    return { model: to.line, amount };
  });
  const inverters = [...boxes, ...small].flatMap(({ model, amount }): Counted[] => {
    const own = wiring.models.find(({ id }) => id === model);
    if (own === undefined) return [];
    const { brand, item, spec } = own;
    const name = nameOf(brand, own.model);
    const said: BomSpec = isSmall(spec)
      ? { kind: 'small', acW: spec.ratedAcW ?? null, panels: Math.max(1, spec.panels ?? 1) }
      : {
          ...{ kind: 'inverter', acKw: spec.acKw ?? null, phases: spec.phases ?? null },
          ...{ mppts: spec.mppt?.count ?? null, ip: spec.ip ?? null, maxAcA: spec.maxAcA ?? null },
        };
    const part = isSmall(spec) ? 'small_inverter' : 'inverter';
    return [{ group: 'inverters', part, name, make: brand, item, spec: said, amount }];
  });
  const { optimisers, batteries = [] } = wiring;
  const under = optimisers === undefined ? [] : panelsOfRuns(optimisers.under);
  const parts: readonly Counted[] =
    optimisers === undefined
      ? []
      : [
          {
            group: 'inverters',
            part: 'optimiser',
            name: nameOf(optimisers.brand, optimisers.model),
            make: optimisers.brand,
            item: optimisers.item,
            spec: {
              ...{ kind: 'optimiser', inputW: optimisers.spec.ratedInputW ?? null },
              panels: Math.max(1, optimisers.spec.panels ?? 1),
            },
            amount: unitsUnder(optimisers.spec, under),
          },
        ];
  const stored = batteries.map(({ brand, model, item, spec, count }): Counted => {
    const name = nameOf(brand, model);
    const said: BomSpec = {
      kind: 'battery',
      kwh: spec.usableKwh ?? null,
      kw: spec.powerKw ?? null,
    };
    const what = { group: 'inverters', part: 'battery', name, make: brand, item } as const;
    return { ...what, spec: said, amount: count };
  });
  return [...inverters, ...parts, ...stored];
}

/** A lug at each end of a green wire: ours, confirm. */
const LUGS_A_WIRE = 2;
/** The way down of an LA, as the trade writes it. */
export const GI_STRIP = '25 × 3 mm';

/** The earthing, the strip of the lightning arrestors, and the plates that warn. */
function guardsBought(
  { cables, worked, facts, wiring }: WiredAsk,
  { boxes }: WiringParts,
): readonly Counted[] {
  const { earth, combiners } = worked;
  const { conduit } = facts;
  const stripM = earth.metres.lightning / SPARE_TIMES;
  const { boards, mains } = cables.stands;
  // One more stands where a person goes up.
  const plates =
    boxes.filter(({ dcdb }) => dcdb !== null).length +
    combiners.length +
    wiring.boxes.length +
    boards.length +
    mains.length +
    1;
  const protection = 'protection' as const;
  return [
    {
      ...{ group: protection, part: 'earthing_kit', name: partNamed('earthing_kit') },
      ...{ amount: earth.pits, unit: 'sets' },
    },
    ...earth.cables.flatMap(({ mm2, metres, count }): readonly Counted[] => [
      {
        ...{ group: protection, part: 'earthing_cable', rank: mm2, unit: 'm', spare: CUT_SPARE },
        ...{ name: sizedPart('earthing_cable', mm2Named(mm2)), amount: metres / SPARE_TIMES },
      },
      smallSized(protection, 'earthing_lug', mm2, count * LUGS_A_WIRE),
    ]),
    {
      ...{ group: protection, part: 'gi_strip', name: sizedPart('gi_strip', GI_STRIP) },
      ...{ amount: stripM, spare: CUT_SPARE, unit: 'm' },
    },
    ...pipeOf(protection, 'strip_conduit', conduit.strapMm, stripM, conduit.heldEveryM),
    { group: protection, part: 'test_link', name: partNamed('test_link'), amount: earth.down },
    { group: protection, part: 'labels', name: partNamed('labels'), amount: 1, unit: 'sets' },
    { group: protection, part: 'danger_plate', name: partNamed('danger_plate'), amount: plates },
  ];
}

/** What a design needs with panels alone: a jumper for each, the arrestors put up with them, and the work. */
function withPanels({ panels }: StudioDocument): readonly Counted[] {
  const count = (panels?.rows ?? []).reduce((sum, row) => sum + panelsIn(row), 0);
  if (count === 0) return [];
  const one = (
    group: Counted['group'],
    part: 'small_things' | 'installation',
    unit: Counted['unit'],
  ) => ({ group, part, name: partNamed(part), amount: 1, unit }) as const;
  return [
    smallPart('protection', 'jumper', count),
    {
      ...{ group: 'protection', part: 'arrestor', name: partNamed('arrestor') },
      amount: panels?.safety?.rods.length ?? 0,
    },
    one('consumables', 'small_things', 'lot'),
    one('services', 'installation', 'job'),
  ];
}

/** One logger for each make of inverter: a maker's logger reads no other's. */
const loggersBought = ({ wiring }: WiredAsk): readonly Counted[] => {
  const used = new Set([
    ...wiring.boxes.map(({ model }) => model),
    ...linesOf(wiring).map(({ to }) => to.line),
  ]);
  const brands = new Set(wiring.models.flatMap(({ id, brand }) => (used.has(id) ? [brand] : [])));
  return [...brands].map((brand) => ({
    ...{ group: 'monitoring', part: 'data_logger', name: partNamed('data_logger') },
    ...{ spec: { kind: 'maker', brand }, amount: 1 },
  }));
};

/** The inverters and batteries in a room whose cable there nobody told; a battery beside its inverter has none. */
function untoldInside({ boxes, batteries = [] }: WiredAsk['wiring']): number {
  const untold = ({ place }: Pick<(typeof boxes)[number], 'place'>) =>
    place.on === 'inside' && place.insideM === undefined;
  const alone = batteries.filter(({ joins }) => {
    const own = joins === 'ac' ? undefined : boxes.find(({ id }) => id === joins.box);
    return own?.place.on !== 'inside';
  });
  return [...boxes, ...alone].filter(untold).length;
}

/** What the wiring holds and no line counts. */
function wiringLeft(ask: WiredAsk): readonly BomLeft[] {
  const { wiring, cables, worked } = ask;
  const { stands, combinerStands, combiners, batteries } = cables;
  const onBox = cables.strings.filter(({ box }) => box !== null).length;
  const onPort = (wiring.batteries ?? []).filter(({ joins }) => joins !== 'ac').length;
  const jumpsLost = cables.strings.reduce((sum, each) => sum + each.jumpsLost, 0);
  return [
    {
      kind: 'no_size',
      count:
        onBox -
        worked.strings.length +
        (combiners.length - worked.combiners.length) +
        (batteries.length - worked.batteries.length),
    },
    {
      kind: 'no_way',
      count:
        cables.lost.length +
        (combinerStands.length - combiners.length) +
        (onPort - batteries.length) +
        cables.gridLost.length +
        jumpsLost,
    },
    { kind: 'no_earth', count: worked.earth.lost },
    {
      kind: 'no_breaker',
      count:
        worked.strings.filter(({ needsFuse, fuseA }) => needsFuse && fuseA === null).length +
        phasedParts(ask).filter(({ part }) => part.breakerA === null).length +
        worked.combiners.filter(({ switchA }) => switchA === null).length +
        worked.batteries.filter(({ fuseA }) => fuseA === null).length +
        // Past one transformer an engineer places each main board's own.
        (stands.mains.length > 1 ? stands.mains.length : 0),
    },
    { kind: 'in_room', count: untoldInside(wiring) },
  ];
}

/** The BOM of a design as far as its steps are done. */
export function bomOf({ document, steel, walks, screw, wired }: BomAsk): Bom {
  const made = steel === null ? null : steelBought(steel, document.steel?.frames ?? []);
  const parts = wired && wiringPartsOf(wired);
  const groups = bomGroupsOf([
    ...panelsBought(document),
    ...(made?.lines ?? []),
    ...walksBought(walks, screw),
    ...linesBought(document),
    ...(wired === null || parts === null
      ? []
      : [
          ...devicesBought(wired),
          ...dcBought(wired, parts),
          ...acBought(wired, parts),
          ...guardsBought(wired, parts),
          ...loggersBought(wired),
        ]),
    ...withPanels(document),
  ]);
  const left = [...(made?.left ?? []), ...(wired === null ? [] : wiringLeft(wired))];
  return {
    groups,
    items: groups.reduce((sum, { lines }) => sum + lines.length, 0),
    left: left.filter(({ count }) => count > 0),
  };
}
