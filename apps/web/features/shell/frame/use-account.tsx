'use client';
import type { Me } from '@raylinea/contracts';
import { useFileLink, useSwitchCompany } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { hueOf, type MenuItem, ShellGlyph, type ShellGlyphName, useToast } from '@raylinea/ui';
import { useGo, useLeave, useLook, useRefusal, useRoleName, useSignOut } from '../../shared';
import type { SearchAct } from '../search/use-found';

const iconOf = (name: ShellGlyphName) => <ShellGlyph name={name} size="sm" tone="current" />;

/** The address of a stored picture, or nothing until it is known. */
export function usePicture(id: string | null | undefined): string | undefined {
  const link = useFileLink(id ?? null);
  return link.kind === 'ready' ? link.value : undefined;
}

/** What the person can do about themselves from any page; the menu and the search show the same. */
export function useOwnActs(onKeys: () => void): readonly SearchAct[] {
  const t = useT();
  const go = useGo();
  const { leave } = useLeave();
  const { isDark, choose } = useLook();
  const { signOut } = useSignOut();
  return [
    {
      key: 'profile',
      label: t('shell.profile'),
      glyph: 'user',
      act: () => go('/me'),
      isPage: true,
    },
    {
      key: 'look',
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
    { key: 'keys', label: t('shell.keys'), glyph: 'keyboard', act: onKeys },
    {
      key: 'sign-out',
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
    hue: hueOf(me.person.id),
    photo,
    acts: items,
    label: t('shell.account'),
  };
}

/** The company in hand, the person's others, and a way to one more. */
export function useCompanyMenu(me: Me) {
  const t = useT();
  const go = useGo();
  const { leave } = useLeave();
  const enter = useSwitchCompany();
  const say = useRefusal();
  const toast = useToast();
  const logo = usePicture(me.company?.logoFileId);
  const switchTo = async (companyId: string): Promise<void> => {
    const answer = await enter.run(companyId);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    // What was open belongs to the other company.
    if (answer.kind === 'done') go('/');
  };
  const companies: MenuItem[] = me.companies.map(({ id, name, isCurrent }) => ({
    key: id,
    name,
    selected: isCurrent,
    onSelect: () => {
      if (!isCurrent) leave(() => void switchTo(id));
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
