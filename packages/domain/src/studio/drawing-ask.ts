import type { FormatPack } from '../format/pack';
import type { StudioDocument } from './document';
import type { SteelAsked } from './drawing-loads-seen';
import { coverPlaceOf, type PlaceTold } from './drawing-place';
import type { DrawingAsk } from './drawing-set';
import type { SteelWalk } from './steel';
import { byEngineerStanding } from './steel-by-engineer';
import { legsMadeOf, tablesByEngineer } from './steel-counted';
import type { SteelAnswered } from './steel-list-lines';
import { steelLegsOn, walkCountsOf, walkGuardsOf, walkLoadsOf } from './steel-walks-loads';

/** A design with its site and its market, as a screen and a server have them. */
export interface DrawnFor
  extends Pick<DrawingAsk, 'document' | 'facts' | 'mount' | 'site' | 'wired' | 'yearKwh'> {
  readonly formats: Pick<FormatPack, 'drawings' | 'panels' | 'steel'>;
  /** What its Structure step made of the steel; `null`: it has none. */
  readonly steel: SteelAnswered | null;
  readonly weather: PlaceTold;
  /** `null`: nobody is named; for the installer, its company is not read. */
  readonly customer: string | null;
  readonly designer: string | null;
  readonly installer: string | null;
}

/** The kilos of the walkways that no leg carries, by the roof they are on. */
function apartOf(
  walks: readonly SteelWalk[],
  counts: ReturnType<typeof walkCountsOf>,
): ReadonlyMap<string, number> {
  const apart = new Map<string, number>();
  for (const { id, on } of walks) {
    const count = counts.get(id);
    if (count?.legKg === null) apart.set(on, (apart.get(on) ?? 0) + count.kg);
  }
  return apart;
}

/** Where each table stood when its steel was made. */
export const madeAtOf = ({ panels }: StudioDocument): SteelAsked['madeAt'] =>
  new Map(panels?.rows.map(({ id, at }) => [id, at]));

/** The steel as the drawings read it: with the walkways that its legs carry, and what an engineer draws. */
function steelAskedOf(
  document: StudioDocument,
  answer: DrawnFor['steel'],
  facts: FormatPack['steel'],
): Pick<DrawingAsk, 'legs' | 'steel'> {
  const { steel } = document;
  if (answer === null || steel === undefined) return { legs: null, steel: null };
  const { made, feet, tables, cuts, list } = answer;
  const walks = steel.walks ?? [];
  const site = {
    legs: steelLegsOn(document, made).map(({ leg }) => leg),
    guards: walkGuardsOf(document),
  };
  const counts = walkCountsOf(walks, site, facts);
  const asked: SteelAsked = {
    ...{ made, feet, tables, cuts, joints: facts.joints, fixings: list.fixings },
    madeAt: madeAtOf(document),
    walkKg: walkLoadsOf(walks, counts, document, made),
    walksApartKg: apartOf(walks, counts),
    byEngineer: tablesByEngineer(made, byEngineerStanding(steel.byEngineer, document.panels)),
  };
  return { legs: legsMadeOf(made, document, steel), steel: asked };
}

/** What the drawings of a design are asked with: a screen and a server that know the same ask the same. */
export function drawingAskOf(of: DrawnFor): DrawingAsk {
  const { formats, weather, customer, designer, installer, steel: answer, ...design } = of;
  const { drawings, panels, steel } = formats;
  return {
    ...{ ...design, ...steelAskedOf(design.document, answer, steel) },
    ...{ panels, standards: drawings.standards, signs: drawings.signs },
    latitude: design.site.pin?.latitude ?? 0,
    wayInM: steel.walkway.rule?.wayIn?.widthM ?? null,
    ...{ concrete: steel.foot.block.concrete, cureDays: steel.foot.cureDays },
    place: coverPlaceOf(weather, design.document.steel?.land, steel.fixingSizes.seaWasherKm),
    project: customer,
    people: { customer, designer, installer },
  };
}
