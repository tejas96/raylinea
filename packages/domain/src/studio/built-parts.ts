import { canonicalJson } from '../format/same-content';
import { type DrawnDesign, drawnOf, drawnText } from './design-drawn';
import type { SignedSite } from './design-sign';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectGroupsOf } from './objects-list';
import { rodNumbersOf } from './panels-safety';
import type { RoofFacts } from './roof-levels';
import { roofNameOf } from './roof-names';
import type { BuiltWhat } from './site-changes';
import { walkNumberOf } from './steel-ids';
import { tableNumbersOf } from './steel-tables';

/** The parts of a design as a person tells them apart on the site: each by its name, where it is, and all else of it. */

export interface BuiltPart {
  readonly what: BuiltWhat;
  /** `null`: there is only one. */
  readonly number: number | null;
  /** `null`: it is not told by one place. */
  readonly at: GroundPoint | null;
  /** All of it but its place. */
  readonly text: string;
}

/** By the ids that they keep from one version to the next. */
export type BuiltParts = ReadonlyMap<string, BuiltPart>;
type Entry = readonly [id: string, part: BuiltPart];

const partOf = (
  what: BuiltWhat,
  number: number | null,
  { at = null, ...rest }: { readonly at?: GroundPoint | null } & Readonly<Record<string, unknown>>,
): BuiltPart => ({ what, number, at, text: drawnText(rest) });

/** What of a part has no name of its own is one thing. */
const oneThing = (
  is: 'panels' | 'guards' | 'steel_round' | 'wiring_round',
  held: unknown,
): Entry => [is, partOf({ is }, null, { held })];

const onlyOne = (items: readonly unknown[], at: number): number | null =>
  items.length === 1 ? null : at + 1;

function houseParts(document: StudioDocument, { roofs, objects }: DrawnDesign): readonly Entry[] {
  const rods = rodNumbersOf(document);
  const numbers = new Map(
    objectGroupsOf(document).flatMap(({ things }) =>
      things.map(({ id, kind, number }) => [
        id,
        {
          kind,
          number: rods.has(id) ? (rods.get(id) ?? null) : things.length === 1 ? null : number,
        },
      ]),
    ),
  );
  return [
    ...roofs.flatMap(({ id, ...roof }, i): Entry[] => {
      const name = roofNameOf(document, i);
      return name === null ? [] : [[id, partOf({ is: 'roof', name }, null, { roof })]];
    }),
    ...(objects ?? []).flatMap(({ id, found: _found, ...object }): Entry[] => {
      const named = numbers.get(id);
      if (named === undefined) return [];
      return [[id, partOf({ is: 'thing', kind: named.kind }, named.number, object)]];
    }),
  ];
}

function panelParts(document: StudioDocument, { panels, steel }: DrawnDesign): readonly Entry[] {
  const numbers = tableNumbersOf(document);
  const rods = rodNumbersOf(document);
  const numberOf = (row: string) => numbers.get(row) ?? null;
  const frames = new Map((steel?.frames ?? []).map((frame) => [frame.id, frame]));
  const marked = new Set((steel?.byEngineer ?? []).map(({ row }) => row));
  const { kinds = [], rows = [], safety } = panels ?? {};
  return [
    ...rows.map(({ id, ...row }): Entry => [id, partOf({ is: 'table' }, numberOf(id), { ...row })]),
    ...(safety?.rods ?? []).map(
      ({ id, ...rod }): Entry => [
        id,
        partOf({ is: 'thing', kind: 'lightning_arrester' }, rods.get(id) ?? null, { ...rod }),
      ],
    ),
    oneThing('panels', kinds),
    oneThing('guards', { ways: safety?.waysUp ?? [], lines: safety?.lines ?? [] }),
    // Steel of a row that is gone waits for the Structure step, and is on no drawing.
    ...(steel?.rows ?? [])
      .filter(({ row }) => numbers.has(row))
      .map(({ row, frame, hand }): Entry => {
        const held = { frame: frames.get(frame), hand, byEngineer: marked.has(row) };
        return [`steel ${row}`, partOf({ is: 'steel' }, numberOf(row), held)];
      }),
    ...(steel?.walks ?? []).map(
      ({ id, ...walk }): Entry => [
        `walk ${id}`,
        partOf({ is: 'walkway' }, walkNumberOf(id), { walk }),
      ],
    ),
    oneThing('steel_round', {
      ...{ floors: steel?.floors ?? [], land: steel?.land, use: steel?.use },
      pergolas: steel?.pergolas ?? [],
    }),
  ];
}

function wiringParts({ wiring }: DrawnDesign): readonly Entry[] {
  if (wiring === undefined) return [];
  const { boxes, batteries = [], strings, maker: _maker, air: _air, ...round } = wiring;
  const placed = ({ at, ...place }: (typeof boxes)[number]['place'], rest: object) => ({
    ...{ at, place },
    ...rest,
  });
  return [
    ...boxes.map(
      ({ id, place, ...box }, i): Entry => [
        `box ${id}`,
        partOf({ is: 'inverter' }, onlyOne(boxes, i), placed(place, box)),
      ],
    ),
    ...batteries.map(
      ({ joins, place, ...battery }, i): Entry => [
        `battery ${joins === 'ac' ? joins : joins.box}`,
        partOf({ is: 'battery' }, onlyOne(batteries, i), placed(place, battery)),
      ],
    ),
    ...strings.map(
      ({ id, ...string }, i): Entry => [
        `string ${id}`,
        partOf({ is: 'string' }, i + 1, { ...string }),
      ],
    ),
    oneThing('wiring_round', round),
  ];
}

/** Told apart by all that a sign reads of it, to the last digit of its pin. */
function sitePart({
  pin,
  area,
  mount,
  supplyPhase,
  sanctionedLoadKw,
  utilityOperator,
}: SignedSite): Entry {
  const read = { pin, area, mount, supplyPhase, sanctionedLoadKw, utilityOperator };
  return ['site', { what: { is: 'site' }, number: null, at: null, text: canonicalJson(read) }];
}

export function builtPartsOf(
  document: StudioDocument,
  facts: RoofFacts,
  site: SignedSite,
): BuiltParts {
  const drawn = drawnOf(document, facts);
  return new Map([
    sitePart(site),
    ...houseParts(document, drawn),
    ...panelParts(document, drawn),
    ...wiringParts(drawn),
  ]);
}
