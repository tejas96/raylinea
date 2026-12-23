import {
  type StringId,
  type StringRead,
  type StudioWiring,
  stringHolds,
  type WiringFault,
  type WiringRead,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { faultShown, faultsShown } from './wiring-fault-shown';
import { inverterNamed } from './wiring-offer-view';
import type { FaultShown, StringChip, StringWhere } from './wiring-parts-shown';
import type { WiringBarView } from './wiring-screen-view';

/** The metres of all string cables, plus and minus; `null` until they are first worked out. */
const metresOf = ({ cables }: WiringWorks): number | null =>
  cables === null ? null : cables.strings.reduce((sum, { metres }) => sum + metres, 0);

export function wiringBarOf(works: WiringWorks): WiringBarView {
  const { wiring, read } = works;
  const faults = faultsShown(works);
  const [first] = wiring.models;
  const one = wiring.models.length === 1 && first !== undefined ? inverterNamed(first) : null;
  return {
    inverter: one,
    count: wiring.boxes.length,
    acKw: read.acKw,
    strings: read.strings.length,
    metres: metresOf(works),
    coming: works.coming,
    free: read.free.length,
    red: faults.find(({ tone }) => tone === 'red') ?? null,
    faults: faults.length,
    failed: works.failed,
  };
}

export function chipOf({ string, nth, panels, faults }: StringRead): StringChip {
  const [fault = null] = faults;
  const tone = fault === null ? null : stringHolds(fault) ? 'red' : 'amber';
  return { id: string.id, nth, panels: panels.length, fault, tone };
}

/** Where a string ends; with one inverter nobody asks on which. */
export const whereOf = ({ boxes }: WiringRead, { box, input }: StringRead): StringWhere => ({
  box: boxes.length > 1 ? box : null,
  input: input + 1,
});

/** The chips of some strings, by their numbers. */
export const chipsOf = ({ strings }: WiringRead, nths: readonly number[]): readonly StringChip[] =>
  nths.flatMap((nth) => {
    const string = strings[nth - 1];
    return string === undefined ? [] : [chipOf(string)];
  });

/** The strings a person made or changed: a new share of the roof asks before it takes them. */
export const handStrings = (wiring: StudioWiring | null): readonly StringId[] =>
  wiring?.strings.flatMap(({ id, setBy }) => (setBy === 'person' ? [id] : [])) ?? [];

/** The worst fault that names an inverter, by its number. */
export function faultOfBox(faults: readonly WiringFault[], nth: number): FaultShown | null {
  const mine = faults.find((fault) => 'box' in fault && fault.box === nth);
  return mine === undefined ? null : faultShown(mine);
}
