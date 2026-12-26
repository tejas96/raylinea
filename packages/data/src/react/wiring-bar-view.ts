import {
  type FaultTone,
  linesBeside,
  type RenewFor,
  type StringFault,
  type StringId,
  type StringRead,
  type StudioWiring,
  stringHolds,
  type WiringFault,
  type WiringRead,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { faultShown, faultsShown } from './wiring-fault-shown';
import { oneModelOf } from './wiring-inverter-name';
import type { FaultShown, StringChip, StringWhere } from './wiring-parts-shown';
import type { WiringBarView } from './wiring-screen-view';

/** The metres of all string cables, plus and minus; `null` until they are first worked out. */
const metresOf = ({ cables, older }: WiringWorks): number | null =>
  cables === null || older ? null : cables.strings.reduce((sum, { metres }) => sum + metres, 0);

/** The small inverters of a wiring with their lines; `null` with none. */
function smallIn({ read }: WiringWorks): WiringBarView['small'] {
  const lines = read.strings.filter(({ line }) => line !== null);
  if (lines.length === 0) return null;
  return {
    units: lines.reduce((sum, { line }) => sum + (line?.units ?? 0), 0),
    lines: lines.length,
    longest: Math.max(...lines.map(({ panels }) => panels.length)),
  };
}

export function wiringBarOf(works: WiringWorks): WiringBarView {
  const { wiring, read } = works;
  const faults = faultsShown(works);
  return {
    inverter: oneModelOf(wiring),
    count: wiring.boxes.length,
    acKw: read.boxes.reduce((sum, { spec }) => sum + (spec?.acKw ?? 0), 0),
    strings: read.strings.filter(({ line }) => line === null).length,
    small: smallIn(works),
    metres: metresOf(works),
    coming: works.coming,
    free: read.free.length,
    red: faults.find(({ tone }) => tone === 'red') ?? null,
    faults: faults.length,
    listed: faults.length > 1 || wiring.air.from === 'typed',
    failed: works.failed,
  };
}

export const toneOfString = (fault: StringFault): FaultTone =>
  stringHolds(fault) ? 'red' : 'amber';

export function chipOf({ string, nth, panels, faults }: StringRead): StringChip {
  const [fault = null] = faults;
  const tone = fault === null ? null : toneOfString(fault);
  return { id: string.id, nth, panels: panels.length, fault, tone };
}

/** Where a string ends; with one inverter nobody asks on which. `null` for a line of small ones. */
export const whereOf = (
  { boxes }: WiringRead,
  { box, input, line }: StringRead,
): StringWhere | null =>
  line === null ? { box: boxes.length > 1 ? box : null, input: input + 1 } : null;

/** The chips of some strings, by their numbers. */
export const chipsOf = ({ strings }: WiringRead, nths: readonly number[]): readonly StringChip[] =>
  nths.flatMap((nth) => {
    const string = strings[nth - 1];
    return string === undefined ? [] : [chipOf(string)];
  });

/**
 * The strings a person made or changed that an act would take: it asks first. Lines of small inverters beside
 * others stay through a share of the roof, so only what lays everything anew asks about those.
 */
export function handTaken(wiring: StudioWiring | null, then: RenewFor): readonly StringId[] {
  if (wiring === null) return [];
  const beside = new Set(ANEW.has(then.to) ? [] : linesBeside(wiring).map(({ id }) => id));
  return wiring.strings.flatMap(({ id, setBy }) =>
    setBy === 'person' && !beside.has(id) ? [id] : [],
  );
}
const ANEW: ReadonlySet<RenewFor['to']> = new Set(['offer', 'small']);

/** The worst fault that names an inverter, by its number. */
export function faultOfBox(faults: readonly WiringFault[], nth: number): FaultShown | null {
  const mine = faults.find((fault) => 'box' in fault && fault.box === nth);
  return mine === undefined ? null : faultShown(mine);
}
