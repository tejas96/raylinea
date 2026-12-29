import type { CombinerStand } from './cables';
import type { LinePart, MadePart } from './drawing-electric';
import { endsOnBox, type WiredBattery, type WiredString } from './wiring';
import { batteryAt, batteryHoldsKwh } from './wiring-battery';
import { breakerKindOf } from './wiring-cable-size';
import { polesOf } from './wiring-checks-feeds';
import { isSmall, linesOf, unitsOf } from './wiring-lines';
import type { BoardParts, BoxParts, Phased, WiredAsk, WiringParts } from './wiring-parts';
import { stringVoltsOf } from './wiring-string-reads';

/** The parts of an electrical drawing by the number each has in its list, with what is written on the part. */

export interface PartCounted {
  readonly number: number;
  readonly part: LinePart;
  readonly many: number;
}

/**
 * What is worked out once for all parts of the panels' side: the same part everywhere, for the worst string.
 * `null`: not known of every string, so the worst is not either.
 */
export interface DcDuty {
  /** At the coldest dawn. */
  readonly volts: number | null;
  readonly amps: number | null;
}

/** The most of some values that are all known. */
const most = (values: readonly (number | null)[]): number | null => {
  const known = values.flatMap((value) => value ?? []);
  return known.length === 0 || known.length < values.length ? null : Math.max(...known);
};

export function dcDutyOf({ read, worked }: WiredAsk): DcDuty {
  const works = new Map(worked.strings.map(({ nth, work }) => [nth, work]));
  const onBox = read.strings.filter(({ box }) => box !== null);
  return {
    volts: most(onBox.map((string) => stringVoltsOf(string)?.coldV ?? null)),
    amps: most(onBox.map(({ nth }) => works.get(nth)?.carryA ?? null)),
  };
}

export const nameOf = ({
  brand,
  model,
}: {
  readonly brand: string;
  readonly model: string;
}): string => `${brand} ${model}`;

/** How many strings of an inverter need a fuse. */
const fusedOn = (
  { strings }: BoxParts['load'],
  worked: Pick<WiredAsk['worked'], 'strings'>,
): number =>
  worked.strings.filter(({ nth, needsFuse }) => needsFuse && strings.includes(nth)).length;

/** What stands on the way of one inverter, each part `null` where there is none. */
export interface BoxLineParts {
  readonly fuse: LinePart | null;
  readonly isolator: LinePart | null;
  readonly surge: LinePart | null;
  readonly door: LinePart | null;
  readonly battery: MadePart | null;
  readonly batteryFuse: LinePart | null;
  readonly inverter: MadePart;
  readonly acIsolator: LinePart | null;
  readonly acSurge: LinePart | null;
}

export function boxLineParts(
  { load, dcdb, atDoor, acSwitch, acSurge }: BoxParts,
  { wiring, worked }: WiredAsk,
  { surge }: WiringParts,
  { volts, amps }: DcDuty,
): BoxLineParts {
  const { box, model, spec, inputs } = load;
  const battery = batteryAt(wiring, box.id);
  return {
    fuse: dcdb?.fuse == null ? null : { is: 'fuse', amps: dcdb.fuse.amps },
    isolator: dcdb === null ? null : { is: 'dc_isolator', volts, amps },
    surge: dcdb === null ? null : { is: 'dc_surge', surge, volts },
    door: atDoor === 0 ? null : { is: 'door_isolator', volts, amps },
    battery: battery && batteryPart(battery),
    batteryFuse: battery && batteryFuse(battery, worked.batteries),
    inverter: {
      ...{ is: 'inverter', name: nameOf(model), kw: spec?.acKw ?? null },
      ...{ amps: spec?.maxAcA ?? null, inputs: inputs.length },
    },
    acIsolator: acSwitch === null ? null : { is: 'ac_isolator', size: acSwitch.size },
    acSurge: acSurge ? { is: 'ac_surge', surge } : null,
  };
}

export const batteryPart = (battery: WiredBattery): MadePart => ({
  ...{ is: 'battery', name: nameOf(battery), kwh: batteryHoldsKwh(battery) },
  kw: battery.spec.powerKw == null ? null : battery.spec.powerKw * battery.count,
});

/** The fuse at a battery that has none inside, as far as its datasheet says it. */
function batteryFuse(
  { spec, joins }: WiredBattery,
  works: WiredAsk['worked']['batteries'],
): LinePart | null {
  if (spec.dcBreaker === 'yes') return null;
  const fuseA = works.find(({ box }) => joins !== 'ac' && box === joins.box)?.fuseA;
  return { is: 'battery_fuse', amps: typeof fuseA === 'number' ? fuseA : null };
}

/** The breaker of a cable where it enters a board. */
export function breakerPart(
  phased: Phased | undefined,
  { facts }: Pick<WiredAsk, 'facts'>,
): LinePart | null {
  if (phased === undefined) return null;
  const { breakerA: amps } = phased.part;
  const poles = polesOf(phased.phases);
  return {
    ...{ is: 'breaker', main: false },
    size: amps === null ? null : { kind: breakerKindOf(facts.breaker, amps), amps, poles },
  };
}

/** The breaker by which the power of a whole board leaves it. */
export function mainBreaker({ out }: BoardParts): LinePart | null {
  if (out === null) return null;
  const { size } = out;
  return {
    ...{ is: 'breaker', main: true },
    size: size && { kind: size.kind, amps: size.amps, poles: size.poles },
  };
}

