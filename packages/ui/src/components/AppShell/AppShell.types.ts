import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode, Ref } from 'react';
import type { ThemeColor } from '../../primitives/Color/colors';
import type { FocusHandle } from '../../primitives/FocusAfter/FocusAfter.types';
import type { ShellGlyphName } from './ShellGlyph.icons';

/**
 * Which semantic pair the pill uses. The numeral is **words**, so the fill is the `-bg` tint and
 * the digits the `-text` partner — never the plain mark token, which no tone clears 4.5:1 against
 * white. Measured, fill vs digits: danger 5.79, warning 6.53, success 5.96, info 5.65, neutral
 * 6.03, accent 4.65.
 */
export type CountBadgeTone = 'danger' | 'accent' | 'warning' | 'info' | 'success' | 'neutral';

export interface CountBadgeProps {
  /**
   * The number of unread items, read **from the record** — never from push state, so it
   * always matches the list it opens. `true` falls back to a bare dot for the rare case where a
   * count genuinely isn't known; prefer a number.
   */
  count?: number | boolean;
  /** Above this it reads "99+". Default 99. */
  max?: number;
  /**
   * **This badge's own** spoken sentence, its count included — "3 unread notifications" — in the
   * reader's language. Inside a labelled host it is omitted: `RailButton`, `NavItem` and
   * `ShellAction` each carry the whole name ("Notifications, 7 unread") on the host button, and
   * that name wins over element contents. It matters only for a `CountBadge` mounted **outside**
   * a labelled host.
   */
  label?: TranslatedText;
  tone?: CountBadgeTone;
}

export interface ShellActionProps {
  label: TranslatedText;
  icon?: ReactNode;
  /** A count (or `true`) rides the corner as a `CountBadge`. */
  badge?: number | boolean;
  /**
   * The whole name, its count included — "Notifications, 7 unread" — in the reader's language.
   * Absent, the button is named by `label` alone, so a badged button passes it.
   */
  name?: TranslatedText;
  onClick?: () => void;
  active?: boolean;
  /** For a button that opens a panel (the bell): whether that panel is open, said to a reader. */
  expanded?: boolean;
  /**
   * The 44 grey circle — the phone header's search and bell, and the avatar's button. Without it
   * the button is transparent at `--r-md`, as on the desktop header.
   */
  round?: boolean;
}

/** A header with no bell. */
interface AppHeaderQuiet {
  onNotificationsClick?: undefined;
  notificationsLabel?: undefined;
  notificationsName?: undefined;
  notificationsOpen?: undefined;
}

/** A header with the bell, named in the reader's language. */
interface AppHeaderWithBell {
  onNotificationsClick: () => void;
  /** The bell's name — "Notifications". */
  notificationsLabel: TranslatedText;
  /** The bell's whole name with its count — "Notifications, 3 unread". */
  notificationsName?: TranslatedText;
  /** Whether the notification centre the bell opens is open. */
  notificationsOpen?: boolean;
}

interface AppHeaderOwnProps {
  title?: TranslatedText;
  subtitle?: TranslatedText;
  /**
   * The **product** mark. **Omit it when an `AppRail` is showing the mark** — the rail and the
   * header are one shell, and drawing the tile in both puts the logo on screen twice. Use it when
   * there is no rail: a phone, a focused flow, a settings shell.
   */
  brand?: ReactNode;
  /**
   * The **tenant's** identity — a `TenantMark`. The other half of the pair, and a
   * different job: the product mark says which application this is, the tenant mark says whose.
   * Pass it even when `brand` is omitted, which is the desktop case — the rail carries the product
   * mark and the header carries the tenant's, so the top bar is never identity-less.
   */
  tenant?: ReactNode;
  /** The **global** search box — one box, in the shell. A list filter is not this. */
  search?: ReactNode;
  actions?: ReactNode;
  /**
   * **Work the person walked away from** — a `JobTray`. It lives in the shell because that is the
   * only layer that outlives the screen which started it. Rendered **before** the bell:
   * the bell says something happened while you were elsewhere, the tray says something is still
   * happening while you are elsewhere.
   */
  jobs?: ReactNode;
  /** Unread count for the bell. Read from the record. */
  notifications?: number | boolean;
  avatar?: ReactNode;
  breadcrumb?: ReactNode;
  sticky?: boolean;
}

export type AppHeaderProps = AppHeaderOwnProps & (AppHeaderQuiet | AppHeaderWithBell);

