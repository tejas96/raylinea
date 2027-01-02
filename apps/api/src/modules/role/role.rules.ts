import { NotFoundException } from '@nestjs/common';
import type { RoleChange } from '@raylinea/contracts';
import {
  brokenNeed,
  isRight,
  isRoleOpen,
  LANGUAGES,
  lockOf,
  pagesShown,
  type Right,
  ROLE_PRESETS,
  type RolePreset,
  rightBeyond,
  type StoredRole,
  type UiLanguage,
} from '@raylinea/domain';
import { createTranslator } from '@raylinea/i18n';
import type { Actor } from '../../common/auth/actor';
import { refuse, refuseConflict } from '../../common/errors/refuse';
import type { RoleRow } from './role.repository';

/** The name a log line and a mail show: the company's own, or the preset of a ready role. */
export const roleLabel = (row: Pick<RoleRow, 'name' | 'preset'>) => row.name ?? row.preset;

/** Nobody hands out, and nobody touches, a role that can do more than they can. */
export function refuseBeyond(actor: Actor, rights: readonly string[]): void {
  const right = rightBeyond(actor.grants.rights, rights.filter(isRight));
  if (right !== null)
    refuse('BEYOND_OWN_RIGHTS', 'You do not have this right yourself.', { right });
}

/** Nor does anybody bring back a page that their own role hides, to themselves or to others. */
export function refuseShown(actor: Actor, before: StoredRole, after: StoredRole): void {
  const page = pagesShown(before.hiddenPages, after.hiddenPages).find((each) =>
    actor.grants.hiddenPages.has(each),
  );
  if (page !== undefined) {
    refuse('BEYOND_OWN_RIGHTS', 'You do not see this page yourself.', { right: `page.${page}` });
  }
}

/** As a person compares two names: capitals and a second space make no other role. */
const spoken = (name: string, language?: UiLanguage) =>
  name.trim().replace(/\s+/g, ' ').toLocaleLowerCase(language);

/** Each way a person says a name with two endings: `Inhaber/in` is also `Inhaber`, and `Inhaberin`. */
const waysToSay = (name: string) => {
  const [first = '', ending] = name.split('/');
  return ending === undefined ? [name] : [name, first, `${first}${ending}`];
};

/**
 * The ready role that has this name in one of the languages of the app, or `null`. Each person reads the
 * ready roles in their own language, so a role of that name would be a second one to somebody.
 */
export async function readyRoleCalled(name: string): Promise<RolePreset | null> {
  for (const language of Object.keys(LANGUAGES) as UiLanguage[]) {
    const { t } = await createTranslator(language, null);
    const said = spoken(name, language);
    const found = ROLE_PRESETS.find((preset) =>
      waysToSay(t(`role.${preset}`)).some((way) => spoken(way, language) === said),
    );
    if (found !== undefined) return found;
  }
  return null;
}

/** A right that this kind of role never holds. One it holds from before stays until somebody takes it. */
function refuseLocked({ preset }: Pick<RoleRow, 'preset'>, added: readonly Right[]): void {
  const right = added.find((each) => lockOf(each, preset) !== null);
  if (right !== undefined) refuse('RIGHT_LOCKED', 'A role of this kind never has it.', { right });
}

/** The stored names with these on and those off. */
const withTurned = (
  stored: readonly string[],
  on: readonly string[] = [],
  off: readonly string[] = [],
) => [...new Set([...stored.filter((each) => !off.includes(each)), ...on])];

function refuseBroken(rights: readonly Right[]): void {
  const broken = brokenNeed(rights);
  if (broken !== null) {
    refuse('NEEDS_RIGHT', 'This right does nothing without another one.', { ...broken });
  }
}

export function refuseClosed(): never {
  return refuse('ROLE_CLOSED', 'The rights of this role cannot change.');
}

export function refuseName(): never {
  return refuseConflict('NAME_TAKEN', 'There is a role with this name already.');
}

export function refuseUnknownRole(): never {
  throw new NotFoundException('There is no such role.');
}

/** What the role may do after a change, or the refusal of who may not make it so. */
export function changedRights(actor: Actor, row: RoleRow, change: RoleChange) {
  const { rights: turned, pages, note = row.note, givesTo = row.givesTo } = change;
  const isTouched = [turned, pages, change.givesTo].some((part) => part !== undefined);
  if (isTouched && !isRoleOpen(row.preset)) return refuseClosed();
  refuseLocked(row, turned?.on ?? []);
  const rights = withTurned(row.rights, turned?.on, turned?.off);
  if (turned !== undefined) refuseBroken(rights.filter(isRight));
  refuseBeyond(actor, [...row.rights, ...rights]);
  return {
    rights,
    hiddenPages: withTurned(row.hiddenPages, pages?.hidden, pages?.shown),
    note: note || null,
    givesTo,
  };
}
