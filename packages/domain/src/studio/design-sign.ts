import { canonicalJson } from '../format/same-content';
import { drawnOf, drawnText } from './design-drawn';
import type { StudioDocument } from './document';
import type { RoofFacts } from './roof-levels';
import {
  DESIGN_CHANGE_HOWS,
  DESIGN_CHANGE_PARTS,
  type DesignChange,
  type DesignChangeHow,
  type DesignChangePart,
  type DesignMount,
  type DesignSignKind,
} from './vocabulary';
import { boxThingsOf, type StoodThing } from './wiring-things';

/**
 * What a sign reads of the site, and what its papers print of it: the wind, the ground and the words of the danger
 * signs come from the place, the wiring's limits from the supply.
 */
export interface SignedSite {
  readonly pin: { readonly latitude: number; readonly longitude: number } | null;
  readonly area: { readonly area: string; readonly district: string | null } | null;
  readonly mount: DesignMount;
  /** Compared, never read: a phase that this build does not know is still told apart. */
  readonly supplyPhase: string | null;
  readonly sanctionedLoadKw: number | null;
  readonly utilityOperator: string | null;
}

/** The things of one part by their names, each as one text. */
type Things = ReadonlyMap<string, string>;

/**
 * What one sign is of: the parts of the design that its engineer answers for. What a person changed of the BOM
 * is in neither sign: the drawings stay as they are.
 */
export type SignedDesign = Readonly<Partial<Record<DesignChangePart, Things>>>;

const named = <Thing>(things: readonly Thing[] | undefined, nameOf: (thing: Thing) => string) =>
  new Map((things ?? []).map((thing) => [nameOf(thing), drawnText(thing)]));

/** What of a part has no name of its own is one thing. */
const oneThing = (text: string): Things => new Map([['', text]]);

/**
 * The part of a design that a sign of this kind is of. Steel: the design with no wiring, but with the inverters
 * and batteries that stand on a roof or on the ground, because the steel keeps off them. Electric: all of it,
 * with the supply.
 */
export function signedOf(
  kind: DesignSignKind,
  document: StudioDocument,
  { pin, area, mount, supplyPhase, sanctionedLoadKw, utilityOperator }: SignedSite,
  facts: RoofFacts,
): SignedDesign {
  const { roofs, objects, panels, steel, wiring } = drawnOf(document, facts);
  const { rows, ...panelsRound } = panels ?? {};
  const { rows: steelRows, walks, ...steelRound } = steel ?? {};
  const built: SignedDesign = {
    // The pin is told apart to the last digit it is kept with, where a drawing is told by the centimetre.
    place: oneThing(canonicalJson({ pin, area, mount })),
    roofs: named(roofs, ({ id }) => id),
    objects: named(objects, ({ id }) => id),
    rows: named(rows, ({ id }) => id),
    panels_round: oneThing(drawnText(panelsRound)),
    steel_rows: named(steelRows, ({ row }) => row),
    walks: named(walks, ({ id }) => id),
    steel_round: oneThing(drawnText(steelRound)),
  };
  if (kind === 'steel') {
    const stood = boxThingsOf(wiring === undefined ? {} : { wiring });
    const standing = (of: StoodThing['of']) =>
      new Map(
        stood.flatMap(({ thing, on, body, overM }) =>
          thing.of === of
            ? [[thing.of === 'box' ? thing.box : thing.joins, drawnText({ on, body, overM })]]
            : [],
        ),
      );
    return { ...built, inverters: standing('box'), batteries: standing('battery') };
  }
  const { boxes, batteries, strings, ...wiringRound } = wiring ?? {};
  return {
    ...built,
    supply: oneThing(canonicalJson({ supplyPhase, sanctionedLoadKw, utilityOperator })),
    inverters: named(boxes, ({ id }) => id),
    batteries: named(batteries, ({ joins }) => (joins === 'ac' ? joins : joins.box)),
    strings: named(strings, ({ id }) => id),
    wiring_round: oneThing(drawnText(wiringRound)),
  };
}

const NO_THINGS: Things = new Map();

const countOf = (things: Things, is: (name: string, text: string) => boolean): number =>
  [...things].filter(([name, text]) => is(name, text)).length;

/** What of a design is not as it was when it was signed; empty where the sign still counts (`signedText`). */
export function designChanges(signed: SignedDesign, now: SignedDesign): readonly DesignChange[] {
  return DESIGN_CHANGE_PARTS.flatMap((part) => {
    const [before, after] = [signed[part] ?? NO_THINGS, now[part] ?? NO_THINGS];
    const counts: Readonly<Record<DesignChangeHow, number>> = {
      added: countOf(after, (name) => !before.has(name)),
      gone: countOf(before, (name) => !after.has(name)),
      changed: countOf(after, (name, text) => before.has(name) && before.get(name) !== text),
    };
    return DESIGN_CHANGE_HOWS.flatMap((how) =>
      counts[how] > 0 ? [{ part, how, count: counts[how] }] : [],
    );
  });
}

/**
 * The same text for the same content, in whatever order its things are kept: a sign counts while what it was
 * given on still reads as it did.
 */
export function signedText(signed: SignedDesign): string {
  return canonicalJson(
    Object.fromEntries(
      Object.entries(signed).map(([part, things]) => [part, Object.fromEntries(things)]),
    ),
  );
}
