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

/**
 * A role while it is being edited. A right brings along what it needs and takes along what needs it, and
 * one that the person lacks themselves cannot be given. Draw it anew (`key`) for another role or version.
 */
export function useRoleDraft(role: Role) {
  const { can } = useAccess();
  const [name, setName] = useState(role.name);
  const [rights, setRights] = useState<ReadonlySet<Right>>(
    () => new Set(role.rights.filter(isRight)),
  );
  const [hidden, setHidden] = useState<ReadonlySet<Page>>(
    () => new Set(role.hiddenPages.filter(isPage)),
  );
  const toggleRight = (right: Right) => {
    const isOn = rights.has(right);
    const along = isOn ? withDependents(right) : withNeeds(right);
    setRights(
      new Set(ALL_RIGHTS.filter((each) => (along.includes(each) ? !isOn : rights.has(each)))),
    );
  };
  return {
    name,
    setName,
    /** The words are `rightGroup.<group>` and `right.<right>`. */
    groups: RIGHT_GROUPS.map((group) => ({
      group,
      rights: ALL_RIGHTS.filter((right) => rightGroupOf(right) === group).map((right) => ({
        right,
        isOn: rights.has(right),
        canGive: withNeeds(right).every(can),
      })),
    })),
    toggleRight,
    /** The word is `page.<page>`. */
    pages: ALL_PAGES.map((page) => ({ page, isHidden: hidden.has(page) })),
    togglePage: (page: Page) =>
      setHidden(new Set(ALL_PAGES.filter((each) => (each === page) !== hidden.has(each)))),
    /** What `change` of `useRoleActs` takes. */
    change: {
      id: role.id,
      version: role.version,
      ...(name === role.name ? {} : { name }),
      ...(role.isOpen ? { rights: [...rights], hiddenPages: [...hidden] } : {}),
    },
  };
}
