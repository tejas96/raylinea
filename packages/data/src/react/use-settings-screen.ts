'use client';
import {
  firstSettingsPageBeside,
  moreWorkLists,
  opensSettingsRow,
  type RolePreset,
  type SettingsRow,
  settingsRowOfSegment,
  shellViewFor,
  type WorkDestination,
} from '@raylinea/domain';
import { useRights } from './use-rights';
import { useSession } from './use-session';

/**
 * The settings list behind `More` and the rows it opens (*More: the settings
 * list*), as both platforms draw them, assembled once. The list's words are
 * `settingsListFor`'s, from `roles`.
 */
export interface SettingsScreen {
  /** The signed-in person, whom the list is headed with. */
  readonly personName: string;
  /** The presets held: the list holds the rows they open. */
  readonly roles: readonly RolePreset[];
  /**
   * The work lists the pill has no slot for, which More offers first on a phone (`moreWorkLists`):
   * a list `sidebarWorkLists` lists beside a slot has no other way in there.
   */
  readonly workLists: readonly WorkDestination[];
  /**
   * The page the list opens first when it stands beside settings pages at the shell's desktop
   * width; null when it has nothing to move between, and so stays a list page with no side list.
   */
  readonly firstBeside: SettingsRow | null;
  /**
   * The row an address's segment names when this person's presets open it; null for any other
   * address, which is not found.
   */
  openedRow(segment: string): SettingsRow | null;
}

export function useSettingsScreen(): SettingsScreen {
  const { user, chosenHome } = useSession();
  const rights = useRights();
  const roles = user?.tenant?.roles ?? [];
  return {
    personName: user?.name ?? '',
    roles,
    workLists: moreWorkLists(shellViewFor(roles, chosenHome)),
    firstBeside: firstSettingsPageBeside(roles),
    openedRow: (segment) => {
      const row = settingsRowOfSegment(segment);
      return row !== null && opensSettingsRow(rights, row) ? row : null;
    },
  };
}
