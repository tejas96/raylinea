import type { LeadSight } from './rights';

/** An area as a company draws it: a place of the address, or the first signs of a post code. */
export const PLACE_KINDS = ['region', 'district', 'city', 'postCode'] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export interface Place {
  readonly kind: PlaceKind;
  /** A region by its code; a post code by its first signs, or the whole of it. */
  readonly value: string;
}

export interface Area {
  readonly id: string;
  readonly places: readonly Place[];
  readonly memberIds: readonly string[];
}

export type PlacedAddress = Readonly<Partial<Record<PlaceKind, string>>>;

export const AREA_NAME_MAX = 60;
export const AREA_PLACES_MAX = 300;
export const AREAS_MAX = 200;

const plain = (text: string) => text.normalize('NFKC').trim().toLocaleLowerCase('en');
const signs = (code: string) => plain(code).replaceAll(/[\s-]/gu, '');

/** How closely a place names an address: 0 for not at all. A post code says more the longer it is. */
function closeness({ kind, value }: Place, address: PlacedAddress): number {
  const given = address[kind];
  if (given === undefined || given === '') return 0;
  if (kind === 'postCode') {
    const start = signs(value);
    return start !== '' && signs(given).startsWith(start) ? 100 + start.length : 0;
  }
  return plain(given) === plain(value) ? 1 + PLACE_KINDS.indexOf(kind) : 0;
}

/** The areas that hold an address, the closest first. */
export function areasOf(areas: readonly Area[], address: PlacedAddress): readonly Area[] {
  return areas
    .map((area) => ({
      area,
      near: Math.max(0, ...area.places.map((each) => closeness(each, address))),
    }))
    .filter(({ near }) => near > 0)
    .sort((one, other) => other.near - one.near)
    .map(({ area }) => area);
}

/** Who comes next after the last one, in the fixed order of the list. */
export function nextInTurn(people: readonly string[], last: string | null): string | null {
  const at = last === null ? -1 : people.indexOf(last);
  return people[(at + 1) % people.length] ?? null;
}

export interface SharingRules {
  readonly isOn: boolean;
  /** The people who take new leads, in their order. */
  readonly memberIds: readonly string[];
  readonly lastGivenTo: string | null;
}

/**
 * Whether somebody who types a new lead has it from then on. In the office, where one person writes down
 * what others sell, the rules give it out; who sells, or sees only their own leads, keeps it.
 */
export function keepsTyped(
  { memberId, rights }: Pick<LeadSight, 'memberId' | 'rights'>,
  rules: Pick<SharingRules, 'isOn' | 'memberIds'>,
  areas: readonly Area[],
): boolean {
  return (
    !rules.isOn ||
    !rights.has('lead.seeAll') ||
    rules.memberIds.includes(memberId) ||
    areas.some(({ memberIds }) => memberIds.includes(memberId))
  );
}

/**
 * Who gets a new lead that nobody was named for: somebody of its area first, else the next one in turn.
 * `able` holds who works here now and may have leads at all.
 */
export function giveTo(
  rules: SharingRules,
  areas: readonly Area[],
  address: PlacedAddress,
  able: ReadonlySet<string>,
): { readonly memberId: string; readonly why: 'area' | 'turn' } | null {
  if (!rules.isOn) return null;
  for (const { memberIds } of areasOf(areas, address)) {
    const local = memberIds.filter((id) => able.has(id));
    const next = nextInTurn(local, rules.lastGivenTo);
    if (next !== null) return { memberId: next, why: 'area' };
  }
  const next = nextInTurn(
    rules.memberIds.filter((id) => able.has(id)),
    rules.lastGivenTo,
  );
  return next === null ? null : { memberId: next, why: 'turn' };
}
