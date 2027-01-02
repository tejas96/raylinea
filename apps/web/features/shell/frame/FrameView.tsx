'use client';
import type { Me } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { AppFrame, type MenuItem, ShellGlyph } from '@raylinea/ui';
import { type ReactNode, useMemo, useState } from 'react';
import { keepMenuFolded } from '../../../lib/keep';
import { CornerContext, TourContext, useGo } from '../../shared';
import { type MenuEntry, OVER_PAGE } from '../menu/entries';
import { useMenu } from '../menu/use-menu';
import { Bell } from '../notices/Bell';
import { BrowserNotices } from '../notices/BrowserNotices';
import { NoticesPanel } from '../notices/NoticesPanel';
import { type PagePlace, PagePlaceContext } from '../page/page-context';
import { Search } from '../search/Search';
import type { SearchAct } from '../search/use-found';
import { Banners } from './Banners';
import { Elsewhere } from './Elsewhere';
import { FrameTour } from './FrameTour';
import { KeysDialog } from './KeysDialog';
import { useAccount, useCompanyMenu, useOwnActs } from './use-account';
import { useShortcuts } from './use-shortcuts';

interface FrameViewProps {
  readonly me: Me;
  readonly isFolded: boolean;
  readonly children: ReactNode;
}

type Over = 'search' | 'notices' | 'keys' | 'tasks' | 'tour' | null;

/** What the letters of the lines do: each goes where its line goes. */
const lettersOf = (entries: readonly MenuEntry[], open: (href: string) => void) =>
  Object.fromEntries(
    entries.flatMap(({ letter, href }) =>
      letter === undefined ? [] : [[letter, () => open(href)] as const],
    ),
  );

/** The frame of a person who is in a company: the menu, the bar, and what opens from any page. */
export function FrameView({ me, isFolded, children }: FrameViewProps) {
  const t = useT();
  const go = useGo();
  const [folded, setFolded] = useState(isFolded);
  const [place, setPlace] = useState<PagePlace>({ here: '', above: [] });
  const [over, setOver] = useState<Over>(null);
  const close = () => setOver(null);
  const corner = useMemo(
    () => ({
      isOpen: over === 'tasks',
      open: () => setOver('tasks'),
      close: () => setOver(null),
    }),
    [over],
  );
  const tour = useMemo(() => ({ start: () => setOver('tour') }), []);
  const open = (href: string) => (href === OVER_PAGE ? setOver('tasks') : go(href));
  const { groups, foot, current, make, pages } = useMenu();
  const ownActs = useOwnActs({ keys: () => setOver('keys'), tour: tour.start });
  const account = useAccount(me, ownActs);
  const company = useCompanyMenu(me);
  useShortcuts({
    search: () => setOver('search'),
    keys: { '?': () => setOver('keys'), ...lettersOf(make, open) },
    goTo: lettersOf(pages, open),
  });

  const actOf = ({ key, label, glyph, href }: MenuEntry): SearchAct => ({
    key,
    label: label(t),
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
    <PagePlaceContext value={setPlace}>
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
          look: me.person.menuLook === 'dark' ? 'dark' : 'page',
        }}
        bar={{
          trail: place.above.map(({ label, href }) => ({ label, onOpen: () => go(href) })),
          here: place.here,
          onSearch: () => setOver('search'),
          acts: <Bell onOpen={() => setOver('notices')} />,
          make: makeItems.length === 0 ? undefined : { label: t('shell.new'), items: makeItems },
        }}
      >
        <Banners me={me} />
        <CornerContext value={corner}>
          <TourContext value={tour}>{children}</TourContext>
        </CornerContext>
      </AppFrame>
      <Search
        open={over === 'search'}
        onClose={close}
        pages={pages.map(actOf)}
        acts={[...make.map(actOf), ...ownActs.filter(({ isPage }) => isPage !== true)]}
      />
      <NoticesPanel open={over === 'notices'} onClose={close} />
      <KeysDialog open={over === 'keys'} onClose={close} make={make} pages={pages} />
      <FrameTour open={over === 'tour'} onEnd={close} />
      <BrowserNotices />
      <Elsewhere shown={me} />
    </PagePlaceContext>
  );
}
