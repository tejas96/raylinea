import type { TranslatedText } from '@raylinea/contracts';
import { motion } from 'motion/react';
import { type CSSProperties, useId } from 'react';
import { cn } from '../../shadcn/cn';
import { SidebarButton, SidebarGroupLabel } from '../../shadcn/sidebar';
import { ShellGlyph } from '../AppShell/ShellGlyph';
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
const LOGO = 'grid place-items-center overflow-hidden rounded-md bg-sidebar-mark p-1';
const LOGO_SIZE: CSSProperties & Record<'--rl-tenant-mark-logo-max', string> = {
  '--rl-tenant-mark-logo-max': '100%',
};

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
      <div className="flex h-topbar shrink-0 items-center px-3">
        <span
          data-sidebar="menu-button"
          className="flex min-w-0 flex-1 items-center gap-3 px-1 font-medium text-sidebar-accent-foreground"
        >
          <span
            data-slot="avatar"
            aria-hidden="true"
            className={cn('size-8 shrink-0', company.logo !== undefined && LOGO)}
          >
            <TenantMark
              name={company.name}
              logo={company.logo}
              size={company.logo === undefined ? 32 : 24}
              showName={false}
              style={LOGO_SIZE}
            />
          </span>
          <span className="truncate text-sm">{company.name}</span>
        </span>
        {close === undefined ? null : (
          <SidebarButton
            aria-label={close.label}
            className="size-nav-row shrink-0 justify-center px-0"
            onClick={close.onPress}
          >
            <ShellGlyph name="close" size="nav" tone="current" />
          </SidebarButton>
        )}
      </div>
      <motion.div
        layoutScroll
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pt-2 pb-3 [scrollbar-width:thin]"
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
      <div className="flex shrink-0 flex-col gap-2 border-0 border-t border-solid border-sidebar-border px-3 py-3">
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
