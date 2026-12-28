import type { TranslatedText } from '@raylinea/contracts';
import type { Ref } from 'react';
import type { FocusHandle } from '../../primitives/FocusAfter';

interface SearchFieldOwnProps {
  value?: string;
  onChange?: (value: string) => void;
  /** The words in the empty field, and its spoken name when there is no `ariaLabel`. Required. */
  placeholder: TranslatedText;
  disabled?: boolean;
  ariaLabel?: TranslatedText;
  /**
   * The field takes the keyboard as it appears — a screen whose one job is the search.
   */
  autoFocus?: boolean;
  /**
   * A focus handle for the caller, which sends focus here after the thing it acted on leaves (a
   * row removed, a list cleared): it focuses the input.
   */
  ref?: Ref<FocusHandle>;
}

/** A clear button once there's a value. */
interface SearchFieldClearing {
  /** Shows a clear button once there's a value. */
  onClear?: () => void;
  /**
   * The clear button's spoken name ("Clear search"). Required with `onClear`: the button carries
   * no words, so this is all a screen reader hears.
   */
  clearLabel: TranslatedText;
}

/** No clear button. */
interface SearchFieldNotClearing {
  onClear?: undefined;
  clearLabel?: undefined;
}

/** The search field alone. */
interface SearchFieldAloneProps extends SearchFieldOwnProps {
  onFilterClick?: undefined;
  filterCount?: undefined;
  filterLabel?: undefined;
  filterActiveLabel?: undefined;
}

/** The search field with the filter button beside it. */
interface SearchFieldWithFilterProps extends SearchFieldOwnProps {
  /** Draws the filter button beside the field; opens the filter sheet. */
  onFilterClick: () => void;
  /** Active filter count on the button — feed `FilterSet.countActive`. */
  filterCount?: number;
  /**
   * Accessible name of the filter button. Required with `onFilterClick`: the button carries no
   * words, so this is all a screen reader hears, and the caller passes it from `@raylinea/i18n`.
   */
  filterLabel: TranslatedText;
  /**
   * The circle's whole spoken name while `filterCount` is above zero — *Filters, 3 active* — the
   * `activeLabel` `FiltersButton` takes.
   */
  filterActiveLabel: (count: number) => TranslatedText;
}

/**
 * The one search look (direction A): a field as tall as every other, magnifier left, tertiary placeholder, the accent
 * ring on focus — in a page's list, a sheet and the sidebar alike, so no screen draws its own. Pass
 * `onFilterClick` with its `filterLabel` for the filter button beside it.
 */
export type SearchFieldProps = (SearchFieldAloneProps | SearchFieldWithFilterProps) &
  (SearchFieldClearing | SearchFieldNotClearing);
