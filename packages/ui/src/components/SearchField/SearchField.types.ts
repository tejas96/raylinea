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

/** The one search look, on every list, panel and menu: a field that says what it searches. */
export type SearchFieldProps = SearchFieldOwnProps & (SearchFieldClearing | SearchFieldNotClearing);