export interface MobileTopBarProps {
  /**
   * The tenant's company name — plain words after the mark, bold, one line, cut by an ellipsis.
   * Not a control: V1 has no company switcher, and a grey chip reads as one.
   */
  company?: string;
  /** The Search button's name, in the reader's language — the bar holds no English of its own. */
  searchLabel: TranslatedText;
  /** The bell's name, in the reader's language. */
  notificationsLabel: TranslatedText;
  /** The bell's whole name with its count — "Notifications, 3 unread" — for a bell with a count. */
  notificationsName?: TranslatedText;
  /** The product mark. Defaults to the 32 `LogoTile`. */
  brand?: ReactNode;
  /** Opens the global search door on the phone. */
  onSearchClick?: () => void;
  /** The `JobTray`, before the bell. */
  jobs?: ReactNode;
  /** Unread count, read from the record. */
  notifications?: number | boolean;
  onNotificationsClick?: () => void;
  /** The 44 avatar. */
  avatar?: ReactNode;
  /** Back button or menu, before the mark. */
  leading?: ReactNode;
  /**
   * A page opened from a list (`m-settings`): its title, after `leading`, in place of
   * the product tile and the company — the bar shows its way back and its title. It wraps rather
   * than cuts, so a longer language keeps every word.
   */
  title?: TranslatedText;
  /**
   * The title's focus handle — where a page lands the keyboard (web) or the screen reader (phone)
   * once a control that left with its press (`Try again`) is gone. Only with `title`.
   */
  titleRef?: Ref<FocusHandle>;
  /** Extra round `ShellAction`s. */
  actions?: ReactNode;
  /**
   * Keep the bar below a centred camera. The device's own inset decides how far: the web half pads
   * `env(safe-area-inset-top)`; on the phone the app's safe area already holds the bar below it, so
   * the native half takes no inset of its own.
   */
  safeTop?: boolean;
  sticky?: boolean;
  /**
   * Content has scrolled under the bar: the small title is there for a screen reader. The band and
   * the title fade by the distance a frame tells through `BarScrollContext`; with none, they fade
   * in once on this flag.
   */
  scrolled?: boolean;
}

export type { ShellGlyphName };

/** The size ladder, after OneOhm's web: 12 · 14 · 16 · 18 · 20 · 24 · 32 (`GLYPH_SIZE`). */
export type ShellGlyphSize = 'xs' | 'dense' | 'sm' | 'nav' | 'md' | 'lg' | 'xl';

export interface ShellGlyphProps {
  name: ShellGlyphName;
  /**
   * `lg` (24) on the pill, `md` (20) in a menu or a field, `nav` (18) on a sidebar row, `sm` (16) in a row act's `Button`,
   * `dense` (14) beside small words (a chip, a badge, a meta line, a checkbox's tick), `xs` (12) in
   * a dot or a tiny mark, `xl` (32) on a full-screen state. The stroke is the same at every size.
   */
  size?: ShellGlyphSize;
  /**
   * `secondary` at rest, `inverse` on the near-black pill, `primary` on a state's mark and in a
   * round shell button, `accent` in a settings row's icon circle (*More*), `danger`
   * on a `Button` whose `tone` is `danger`, so the glyph matches its words, `info` in an info icon
   * circle, `success` on a granted line,
   * `warning` on the billing strip's `Paused` mark. `current` takes the colour of
   * what holds it — the words beside it on the web, `GlyphInkContext` on the phone.
   */
  tone?:
    | 'primary'
    | 'secondary'
    | 'inverse'
    | 'accent'
    | 'info'
    | 'danger'
    | 'success'
    | 'warning'
    | 'current';
  /** A colour its holder already chose (a chip's words, a state's tint); wins over `tone`. */
  ink?: ThemeColor;
  /** The inside of a closed shape: `ink`, its own colour (a preferred star); a colour (a map pin over the tiles). */
  fill?: 'ink' | ThemeColor;
  /**
   * Its spoken name, only when the glyph alone carries a meaning the words around it do not (a
   * chosen chip's tick). Omitted, it is decoration and hidden from assistive tech.
   */
  label?: TranslatedText;
}

export interface AppShellProps {
  /** `<AppRail />`. */
  rail?: ReactNode;
  /** `<AppHeader />`. */
  header?: ReactNode;
  /**
   * The billing strip: pinned between the header and the scrolling content, never in
   * the header (decision 12) and never scrolled away. The slot part draws its own room.
   */
  strip?: ReactNode;
  /**
   * The address in view. A new one opens its page at the top: the web's column is one scroll the
   * pages share, so without it a page opens where the last one was scrolled to. The phone's screens
   * each scroll on their own and start at their top already.
   */
  page?: string;
  children?: ReactNode;
}

/** `badge != null && badge !== false` — the render test, which lets 0 through to CountBadge. */
export function showsBadge(badge: number | boolean | undefined): boolean {
  return badge !== undefined && badge !== false;
}
