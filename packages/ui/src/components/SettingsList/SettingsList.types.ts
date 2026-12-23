import type { TranslatedText } from '@raylinea/contracts';
import type { SettingsListGroup, SettingsRow, WorkDestination } from '@raylinea/domain';

/** The signed-in person, as the first tile draws them: the name over their own settings row. */
export interface SettingsListPerson {
  name: string;
  /** A picture when the account holds one; initials otherwise. */
  picture?: string;
}

/** A work list the pill has no slot for, as More offers it: the list and its name. */
export interface SettingsWorkList {
  key: WorkDestination;
  name: TranslatedText;
}

/**
 * The settings list behind `More` (*More: the settings list*): the page's large
 * title and its line; the person's hero tile — the avatar in a brand ring over the bloom, the name,
 * and their own settings row, one control; then each other group as an overline over ONE glass tile
 * holding its rows, each row an icon chip, the name with what it is for, and a chevron. One column on
 * a phone; from a wide container the groups stand two by two under the person's tile. Which rows a person sees is domain's (`settingsRowsFor`, as
 * `SettingsListView`); every word is i18n's; this draws, one column in page order.
 */
export interface SettingsListProps {
  title: TranslatedText;
  /** The line under the large title: what the page holds. */
  summary?: TranslatedText;
  /**
   * What each row is for, under its name (`settingsWords(t).hints`), so a first-time owner knows
   * where to go without opening each row. Absent, a row shows its name alone.
   */
  hints?: Readonly<Record<SettingsRow, TranslatedText>>;
  person: SettingsListPerson;
  groups: readonly SettingsListGroup<TranslatedText>[];
  /** A row pressed: the app routes to its screen. */
  onOpen: (row: SettingsRow) => void;
  /**
   * The work lists the pill has no slot for (`moreWorkLists`), drawn first, as one tile of rows in
   * the settings rows' own pattern, each marked with its pill glyph; absent or empty, nothing is
   * drawn. The `side` form never draws them: beside a settings page the sidebar holds the lists.
   */
  workLists?: {
    readonly items: readonly SettingsWorkList[];
    readonly onOpen: (list: WorkDestination) => void;
  };
  /**
   * `page` (default) is the list behind `More`. `side` is the same list as the 248 px column a
   * settings page draws beside its content at the shell's desktop width — the title as an overline,
   * the person's row first, each group an overline over its rows, no tile and no person's tile —
   * so the person moves between settings pages without a way back (*More: the
   * settings list*).
   */
  form?: 'page' | 'side';
  /** The settings page in view, marked in the `side` form. */
  current?: SettingsRow;
}
