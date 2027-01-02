'use client';
import type { Me } from '@raylinea/contracts';
import { useWatchMe } from '@raylinea/data/react';
import type { MenuLook } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { AppFrame, type MenuItem, ShellGlyph } from '@raylinea/ui';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { type ReactNode, Suspense, startTransition, useCallback, useMemo, useState } from 'react';
import { keepMenuFolded, keepMenuLook } from '../../../lib/keep';
import {
  later,
  MenuLookContext,
  nextTurn,
  OVER_PAGES,
  type OverPage,
  OverPageContext,
  TourContext,
  useGo,
  useHelp,
} from '../../shared';
import { type MenuEntry, overAt } from '../menu/entries';
import { useMenu } from '../menu/use-menu';
import { Bell } from '../notices/Bell';
import { BrowserNotices } from '../notices/BrowserNotices';
import { type PagePlace, PagePlaceContext } from '../page/page-context';
import type { SearchAct } from '../search/use-found';
import { Banners } from './Banners';
import { Elsewhere } from './Elsewhere';
import { TodoButton } from './TodoButton';
import { useAccount, useCompanyMenu, useOwnActs } from './use-account';
import { useShortcuts } from './use-shortcuts';

const MenuBeside = dynamic(
  () => nextTurn(import('@raylinea/ui/menu-beside').then((file) => file.MenuBeside)),
  { loading: () => <div className="w-sidebar shrink-0" /> },
);
const Search = later(() => import('../search/Search').then((file) => file.Search));
const ActAsPicker = later(() => import('./ActAsPicker').then((file) => file.ActAsPicker));
const NoticesPanel = later(() =>
  import('../notices/NoticesPanel').then((file) => file.NoticesPanel),
);
const FrameTour = later(() => import('./FrameTour').then((file) => file.FrameTour));

interface FrameViewProps {
  readonly me: Me;
  readonly isFolded: boolean;
  /** As it was chosen on this device; `null` while nobody did. */
  readonly menuLook: MenuLook | null;
  readonly children: ReactNode;
}

type Over = 'search' | 'notices' | 'actAs' | 'tour' | OverPage | null;

/** What the letters of the lines do: each goes where its line goes. */
const lettersOf = (entries: readonly MenuEntry[], open: (href: string) => void) =>
  Object.fromEntries(
    entries.flatMap(({ letter, href }) =>
      letter === undefined ? [] : [[letter, () => open(href)] as const],
    ),
  );

/** The frame of a person who is in a company: the menu, the bar, and what opens from any page. */
export function FrameView({ me, isFolded, menuLook, children }: FrameViewProps) {
  const t = useT();
  const go = useGo();
  useWatchMe();
  const [folded, setFolded] = useState(isFolded);
  const [place, setPlace] = useState<PagePlace>({ here: '', above: [] });
  // A page names itself as it wakes. Told at once, React empties each part whose code is still on its way.
  const namePlace = useCallback((next: PagePlace) => startTransition(() => setPlace(next)), []);
  const [over, setOver] = useState<Over>(null);
  // What stood over the last page does not belong to the next one.
  const pathname = usePathname();
  const [shownAt, setShownAt] = useState(pathname);
  if (shownAt !== pathname) {
    setShownAt(pathname);
    setOver(null);
  }
  const close = () => setOver(null);
  const at = OVER_PAGES.find((name) => name === over) ?? null;
  const overPages = useMemo(
    () => ({ at, open: (name: OverPage) => setOver(name), close: () => setOver(null) }),
    [at],
  );
  const tour = useMemo(() => ({ start: () => setOver('tour') }), []);
  // What the person chose on another device is where this one begins.
  const [look, setLook] = useState<MenuLook>(
    menuLook ?? (me.person.menuLook === 'dark' ? 'dark' : 'page'),
  );
  const menuLooks = useMemo(
    () => ({
      look,
      choose: (next: MenuLook) => {
        setLook(next);
        keepMenuLook(next);
      },
    }),
    [look],
  );
  const open = (href: string) => {
    const name = OVER_PAGES.find((each) => overAt(each) === href);
    if (name === undefined) go(href);
    else setOver(name);
  };
  const { groups, foot, current, make, pages } = useMenu();
  const ownActs = useOwnActs({
    tour: tour.start,
    actAs: () => setOver('actAs'),
  });
  const questions: SearchAct[] = [
    ...useHelp().map(
      ({ key, ask, finds }): SearchAct => ({
        key: `help-${key}`,
        label: ask(t),
        finds: finds(t),
        glyph: 'info',
        act: () => go(`/help/${key}`),
      }),
    ),
    {
      key: 'write',
      label: t('help.writeAct'),
      finds: t('find.write'),
      glyph: 'comment',
      act: () => setOver('write'),
    },
  ];
  const account = useAccount(me, ownActs);
  const company = useCompanyMenu(me);
  useShortcuts({
    search: () => setOver('search'),
    keys: { '?': () => go('/help'), ...lettersOf(make, open) },
    goTo: lettersOf(pages, open),
  });

  const actOf = ({ key, label, finds, glyph, href }: MenuEntry): SearchAct => ({
    key,
    label: label(t),
    finds: finds?.(t),
    glyph,
    act: () => open(href),
  });
  const makeItems: MenuItem[] = make.map(actOf).map(({ key, label, glyph, act }) => ({
    key,
    label,
    icon: <ShellGlyph name={glyph} size="sm" tone="current" />,
    onSelect: act,
  }));

  return (
    <PagePlaceContext value={namePlace}>
      <AppFrame
        folded={folded}
        onFolded={(next) => {
          setFolded(next);
          keepMenuFolded(next);
        }}
        menu={{
          company,
          groups,
          foot,
          account,
          current,
          onNavigate: ({ href }) => go(href),
          look,
        }}
        beside={MenuBeside}
        bar={{
          trail: place.above.map(({ label, href }) => ({ label, onOpen: () => go(href) })),
          here: place.here,
          onSearch: () => setOver('search'),
          acts: (
            <>
              <TodoButton onOpen={() => setOver('tasks')} />
              <Bell onOpen={() => setOver('notices')} />
            </>
          ),
          make: makeItems.length === 0 ? undefined : { label: t('shell.new'), items: makeItems },
        }}
      >
        <Banners me={me} />
        <OverPageContext value={overPages}>
          <MenuLookContext value={menuLooks}>
            {/* The frame answers at once, also while the code of the page is still on its way. */}
            <TourContext value={tour}>
              <Suspense>{children}</Suspense>
            </TourContext>
          </MenuLookContext>
        </OverPageContext>
      </AppFrame>
      <Search
        open={over === 'search'}
        onClose={close}
        pages={pages.map(actOf)}
        acts={[...make.map(actOf), ...ownActs.filter(({ isPage }) => isPage !== true)]}
        questions={questions}
      />
      <ActAsPicker open={over === 'actAs'} onClose={close} />
      <NoticesPanel open={over === 'notices'} onClose={close} />
      <FrameTour
        open={over === 'tour'}
        onClose={close}
        hasSettings={foot.some(({ key }) => key === 'settings')}
      />
      <BrowserNotices />
      <Elsewhere shown={me} />
    </PagePlaceContext>
  );
}
