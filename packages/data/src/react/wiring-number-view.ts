import {
  type BoxId,
  dawnMostC,
  dawnPassed,
  type FactPath,
  lengthTyped,
  type MeasurementSystem,
  type ModelId,
  type NumberTyped,
  type StringSpan,
  shortCircuitFar,
  WIRING_AIR_LEAST_C,
  WIRING_EXPORT_MAX_KW,
  WIRING_FACT_MAX,
  WIRING_INSIDE_MAX_M,
  type WiringAir,
  type WiringNumber,
  type WiringRules,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { inverterNamed } from './wiring-inverter-name';
import type { NumberView } from './wiring-parts-shown';

/** The ends of each slider; what is typed may go past them, up to what a design holds. */
const COLD = { from: -40, to: 20 };
const INSIDE = { from: 0, to: 40 };
const AMPS = { from: 5, to: 100 };

/** The shortest and the longest string that fit, over every string of the design. */
function spanOf(spans: readonly (StringSpan | null)[]): readonly [number, number] | null {
  const known = spans.filter((span) => span !== null);
  if (known.length === 0) return null;
  return [Math.max(...known.map(({ least }) => least)), Math.min(...known.map(({ most }) => most))];
}

/** A number typed in the unit it is kept in. */
export const typedIn = (
  value: number,
  [min, max]: readonly [number, number],
  unit: string,
): NumberTyped => ({
  of: 'figure',
  ...{ value, min, max, unit },
  step: 1,
  back: (typed) => typed,
});

type Base = Pick<NumberView, 'step' | 'path' | 'name' | 'span' | 'air' | 'open' | 'far' | 'under'>;
type Slid = Omit<NumberView, 'number' | keyof Base> & Partial<Base>;

/** The air the strings are cut for, and the station's own. */
interface AirKnown {
  readonly now: WiringAir | null;
  readonly ours: WiringAir | null;
}

function coldSlid({ now, ours }: AirKnown, start: NumberFrom['start']): Slid {
  const value = now?.coldC ?? start.coldC;
  const { hotC } = ours ?? now ?? start;
  const most = dawnMostC({ hotC });
  return {
    ...{ from: COLD.from, to: Math.min(COLD.to, most), value, open: now === null },
    ...{ ours: ours?.coldC ?? null, far: dawnPassed(value, ours), under: hotC },
    typed: typedIn(value, [WIRING_AIR_LEAST_C, most], '°C'),
  };
}

/** The kW that go to the grid: all of them, until a person sets less. */
function exportSlid({ wiring, read }: WiringWorks): Slid {
  const to = Math.max(1, Math.ceil(read.acKw));
  const value = wiring.exportKw ?? to;
  return { from: 0, to, value, ours: to, typed: typedIn(value, [0, WIRING_EXPORT_MAX_KW], 'kW') };
}

function insideSlid({ wiring }: WiringWorks, box: BoxId, units: MeasurementSystem): Slid | null {
  const place = wiring.boxes.find(({ id }) => id === box)?.place;
  if (place === undefined) return null;
  const value = place.on === 'inside' ? (place.insideM ?? 0) : 0;
  const typed = lengthTyped(value, { min: 0, max: WIRING_INSIDE_MAX_M }, units);
  return { ...INSIDE, value, ours: null, typed };
}

/** The short-circuit amps a datasheet leaves out: the studio's guess, until a person types them. */
function factSlid(
  { wiring, read }: WiringWorks,
  { model: id, path }: { readonly model: ModelId; readonly path: FactPath },
  rules: WiringRules,
): Slid | null {
  const model = wiring.models.find((each) => each.id === id);
  const inputs = read.boxes.find(({ box }) => box.model === id)?.inputs ?? [];
  const input = inputs.find((each) => each.input.limit === path)?.input;
  if (model === undefined || input === undefined) return null;
  const { shortCircuitA: value, maxA } = input;
  const ours = maxA * rules.facts.strings.shortCircuitTimes;
  const to = Math.min(WIRING_FACT_MAX, Math.max(AMPS.to, Math.ceil(Math.max(value, ours) * 2)));
  const typed = typedIn(value, [1, WIRING_FACT_MAX], 'A');
  return {
    ...{ from: AMPS.from, to, typed, value, ours, path, name: inverterNamed(model) },
    far: shortCircuitFar(value, ours) ? ours : null,
    open: !model.filledIn.includes(path),
  };
}

interface NumberFrom {
  readonly works: WiringWorks | null;
  readonly air: AirKnown;
  /** Where the slider of the air stands while no station says it. */
  readonly start: Pick<WiringAir, 'coldC' | 'hotC'>;
  readonly units: MeasurementSystem;
  readonly rules: WiringRules;
}

function slidOf(
  number: WiringNumber,
  { works, air, start, units, rules }: NumberFrom,
): Slid | null {
  if (number.of === 'cold') return coldSlid(air, start);
  if (works === null) return null;
  if (number.of === 'export') return exportSlid(works);
  return number.of === 'inside'
    ? insideSlid(works, number.box, units)
    : factSlid(works, number, rules);
}

/** A number of the wiring on its slider: what it is now, what the studio says, and what it does. */
export function numberViewOf(number: WiringNumber, from: NumberFrom): NumberView | null {
  const slid = slidOf(number, from);
  if (slid === null) return null;
  const { works, air } = from;
  const span = works === null ? null : spanOf(works.read.strings.map((each) => each.span));
  const base: Base = {
    ...{ step: 1, path: null, name: null, span, air: air.now, open: false },
    ...{ far: null, under: null },
  };
  return { number, ...base, ...slid };
}
