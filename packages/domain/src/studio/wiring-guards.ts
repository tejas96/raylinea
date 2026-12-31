import type { WiringMarketFacts } from '../format/wiring-facts';
import { COMPANY_CASES, type CompanyCase, type WiringCables } from './cables';
import type { LeakGuard, SurgeAsked, SurgeType } from './device-sheets';
import type { Stored } from './roof-parts';
import type { StudioWiring } from './wiring';
import { batteryAt } from './wiring-battery';
import { breakerOf } from './wiring-cable-size';
import type { SourceId } from './wiring-ids';
import { sunFeedsOf } from './wiring-phases';
import { type StringWork, surgeAskedOf, type WiringWorked } from './wiring-protect';
import { SPARE_TIMES } from './wiring-protect-grid';
import type { BoxLoad, WiringRead } from './wiring-reads';
import { acBoardsOf, acSourcesOf, ampsTogether, boardsByMain } from './wiring-sources';

/**
 * What must stand beside the inverters and at the meter. *Checks* reads it here; the BOM and the electrical drawings
 * read it through `wiring-parts.ts`, so all ask for the same things.
 */

/** A switch on an AC cable: as large as that cable's breaker. */
export interface SwitchPart {
  readonly amps: number | null;
  readonly poles: 2 | 4;
}

/**
 * Whether the SPD inside an inverter is enough. A type 2 is not, where a lightning arrestor asks for a
 * type 1 and 2; a type 3 never is, nor a datasheet that is silent.
 */
export const surgeInside = (
  type: Stored<SurgeType> | null | undefined,
  asked: SurgeAsked,
): boolean => type === 'type_1_2' || (type === 'type_2' && asked === 'type_2');

/**
 * Whether a DC box stands before an inverter: not where its datasheet has the isolator and the SPD
 * inside and no string needs a fuse (MNRE 6.1). A datasheet that says nothing keeps the box.
 */
function boxStands({ spec }: BoxLoad, strings: readonly StringWork[], asked: SurgeAsked): boolean {
  if (strings.some(({ needsFuse }) => needsFuse)) return true;
  return spec?.dcSwitch !== 'yes' || !surgeInside(spec.surgeDc, asked);
}

/** The DC box of each inverter that has one, and the strings that go through it. */
export function dcBoxesOf({
  read,
  cables,
  worked,
}: {
  readonly read: WiringRead;
  readonly cables: WiringCables;
  readonly worked: WiringWorked;
}) {
  const combined = new Set(cables.combinerStands.map(({ box }) => box));
  const asked = surgeAskedOf(worked);
  return read.boxes.flatMap((load) => {
    if (combined.has(load.box.id) || load.strings.length === 0) return [];
    const strings = worked.strings.filter(({ nth }) => load.strings.includes(nth));
    return boxStands(load, strings, asked) ? [{ load, strings }] : [];
  });
}

/**
 * The cases the power company of a market asks for; the switch that cuts the house off the street in a
 * power cut, where a battery on the AC side has none inside; and a controller where solar power may not go
 * out freely: the company lets only some of it out, or a generator stands on the site. A site with no line
 * to the street has none of them. Whether each has a place on a wall is the drawing's own matter.
 */
export function companyCasesOf(
  { powerCompany }: WiringMarketFacts,
  wiring: Pick<StudioWiring, 'grid' | 'exportKw' | 'diesel' | 'batteries'>,
): readonly CompanyCase[] {
  if (wiring.grid === 'none') return [];
  const asked: Readonly<Record<CompanyCase, boolean>> = {
    solar_meter: powerCompany.solarMeter,
    lock_switch: powerCompany.lockSwitch,
    backup: batteryAt(wiring, 'ac')?.spec.backupSwitch === 'separate',
    controller: wiring.exportKw !== undefined || wiring.diesel === true,
  };
  return COMPANY_CASES.filter((kind) => asked[kind]);
}

/** The inverters and lines with a long way to where solar joins: an SPD stands at both ends of such a way. */
export interface AcSurgeWays {
  readonly far: ReadonlySet<SourceId>;
  /** Of one of the others the way is not drawn to its end: a transformer stands there, or it finds no way. */
  readonly unknown: boolean;
}

export function acSurgeWaysOf(
  wiring: StudioWiring,
  { grid }: Pick<WiringWorked, 'grid'>,
  { surge }: WiringMarketFacts,
): AcSurgeWays {
  const far = new Set<SourceId>();
  let unknown = false;
  // With no meter the way ends at the ACDB.
  const last = wiring.grid === 'none' ? 'to_board' : 'to_meter';
  for (const { id } of sunFeedsOf(wiring)) {
    const way = grid.filter(({ from }) => from.includes(id));
    const metres = way.reduce((sum, part) => sum + part.metres / SPARE_TIMES, 0);
    if (metres > surge.bothEndsPastM) far.add(id);
    else if (!way.some(({ goes }) => goes === last)) unknown = true;
  }
  return { far, unknown };
}

/** The largest RCCB there is (IEC 61008-1). */
const RCCB_MOST_A = 125;

/**
 * What an ACDB that carries the power of `from` needs where the inverters have no such protection inside,
 * which no datasheet of ours says; `null` where the market asks for none.
 */
export function leakGuardOf(
  wiring: StudioWiring,
  { leakSwitch, breaker, supply }: WiringMarketFacts,
  from: readonly SourceId[],
): LeakGuard | null {
  if (leakSwitch === null) return null;
  const mine = acSourcesOf(wiring, supply).filter(({ id }) => from.includes(id));
  const amps = breakerOf(breaker, ampsTogether(mine));
  return amps !== null && amps <= RCCB_MOST_A ? 'rccb' : 'relay';
}

/** What each ACDB carries, and each main one. */
export function leakBoardsOf(
  wiring: StudioWiring,
  { supply }: WiringMarketFacts,
): readonly (readonly SourceId[])[] {
  const boards = acBoardsOf(wiring, supply);
  return [
    ...boards.map(({ from }) => from),
    ...boardsByMain(boards).map((group) => group.flatMap(({ from }) => from)),
  ];
}
