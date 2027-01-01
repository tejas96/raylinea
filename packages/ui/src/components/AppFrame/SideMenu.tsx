import type { TranslatedText } from '@raylinea/contracts';
import { motion } from 'motion/react';
import { type CSSProperties, useId } from 'react';
import { cn } from '../../shadcn/cn';
import { SidebarButton, SidebarGroupLabel } from '../../shadcn/sidebar';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Menu } from '../Menu/Menu';
import { TenantMark } from '../TenantHeader/TenantHeader';
import type { SideMenuItem, SideMenuProps } from './AppFrame.types';
import { SideMenuAccount } from './SideMenuAccount';
import { SideMenuLine } from './SideMenuLine';

type SideMenuBodyProps = SideMenuProps & {
  folded: boolean;
  /** The menu's spoken name. */
  label: TranslatedText;
  /** The way out of the menu over a narrow page. */
  close?: { label: TranslatedText; onPress: () => void };
};

/** A company's logo is drawn for paper, so it stands on a light tile, never past its edge. */
const LOGO =
  'grid place-items-center overflow-hidden rounded-sm bg-sidebar-logo-tile p-1 ring ring-sidebar-border';
const LOGO_SIZE: CSSProperties & Record<'--rl-tenant-mark-logo-max', string> = {
  '--rl-tenant-mark-logo-max': '100%',
};

/** Whose app this is: its mark and its name. With more than one company, a press opens the list of them. */
function Company({ company }: Pick<SideMenuProps, 'company'>) {
  const { name, logo, menu } = company;
  const mark = (
    <span
      data-slot="avatar"
      aria-hidden="true"
      className={cn('size-7 shrink-0', logo !== undefined && LOGO)}
    >
      <TenantMark
        name={name}
        logo={logo}
        size={logo === undefined ? 28 : 20}
        showName={false}
        style={LOGO_SIZE}
      />
    </span>
  );
  if (menu === undefined) {
    return (
      <span
        data-sidebar="menu-button"
        className="flex min-w-0 flex-1 items-center gap-2.5 px-1.5 font-medium text-sidebar-strong"
      >
        {mark}
        <span className="truncate text-sm">{name}</span>
      </span>
    );
  }
  return (
    <div className="relative min-w-0 flex-1">
      <Menu
        items={menu.items}
        label={menu.label}
        align="start"
        selection="single"
        trigger={(opener) => (
          <SidebarButton {...opener} className="h-10 gap-2.5 px-1.5">
            {mark}
            <span className="min-w-0 flex-1 truncate font-medium text-sidebar-strong">{name}</span>
            <span className="shrink-0 pe-2">
              <ShellGlyph name="chevrons-up-down" size="sm" tone="current" />
            </span>
          </SidebarButton>
        )}
      />
    </div>
  );
}

/** The company, the pages by the day's work, then the settings and the person at the foot. */
export function SideMenu({
  company,
  groups,
  foot,
  account,
  current,
  onNavigate,
  folded,
  label,
  close,
}: SideMenuBodyProps) {
  const id = useId();
  const lines = (items: readonly SideMenuItem[]) =>
    items.map((item) => (
      <SideMenuLine
        key={item.key}
        item={item}
        current={item.key === current}
        folded={folded}
        lit={`${id}-lit`}
        onNavigate={onNavigate}
      />
    ));
  return (
    // The menu stays as the page scrolls, so its fill is measured from the menu and not from the page.
    <motion.nav
      layout="position"
      layoutRoot
      aria-label={label}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="mt-2 flex h-topbar shrink-0 items-center px-2">
        <Company company={company} />
        {close === undefined ? null : (
          <SidebarButton
            aria-label={close.label}
            className="size-nav-row shrink-0 justify-center px-0"
            onClick={close.onPress}
          >
            <ShellGlyph name="close" size="sm" tone="current" />
          </SidebarButton>
        )}
      </div>
      <motion.div
        layoutScroll
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto overscroll-contain px-2 pt-1 pb-3 [scrollbar-width:thin]"
      >
        {groups.map(({ key, label: name, items }) => (
          <div key={key}>
            {name === undefined ? null : (
              <SidebarGroupLabel id={`${id}-${key}`}>{name}</SidebarGroupLabel>
            )}
            <ul
              aria-labelledby={name === undefined ? undefined : `${id}-${key}`}
              className="m-0 flex list-none flex-col gap-0.5 p-0"
            >
              {lines(items)}
            </ul>
          </div>
        ))}
      </motion.div>
      <div className="flex shrink-0 flex-col gap-2 p-2">
        {foot.length === 0 ? null : (
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">{lines(foot)}</ul>
        )}
        <div className="relative">
          <SideMenuAccount account={account} />
        </div>
      </div>
    </motion.nav>
  );
}
