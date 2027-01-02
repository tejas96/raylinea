'use client';
import type { Me } from '@raylinea/contracts';
import { useAccess, useFileLink, usePutAway, useSwitchCompany } from '@raylinea/data/react';
import { HOME_STEPS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { hueOf, type MenuItem, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { useGo, useLeave, useLook, useRoleName, useSayFailure, useSignOut } from '../../shared';
import type { SearchAct } from '../search/use-found';

const iconOf = (name: ShellGlyphName) => <ShellGlyph name={name} size="sm" tone="current" />;

/** The address of a stored picture, or nothing until it is known. */
export function usePicture(id: string | null | undefined): string | undefined {
  const link = useFileLink(id ?? null);
  return link.kind === 'ready' ? link.value.url : undefined;
}

/** What the person can do about themselves from any page; the menu and the search show the same. */
export function useOwnActs({
  keys,
  tour,
  actAs,
}: {
  readonly keys: () => void;
  readonly tour: () => void;
  /** Opens the list of people to work as. */
  readonly actAs: () => void;
}): readonly SearchAct[] {
  const t = useT();
  const go = useGo();
  const { leave } = useLeave();
  const { isDark, choose } = useLook();
  const { signOut } = useSignOut();
  const { isAway, bring, mayPut } = usePutAway();
  const { can } = useAccess();
  const sayFailure = useSayFailure();
  const startAgain = async (): Promise<void> => {
    if (sayFailure(await bring('firstDays', 'ready', ...HOME_STEPS))) go('/');
  };
  return [
    {
      key: 'profile',
      label: t('shell.profile'),
      glyph: 'user',
      act: () => go('/me'),
      isPage: true,
    },
    ...(can('person.actAs')
      ? [
          {
            key: 'act-as',
            label: t('shell.actAs'),
            finds: t('find.actAs'),
            glyph: 'people' as const,
            act: actAs,
          },
        ]
      : []),
    {
      key: 'look',
      finds: t('find.dark'),
      label: isDark ? t('shell.lightLook') : t('shell.darkLook'),
      glyph: isDark ? 'sun' : 'moon',
      act: () => choose(isDark ? 'light' : 'dark'),
    },
    {
      key: 'language',
      label: t('shell.lookAndLanguage'),
      glyph: 'globe',
      act: () => go('/me/look'),
      isPage: true,
    },
    ...(mayPut && isAway('firstDays')
      ? [
          {
            key: 'first-days',
            label: t('home.firstDays'),
            glyph: 'flag' as const,
            act: () => void startAgain(),
          },
        ]
      : []),
    { key: 'tour', label: t('home.showMe'), finds: t('find.tour'), glyph: 'info', act: tour },
    { key: 'keys', label: t('shell.keys'), finds: t('find.keys'), glyph: 'keyboard', act: keys },
    {
      key: 'sign-out',
      finds: t('find.signOut'),
      label: t('door.signOut'),
      glyph: 'sign-out',
      act: () => leave(signOut),
    },
  ];
}

/** The person at the foot of the menu. */
export function useAccount(me: Me, acts: readonly SearchAct[]) {
  const t = useT();
  const roleName = useRoleName();
  const photo = usePicture(me.member?.photoFileId);
  const items: MenuItem[] = acts.flatMap(({ key, label, glyph, act }) => {
    const item = { key, label, icon: iconOf(glyph), onSelect: act };
    return key === 'sign-out' ? [{ key: 'gap', separator: true }, item] : [item];
  });
  return {
    name: me.member?.name ?? me.person.name,
    line: me.member === null ? '' : roleName(me.member.role),
    hue: hueOf(me.member?.id ?? me.person.id),
    photo,
    acts: items,
    label: t('shell.account'),
  };
}

/** Opens another company of the person. What is not saved is asked about first. */
export function useEnterCompany(): (companyId: string) => void {
  const go = useGo();
  const { leave } = useLeave();
  const enter = useSwitchCompany();
  const sayFailure = useSayFailure();
  const switchTo = async (companyId: string): Promise<boolean> => {
    const answer = await enter.run(companyId);
    // What was open belongs to the other company.
    if (answer.kind === 'done') go('/', true);
    return sayFailure(answer);
  };
  return (companyId) => leave(() => switchTo(companyId));
}

/** The company in hand, the person's others, and a way to one more. */
export function useCompanyMenu(me: Me) {
  const t = useT();
  const go = useGo();
  const enter = useEnterCompany();
  const logo = usePicture(me.company?.logoFileId);
  const companies: MenuItem[] = me.companies.map(({ id, name, isCurrent }) => ({
    key: id,
    name,
    selected: isCurrent,
    onSelect: () => {
      if (!isCurrent) enter(id);
    },
  }));
  return {
    name: me.company?.name ?? '',
    logo,
    menu: {
      label: t('shell.companies'),
      items: [
        ...companies,
        { key: 'gap', separator: true },
        {
          key: 'new',
          label: t('shell.anotherCompany'),
          onSelect: () => go('/new-company'),
        },
      ],
    },
  };
}
