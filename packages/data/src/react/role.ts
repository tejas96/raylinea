'use client';
import type { Role } from '@raylinea/contracts';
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
import { useState } from 'react';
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

const isSame = (one: ReadonlySet<string>, other: readonly string[]) =>
  one.size === other.length && other.every((each) => one.has(each));

interface TypedRole {
  readonly name?: string | null;
  readonly rights?: ReadonlySet<Right>;
  readonly hidden?: ReadonlySet<Page>;
  /** The saved version that has all of it. */
  readonly takenAt?: number;
}

/**
 * A role while it is being edited. A right brings along what it needs and takes along what needs it, and
 * one that the person lacks themselves cannot be given. What nobody touched here follows the saved role.
 * Draw it anew (`key`) for another role.
 */
export function useRoleDraft(role: Role) {
  const { can } = useAccess();
  const [typed, setTyped] = useState<TypedRole>({});
  const isTaken = typed.takenAt !== undefined;
  const open = isTaken && role.version >= (typed.takenAt ?? 0) ? {} : typed;
  const name = open.name === undefined ? role.name : open.name;
  const rights = open.rights ?? new Set(role.rights.filter(isRight));
  const hidden = open.hidden ?? new Set(role.hiddenPages.filter(isPage));
  const type = (part: TypedRole) => setTyped({ ...open, takenAt: undefined, ...part });
  const toggleRight = (right: Right) => {
    const isOn = rights.has(right);
    const along = isOn ? withDependents(right) : withNeeds(right);
    type({
      rights: new Set(
        ALL_RIGHTS.filter((each) => (along.includes(each) ? !isOn : rights.has(each))),
      ),
    });
  };
  return {
    name,
    setName: (next: string | null) => type({ name: next }),
    /** What is saved, in place of all that was typed. */
    reset: () => setTyped({}),
    /** The server has it, in this version. */
    settle: (version: number) => setTyped({ ...open, takenAt: version }),
    /** The words are `rightGroup.<group>` and `right.<right>`. */
    groups: RIGHT_GROUPS.map((group) => ({
      group,
      rights: ALL_RIGHTS.filter((right) => rightGroupOf(right) === group).map((right) => ({
        right,
        isOn: rights.has(right),
        canGive: withNeeds(right).every(can),
        /** What it does nothing without. Switching it on switches these on too. */
        needs: withNeeds(right).filter((need) => need !== right),
      })),
    })),
    toggleRight,
    /** The word is `page.<page>`. */
    pages: ALL_PAGES.map((page) => ({ page, isHidden: hidden.has(page) })),
    togglePage: (page: Page) =>
      type({
        hidden: new Set(ALL_PAGES.filter((each) => (each === page) !== hidden.has(each))),
      }),
    isDirty:
      !isTaken &&
      (name !== role.name ||
        !isSame(rights, role.rights.filter(isRight)) ||
        !isSame(hidden, role.hiddenPages.filter(isPage))),
    /** What `change` of `useRoleActs` takes. */
    change: {
      id: role.id,
      version: role.version,
      ...(name === role.name ? {} : { name }),
      ...(role.isOpen ? { rights: [...rights], hiddenPages: [...hidden] } : {}),
    },
  };
}
