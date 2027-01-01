import { ALL_RIGHTS, isRight, needsOf, type Right } from './catalogue';
import { isPage, type Page } from './pages';

/** A role as it is stored: names, of which a newer or older release may know more or fewer. */
export interface StoredRole {
  readonly rights: readonly string[];
  readonly hiddenPages: readonly string[];
}

/** What a person may do now. */
export interface Permissions {
  readonly rights: ReadonlySet<Right>;
  readonly hiddenPages: ReadonlySet<Page>;
}

/** A right counts only while everything it needs is there too, whatever the stored row says. */
export function permissionsOf(role: StoredRole, isOwner: boolean): Permissions {
  if (isOwner) return { rights: new Set(ALL_RIGHTS), hiddenPages: new Set() };
  const held = new Set(role.rights.filter(isRight));
  return {
    rights: new Set([...held].filter((right) => needsOf(right).every((need) => held.has(need)))),
    hiddenPages: new Set(role.hiddenPages.filter(isPage)),
  };
}

/** The rights a page ticks along with one: itself and all it needs, needs of needs included. */
export function withNeeds(right: Right): readonly Right[] {
  const found = new Set<Right>([right]);
  for (const each of found) for (const need of needsOf(each)) found.add(need);
  return [...found];
}

/** The rights that fall when one is taken away: itself and all that need it. */
export function withDependents(right: Right): readonly Right[] {
  return ALL_RIGHTS.filter((each) => withNeeds(each).includes(right));
}

/** The first right of a set that misses another one, or `null` for a set that holds together. */
export function brokenNeed(rights: readonly Right[]): { right: Right; needs: Right } | null {
  for (const right of rights) {
    const needs = needsOf(right).find((need) => !rights.includes(need));
    if (needs !== undefined) return { right, needs };
  }
  return null;
}

/**
 * The first right that a person gives without having it. Nobody hands out more than they hold, or
 * somebody who may change roles could make themselves an admin.
 */
export function rightBeyond(giver: ReadonlySet<Right>, given: Iterable<Right>): Right | null {
  for (const right of given) if (!giver.has(right)) return right;
  return null;
}

const PAY_RIGHTS: readonly Right[] = ['salary.see', 'payroll.run', 'payroll.approve'];

/** Never as the owner, and never as somebody with pay rights that one lacks. */
export function mayActAs(
  actor: ReadonlySet<Right>,
  teammate: { readonly isOwner: boolean; readonly rights: ReadonlySet<Right> },
): boolean {
  if (teammate.isOwner || !actor.has('person.actAs')) return false;
  return PAY_RIGHTS.every((right) => actor.has(right) || !teammate.rights.has(right));
}
