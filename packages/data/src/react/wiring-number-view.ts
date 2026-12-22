import {
  type BoxId,
  type FactPath,
  lengthTyped,
  type MeasurementSystem,
  type ModelId,
  type RoofNumberTyped,
  type StringSpan,
  WIRING_AIR_LEAST_C,
  WIRING_AIR_MOST_C,
  WIRING_EXPORT_MAX_KW,
  WIRING_FACT_MAX,
  WIRING_INSIDE_MAX_M,
  type WiringAir,
  type WiringNumber,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { inverterNamed } from './wiring-offer-view';
import type { NumberView } from './wiring-parts-shown';

/** The ends of each slider; what is typed may go past them, up to what a design holds. */
const COLD = { from: -40, to: 20 };
const HOT = { from: 20, to: 55 };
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
): RoofNumberTyped => ({ ...{ value, min, max, unit }, step: 1, back: (typed) => typed });

type Base = Pick<NumberView, 'step' | 'path' | 'name' | 'span' | 'air'>;
type Slid = Omit<NumberView, 'number' | keyof Base> & Partial<Base>;

/** The air the strings are cut for, and the station's own. */
interface AirKnown {
  readonly now: WiringAir | null;
  readonly ours: WiringAir | null;
}

function airSlid(key: 'coldC' | 'hotC', { now, ours }: AirKnown, start: number): Slid {
  const value = now?.[key] ?? start;
  return {
    ...(key === 'coldC' ? COLD : HOT),
    ...{ value, ours: ours?.[key] ?? null },
    typed: typedIn(value, [WIRING_AIR_LEAST_C, WIRING_AIR_MOST_C], '°C'),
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

/** A number the datasheet of a model does not give: the studio's guess, until a person types it. */
function factSlid({ wiring, read }: WiringWorks, id: ModelId, path: FactPath): Slid | null {
  const model = wiring.models.find((each) => each.id === id);
  const load = read.boxes.find(({ box }) => box.model === id);
  if (model === undefined) return null;
  const guess = load?.inputs[0]?.input.shortCircuitA ?? AMPS.from;
  const to = Math.min(WIRING_FACT_MAX, Math.max(AMPS.to, Math.ceil(guess * 2)));
  const typed = typedIn(guess, [1, WIRING_FACT_MAX], 'A');
  return {
    ...{ from: AMPS.from, to, typed, value: guess, ours: guess, path },
    name: inverterNamed(model),
  };
}

function slidOf(
  number: WiringNumber,
  works: WiringWorks | null,
  air: AirKnown,
  start: { readonly coldC: number; readonly hotC: number },
  units: MeasurementSystem,
): Slid | null {
  if (number.of === 'cold') return airSlid('coldC', air, start.coldC);
  if (number.of === 'hot') return airSlid('hotC', air, start.hotC);
  if (works === null) return null;
  if (number.of === 'export') return exportSlid(works);
  return number.of === 'inside'
    ? insideSlid(works, number.box, units)
    : factSlid(works, number.model, number.path);
}

/** A number of the wiring on its slider: what it is now, what the studio says, and what it does. */
export function numberViewOf(
  number: WiringNumber,
  works: WiringWorks | null,
  air: AirKnown,
  start: { readonly coldC: number; readonly hotC: number },
  units: MeasurementSystem,
): NumberView | null {
  const slid = slidOf(number, works, air, start, units);
  if (slid === null) return null;
  const span = works === null ? null : spanOf(works.read.strings.map((each) => each.span));
  return { number, step: 1, path: null, name: null, span, air: air.now, ...slid };
}
