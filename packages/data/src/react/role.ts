'use client';
import type { Role, RoleChange } from '@raylinea/contracts';
import {
  ALL_PAGES,
  ALL_RIGHTS,
  isPage,
  isRight,
  type Page,
  type Read,
  RIGHT_GROUPS,
  type Right,
  rightGroupOf,
  withDependents,
  withNeeds,
} from '@raylinea/domain';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useAccess } from './seat';
import { useWrite } from './write';

export function useRoles(): Read<readonly Role[]> {
  const { role } = useRepositories();
  return useCompanyRead(['role'], role.list);
}

export function useRoleActs() {
  const { role } = useRepositories();
  return {
    create: useWrite(role.create),
    change: useWrite(role.change),
    reset: useWrite(role.reset),
    remove: useWrite(role.remove),
  };
}

/** One right of one role on or off, with what it needs, or what needs it. */
export function useTurnRight() {
  const { role } = useRepositories();
  return useWrite((turn: { readonly of: Role; readonly right: Right; readonly isOn: boolean }) => {
    const { of: whole, right, isOn } = turn;
    const { id, version, rights } = whole;
    const along = isOn ? withNeeds(right) : withDependents(right);
    const changed = along.filter((each) => rights.includes(each) !== isOn);
    return role.change({
      id,
      version,
      rights: isOn ? { on: changed, off: [] } : { on: [], off: changed },
    });
  });
}

/** A role as its form holds it: each right and each page is a field of its own, on or off. */
export interface RoleForm {
  readonly name: string | null;
  readonly rights: Readonly<Record<string, boolean>>;
  /** Whether the role sees the page. */
  readonly pages: Readonly<Record<string, boolean>>;
}

export const roleFormOf = ({ name, rights, hiddenPages }: Role): RoleForm => ({
  name,
  rights: Object.fromEntries(ALL_RIGHTS.map((right) => [right, rights.includes(right)])),
  pages: Object.fromEntries(ALL_PAGES.map((page) => [page, !hiddenPages.includes(page)])),
});

/** Which fields of a whole set somebody turned on, and which off. */
function turned(now: Readonly<Record<string, boolean>>, saved: Readonly<Record<string, boolean>>) {
  const names = Object.keys(now).filter((name) => now[name] !== saved[name]);
  return {
    on: names.filter((name) => now[name] === true),
    off: names.filter((name) => now[name] === false),
  };
}

/**
 * What `change` of `useRoleActs` takes, from what differs. Only the rights and pages that were turned go
 * out: with the whole list, one that a colleague took away meanwhile would come back.
 */
export function roleChangeOf(
  role: Role,
  { name, rights, pages }: Partial<RoleForm>,
  version: number,
): RoleChange & { readonly id: string } {
  const saved = roleFormOf(role);
  const right = rights === undefined ? null : turned(rights, saved.rights);
  const page = pages === undefined ? null : turned(pages, saved.pages);
  return {
    id: role.id,
    version,
    ...(name === undefined ? {} : { name }),
    ...(right === null
      ? {}
      : { rights: { on: right.on.filter(isRight), off: right.off.filter(isRight) } }),
    ...(page === null
      ? {}
      : { pages: { shown: page.on.filter(isPage), hidden: page.off.filter(isPage) } }),
  };
}

/**
 * The rights and pages of a role while it is being edited. A right brings along what it needs and takes
 * along what needs it, and one that the person lacks themselves cannot be given.
 */
export function useRoleRights({ rights, pages }: RoleForm, set: (part: Partial<RoleForm>) => void) {
  const { can } = useAccess();
  const isOn = (right: Right) => rights[right] === true;
  return {
    /** The words are `rightGroup.<group>` and `right.<right>`. */
    groups: RIGHT_GROUPS.map((group) => ({
      group,
      rights: ALL_RIGHTS.filter((right) => rightGroupOf(right) === group).map((right) => ({
        right,
        isOn: isOn(right),
        canGive: withNeeds(right).every(can),
        /** What it does nothing without. Switching it on switches these on too. */
        needs: withNeeds(right).filter((need) => need !== right),
      })),
    })),
    toggleRight: (right: Right) => {
      const along = isOn(right) ? withDependents(right) : withNeeds(right);
      const next = along.map((each) => [each, !isOn(right)]);
      set({ rights: { ...rights, ...Object.fromEntries(next) } });
    },
    /** The word is `page.<page>`. */
    pages: ALL_PAGES.map((page) => ({ page, isHidden: pages[page] !== true })),
    togglePage: (page: Page) => set({ pages: { ...pages, [page]: pages[page] !== true } }),
  };
}