export const leakPart = ({ leak }: BoardParts): LinePart | null =>
  leak === null ? null : { is: 'leak', guard: leak };

type Many = readonly [part: LinePart | null, many: number];

/** The small inverter under the panels of a line; `null` for a string that ends on an inverter. */
export function smallPartOf({ models }: WiredAsk['wiring'], { to }: WiredString): MadePart | null {
  const model = endsOnBox(to) ? undefined : models.find(({ id }) => id === to.line);
  if (model === undefined || !isSmall(model.spec)) return null;
  return { is: 'small', name: nameOf(model), watt: model.spec.ratedAcW ?? null };
}

/** The small inverters of all lines, and the optimisers. */
function underPanels({ wiring }: WiredAsk): readonly Many[] {
  const specs = new Map(wiring.models.map(({ id, spec }) => [id, spec]));
  const lines = linesOf(wiring).map(({ string, to }): Many => {
    const spec = specs.get(to.line);
    const units = spec === undefined || !isSmall(spec) ? 0 : unitsOf(spec, string.runs);
    return [smallPartOf(wiring, string), units];
  });
  const { optimisers } = wiring;
  if (optimisers === undefined) return lines;
  return [...lines, [optimiserPart(optimisers), unitsOf(optimisers.spec, optimisers.under)]];
}

export const optimiserPart = (
  optimisers: NonNullable<WiredAsk['wiring']['optimisers']>,
): LinePart => ({
  ...{ is: 'optimiser', name: nameOf(optimisers), watt: optimisers.spec.ratedInputW ?? null },
});

export function combinerPart(
  { box, nth, strings }: CombinerStand,
  { worked }: Pick<WiredAsk, 'worked'>,
  { surge }: Pick<WiringParts, 'surge'>,
): LinePart {
  const work = worked.combiners.find((one) => one.box === box && one.nth === nth);
  return { is: 'combiner', strings: strings.length, switchA: work?.switchA ?? null, surge };
}

const one = (part: LinePart | null): Many => [part, 1];

/** What stands on the panels' side, and with the inverters. */
function boxesMany(ask: WiredAsk, parts: WiringParts): readonly Many[] {
  const { read, worked, wiring, cables } = ask;
  const duty = dcDutyOf(ask);
  const { surge } = parts;
  const boxes = parts.boxes.map(({ load, atDoor, ...box }) => ({
    ...{ load, atDoor, made: boxLineParts({ load, atDoor, ...box }, ask, parts, duty) },
    // By its strings: a datasheet need not name the inputs.
    inputs: new Set(read.strings.flatMap((on) => (on.box === load.nth ? [on.input] : []))).size,
  }));
  const each = (many: (box: (typeof boxes)[number]) => Many): readonly Many[] => boxes.map(many);
  const onAc = batteryAt(wiring, 'ac');
  return [
    ...underPanels(ask),
    [{ is: 'dc_surge', surge, volts: duty.volts }, parts.atPanels.size],
    ...cables.combinerStands.map((stand) => one(combinerPart(stand, ask, parts))),
    ...each(({ made, load }) => [made.fuse, fusedOn(load, worked)]),
    ...each(({ made, inputs }) => [made.isolator, inputs]),
    ...each(({ made, inputs }) => [made.surge, inputs]),
    ...each(({ made, atDoor }) => [made.door, atDoor]),
    ...each(({ made }) => one(made.battery)),
    ...each(({ made }) => one(made.batteryFuse)),
    ...each(({ made }) => one(made.inverter)),
    one(onAc && batteryPart(onAc)),
    ...each(({ made }) => one(made.acIsolator)),
    ...each(({ made }) => one(made.acSurge)),
  ];
}

/** What stands in the ACDBs, and from there to the street. */
function gridMany(ask: WiredAsk, parts: WiringParts, phased: readonly Phased[]): readonly Many[] {
  const { surge } = parts;
  const spd: LinePart = { is: 'ac_surge', surge };
  const into = (goes: Phased['part']['goes']) =>
    phased.filter(({ part }) => part.goes === goes).map((each) => one(breakerPart(each, ask)));
  const inBoard = (board: BoardParts) => [mainBreaker(board), leakPart(board), spd].map(one);
  return [
    ...into('to_board'),
    ...parts.boards.flatMap(inBoard),
    ...into('to_main'),
    ...parts.mains.flatMap(inBoard),
    one(parts.atMeter ? spd : null),
    ...parts.cases.map(({ kind, size }) => one({ is: 'case', kind, size })),
    one(parts.netMeter ? { is: 'net_meter' } : null),
  ];
}

/** Parts that are alike have one key. */
export const partKey = (part: LinePart): string => JSON.stringify(part);

/** Every part of the drawing, down the way the power goes, those that are alike together under one number. */
export function partsCounted(
  ask: WiredAsk,
  parts: WiringParts,
  phased: readonly Phased[],
): readonly PartCounted[] {
  const counted = new Map<string, { readonly part: LinePart; many: number }>();
  for (const [part, many] of [...boxesMany(ask, parts), ...gridMany(ask, parts, phased)]) {
    if (part === null || many === 0) continue;
    const key = partKey(part);
    const had = counted.get(key);
    if (had === undefined) counted.set(key, { part, many });
    else had.many += many;
  }
  return [...counted.values()].map((each, i) => ({ number: i + 1, ...each }));
}
