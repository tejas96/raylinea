import type { CaseKey, CompanyCase } from './cables';
import type { CableMarked } from './drawing-electric';
import type { PlanAsk } from './drawing-plan';
import type { WiringPlaces } from './drawing-read';
import type { DrawingWords } from './drawing-words';
import { numbersSaid } from './numbers-said';
import type { WirePlace } from './wiring';
import { batterySizeOf } from './wiring-battery';
import { companyCasesOf } from './wiring-guards';
import type { WiredAsk } from './wiring-parts';
import { COMBINER_CASE, SMALL_CASE, type StandSize, sizeOfModel } from './wiring-stand-size';
import { STAND_M } from './wiring-things';

/** What the drawings for the crew read: the design from above, its wiring, and its cables by their marks. */
export interface BuildAsk {
  readonly plan: PlanAsk;
  /** The way that looks up the sheet. */
  readonly upDeg: number;
  readonly places: WiringPlaces;
  readonly wired: WiredAsk;
  readonly cables: readonly CableMarked[];
}

/** A box of the wiring that a crew puts up, with its size and its place. */
export interface BoxStands {
  readonly key: CaseKey | 'net_meter';
  /** One of its kind has its number: `Inverter 2`. */
  readonly says: string;
  /** Some of its kind by their numbers. */
  readonly say: (numbers: string | null) => string;
  /** From 1; `null` for the only one. */
  readonly nth: number | null;
  readonly is: 'inverter' | 'battery' | 'case';
  readonly size: StandSize;
  /** No datasheet says how large it is. */
  readonly ours: boolean;
  /** `null`: it has none yet. */
  readonly place: WirePlace | null;
}

interface Kind extends Pick<BoxStands, 'say' | 'is'> {
  readonly boxes: readonly Pick<BoxStands, 'key' | 'size' | 'ours' | 'place'>[];
  /** Where a box has the number of another one, and not its place in the list. */
  readonly nths?: readonly (number | null)[];
}

const casesOf = (
  say: BoxStands['say'],
  cases: readonly Pick<BoxStands, 'key' | 'place'>[],
  size: StandSize = SMALL_CASE,
): Kind => ({ say, is: 'case', boxes: cases.map((each) => ({ size, ours: true, ...each })) });

const known = (...sizes: readonly (number | null | undefined)[]): boolean =>
  sizes.every((size) => size != null);

/** The cases of the power company that the wiring asks for, and its meter: also while they have no place. */
function companyKinds(
  { places: { stands }, wired }: Pick<BuildAsk, 'places' | 'wired'>,
  { place, electric }: Pick<DrawingWords, 'place' | 'electric'>,
): readonly Kind[] {
  if (wired.wiring.grid === 'none') return [];
  const placeOf = (kind: CompanyCase) =>
    stands.company.find((each) => each.kind === kind)?.place ?? null;
  return [
    ...companyCasesOf(wired.facts, wired.wiring).map((kind) =>
      casesOf(() => place.company(kind), [{ key: `company:${kind}`, place: placeOf(kind) }]),
    ),
    casesOf(() => electric.line.netMeter, [{ key: 'net_meter', place: stands.meter }]),
  ];
}

/** Every box, in the order the power goes, each kind numbered as the other drawings number it. */
export function boxStandsOf(
  ask: Pick<BuildAsk, 'plan' | 'places' | 'wired'>,
  words: Pick<DrawingWords, 'place' | 'electric'>,
): readonly BoxStands[] {
  const { wiring } = ask.plan.document;
  const { stands, combiners, dcdbs } = ask.places;
  const { place, electric } = words;
  if (wiring === undefined || wiring.boxes.length + stands.boards.length === 0) return [];
  const kinds: readonly Kind[] = [
    casesOf(
      electric.line.combiners,
      combiners.map((each, i) => ({ key: `combiner:${i}`, place: each.place })),
      COMBINER_CASE,
    ),
    {
      ...casesOf(
        place.dcdb,
        dcdbs.map((each) => ({ key: `dcdb:${each.box}`, place: each.place })),
      ),
      // It has the number of its own inverter.
      nths: dcdbs.map(({ box }) =>
        wiring.boxes.length === 1 ? null : wiring.boxes.findIndex(({ id }) => id === box) + 1,
      ),
    },
    {
      ...{ say: place.inverters, is: 'inverter' },
      boxes: wiring.boxes.map((box) => {
        const spec = wiring.models.find(({ id }) => id === box.model)?.spec;
        const ours = spec?.kind !== 'inverter' || !known(spec.widthMm, spec.heightMm);
        const size = sizeOfModel(wiring.models, box.model);
        return { key: `box:${box.id}`, size, ours, place: box.place };
      }),
    },
    {
      ...{ say: electric.build.equipment.battery, is: 'battery' },
      boxes: (wiring.batteries ?? []).map((battery) => ({
        key: `battery:${battery.joins === 'ac' ? battery.joins : battery.joins.box}`,
        size: batterySizeOf(battery),
        ours: !known(battery.spec.widthMm, battery.spec.heightMm),
        place: battery.place,
      })),
    },
    casesOf(
      place.acdb,
      stands.boards.map((board, i) => ({ key: `board:${i}`, place: board.place })),
    ),
    casesOf(
      place.main,
      stands.mains.map((board, i) => ({ key: `main:${i}`, place: board.place })),
    ),
    ...companyKinds(ask, words),
  ];
  return kinds.flatMap(({ boxes, say, is, nths }) =>
    boxes.map((box, i): BoxStands => {
      const nth = nths === undefined ? (boxes.length === 1 ? null : i + 1) : (nths[i] ?? null);
      return { ...box, say, is, nth, says: say(nth === null ? null : `${nth}`) };
    }),
  );
}

/** Some boxes by their names, those of one kind as one: `Inverter 1–3`. */
export function boxesSaid(boxes: readonly BoxStands[]): readonly string[] {
  const kinds = new Map<string, BoxStands[]>();
  for (const box of boxes) {
    const kind = box.say(null);
    kinds.set(kind, [...(kinds.get(kind) ?? []), box]);
  }
  return [...kinds].map(([kind, [first, ...others]]) => {
    const nths = [first, ...others].flatMap((box) => box?.nth ?? []);
    return nths.length === 0 ? kind : (first?.say(numbersSaid(nths)) ?? kind);
  });
}

/** How high over its floor a box begins: a wall keeps its middle to the centimetre, so one on the floor may lie a hair under it. */
export const lowOf = (place: WirePlace, { highM }: Pick<StandSize, 'highM'>): number =>
  place.on === 'wall' || place.on === 'inside' ? Math.max(0, place.upM - highM / 2) : STAND_M;
