import type { TranslatedText } from '@raylinea/contracts';
import type { ComponentType, ReactNode } from 'react';
import type { ShellGlyphName } from '../AppShell/AppShell.types';
import type { CategoryHue } from '../Avatar/Avatar.types';
import type { MenuItem } from '../Menu/Menu.types';
import type { PageCrumb } from '../PageTrail/PageTrail.types';

/** One line of the side menu: a page of the app. */
export interface SideMenuItem {
  readonly key: string;
  readonly label: TranslatedText;
  readonly glyph: ShellGlyphName;
  /** The page's address, so a line opens in a new tab as any link does. */
  readonly href: string;
  /** What waits there: the count that is drawn, and the same in words ("3 to do"). */
  readonly waiting?: { readonly count: number; readonly said: TranslatedText };
}

/** Lines that belong to one part of the day's work. The first group may go without a name. */
export interface SideMenuGroup {
  readonly key: string;
  readonly label?: TranslatedText;
  readonly items: readonly SideMenuItem[];
}

/** The person at the menu's foot, and what their line opens. */
export interface SideMenuAccount {
  readonly name: string;
  /** The company they are in, or the address they signed in with. */
  // biome-ignore lint/plugin/copy-prop-type: a fact — a company's name or an email address
  readonly line: string;
  readonly hue: CategoryHue;
  /** The address of their photo. */
  readonly photo?: string;
  readonly acts: MenuItem[];
  /** The opened list's spoken name. */
  readonly label: TranslatedText;
}

export interface SideMenuProps {
  /** The company in hand: its own logo or its first letters, never ours. */
  readonly company: {
    readonly name: string;
    readonly logo?: string;
    /** The other companies of the person, and a way to one more. Without it the name is plain words. */
    readonly menu?: { readonly label: TranslatedText; readonly items: MenuItem[] };
  };
  readonly groups: readonly SideMenuGroup[];
  /** Lines at the foot, over the account: the settings. */
  readonly foot: readonly SideMenuItem[];
  readonly account: SideMenuAccount;
  /** The line of the page in view. `null` on a page that no line holds. */
  readonly current: string | null;
  readonly onNavigate: (item: SideMenuItem) => void;
  /** `dark`: the menu alone is dark, beside a light page. */
  readonly look?: 'page' | 'dark';
}

export interface TopBarProps {
  /** The pages above this one, then this page's name. */
  readonly trail: readonly PageCrumb[];
  readonly here: string;
  readonly onSearch: () => void;
  /** The small acts every page has, as icon buttons: what is new. */
  readonly acts?: ReactNode;
  /**
   * What can be made from any page. Quiet, so that the page's own act stays the only filled button. A
   * narrow bar keeps its icon alone, so the page's name has room.
   */
  readonly make?: { readonly label: TranslatedText; readonly items: MenuItem[] };
}

export interface MenuBesideProps {
  readonly menu: SideMenuProps;
  /** Whether the menu is folded to its icons; the app keeps the person's choice. */
  readonly folded: boolean;
  readonly onFolded: (folded: boolean) => void;
}

/**
 * What stands round every page of a signed-in person: the side menu, the bar over the page, the page.
 * On a narrow window the menu waits behind a button and comes in over the page.
 */
export interface AppFrameProps extends MenuBesideProps {
  /** `@raylinea/ui/menu-beside`, brought apart: a phone never draws it, and so does not wait for it. */
  readonly beside: ComponentType<MenuBesideProps>;
  readonly bar: TopBarProps;
  readonly children: ReactNode;
}
