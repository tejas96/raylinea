'use client';
import type { Role, RoleChange } from '@raylinea/contracts';
import {
  ALL_PAGES,
  ALL_RIGHTS,
  isPage,
  isRight,
  lockOf,
  type Page,
  pageOf,
  type Read,
  RIGHT_GROUPS,
  type Right,
  ROLE_PRESETS,
  rightGroupOf,
  withDependents,
  withNeeds,
} from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useAccess } from './seat';
import { useWrite } from './write';

export function useRoles(): Read<readonly Role[]> {
  const { role } = useRepositories();
  return useCompanyRead(companyReads.roles(), role.list);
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

/** A right as an address names it; `null` for anything else. */
export function rightNamed(name: string | null): Right | null {
  return name !== null && isRight(name) ? name : null;
}

/** Whether no role of this kind ever holds the right, whoever gives it. */
export function isLockedFor({ preset }: Pick<Role, 'preset'>, right: Right): boolean {
  const base = ROLE_PRESETS.find((each) => each === preset);
  return base !== undefined && lockOf(right, base) !== null;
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
  readonly note: string;
  /** The ids of the roles it may give work to, with a comma between; `null` is everybody. */
  readonly givesTo: string | null;
  readonly rights: Readonly<Record<string, boolean>>;
  /** Whether the role sees the page. */
  readonly pages: Readonly<Record<string, boolean>>;
}

export const roleFormOf = ({ name, note, givesTo, rights, hiddenPages }: Role): RoleForm => ({
  name,
  note: note ?? '',
  givesTo: givesTo === null ? null : givesTo.join(','),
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
  { name, note, givesTo, rights, pages }: Partial<RoleForm>,
  version: number,
): RoleChange & { readonly id: string } {
  const saved = roleFormOf(role);
  const right = rights === undefined ? null : turned(rights, saved.rights);
  const page = pages === undefined ? null : turned(pages, saved.pages);
  return {
    id: role.id,
    version,
    ...(name === undefined ? {} : { name }),
    ...(note === undefined ? {} : { note: note.trim() === '' ? null : note.trim() }),
    ...(givesTo === undefined
      ? {}
      : { givesTo: givesTo?.split(',').filter((id) => id !== '') ?? null }),
    ...(right === null
      ? {}
      : { rights: { on: right.on.filter(isRight), off: right.off.filter(isRight) } }),
    ...(page === null
      ? {}
      : { pages: { shown: page.on.filter(isPage), hidden: page.off.filter(isPage) } }),
  };
}

/** Rights and pages that turn along with the one that was pressed. */
export interface TurnedAlong {
  readonly rights: readonly Right[];
  readonly pages: readonly Page[];
}

const NOTHING: TurnedAlong = { rights: [], pages: [] };

const together = ({ rights, pages }: TurnedAlong, isOn: boolean) => ({
  rights: Object.fromEntries(rights.map((right) => [right, isOn])),
  pages: Object.fromEntries(pages.map((page) => [page, isOn])),
});

/**
 * The rights and pages of a role while it is being edited. A right asks for what it needs and takes along
 * what needs it. One that the person lacks themselves, or that no such role ever holds, cannot be given.
 */
export function useRoleRights(
  { rights, pages }: Pick<RoleForm, 'rights' | 'pages'>,
  preset: string,
  set: (part: Partial<RoleForm>) => void,
) {
  const { can } = useAccess();
  const isOn = (right: Right) => rights[right] === true;
  const isShown = (page: Page) => pages[page] === true;
  const base = ROLE_PRESETS.find((each) => each === preset) ?? null;
  const put = (along: TurnedAlong, turnsOn: boolean) => {
    const next = together(along, turnsOn);
    set({ rights: { ...rights, ...next.rights }, pages: { ...pages, ...next.pages } });
  };
  const whyNot = (right: Right): 'byRole' | 'beyond' | null => {
    if (base !== null && lockOf(right, base) !== null) return 'byRole';
    return withNeeds(right).every(can) ? null : 'beyond';
  };
  return {
    /** The words are `rightGroup.<group>` and `right.<right>`. */
    groups: RIGHT_GROUPS.map((group) => ({
      group,
      rights: ALL_RIGHTS.filter((right) => rightGroupOf(right) === group).map((right) => ({
        right,
        isOn: isOn(right),
        whyNot: whyNot(right),
        /** What it does nothing without. */
        needs: withNeeds(right).filter((need) => need !== right),
      })),
    })),
    /** What a right needs and the role has not: to be asked about before the right is ticked. */
    missingFor: (right: Right): TurnedAlong => {
      const needed = withNeeds(right);
      const wanted = needed.flatMap((each) => pageOf(each) ?? []);
      return {
        rights: needed.filter((need) => need !== right && !isOn(need)),
        pages: ALL_PAGES.filter((page) => wanted.includes(page) && !isShown(page)),
      };
    },
    /** Ticks a right with all it needs. */
    give: (right: Right, { rights: also, pages: shown }: TurnedAlong = NOTHING) =>
      put({ rights: [right, ...also], pages: shown }, true),
    /** Takes a right away, and with it all that need it. Answers what went along. */
    take: (right: Right): TurnedAlong => {
      const gone = withDependents(right).filter(isOn);
      put({ rights: gone, pages: [] }, false);
      return { rights: gone.filter((each) => each !== right), pages: [] };
    },
    /** The word is `page.<page>`. */
    pages: ALL_PAGES.map((page) => ({ page, isHidden: !isShown(page) })),
    /** Shows a page, or hides it with the rights that are used only there. Answers what went along. */
    turnPage: (page: Page): TurnedAlong => {
      if (!isShown(page)) {
        put({ rights: [], pages: [page] }, true);
        return NOTHING;
      }
      const gone = ALL_RIGHTS.filter((right) => pageOf(right) === page && isOn(right));
      const next = { rights: together({ rights: gone, pages: [] }, false).rights };
      set({ rights: { ...rights, ...next.rights }, pages: { ...pages, [page]: false } });
      return { rights: gone, pages: [] };
    },
  };
}
