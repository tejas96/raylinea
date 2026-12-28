import type { TranslatedText } from '@raylinea/contracts';
import type { ReactElement, ReactNode } from 'react';
import type { OpenerProps } from '../../shadcn/opener';

export interface MenuItem {
  key?: string;
  label?: TranslatedText;
  icon?: ReactNode;
  /** Right-aligned micro text — a shortcut, a count. **Not a mark**: use `marks`. */
  meta?: string;
  /** Marks the entry carries — "Default", "Read-only". Nodes, rendered through `MarkRow`. */
  marks?: ReactNode | ReactNode[];
  /**
   * Whether this is the set's option in hand, under `selection="single"`: a tick beside it, never
   * colour alone. Leave it out on a row that is an act among the options.
   */
  selected?: boolean;
  /**
   * Danger styling AND a trash glyph, so it isn't carried by colour alone. The menu draws every
   * destructive row last, behind a gap, wherever the caller put it (`menuInSafeOrder`).
   */
  destructive?: boolean;
  disabled?: boolean;
  /**
   * **Why the item is off** — its **second line, under the label**. An item that is off stays in the
   * arrow-key walk, so a keyboard user hears why; a press on it does nothing.
   */
  disabledReason?: TranslatedText;
  onSelect?: () => void;
  /** Renders a gap instead of an item. */
  separator?: boolean;
}

export type MenuAlign = 'start' | 'end';

/** `single`: the list is one set's options, with a tick on the one in hand. */
export type MenuSelection = 'none' | 'single';

export interface MenuProps {
  items: MenuItem[];
  /** Draws the button that opens it, a `Button` or an `IconButton` given `opener`. Without one, three dots. */
  trigger?: (opener: OpenerProps) => ReactElement;
  /** The list's spoken name, and the three dots' — "More actions". */
  label: TranslatedText;
  align?: MenuAlign;
  width?: number;
  selection?: MenuSelection;
  onSelect?: (key: string) => void;
}
