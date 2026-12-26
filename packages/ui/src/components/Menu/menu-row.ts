import type { MenuItem } from './Menu.types';
import { hasReason } from './menu-walk';

export interface MenuRowShape {
  /** `disabled` in the DS sense — the caller said so. */
  disabled: boolean;
  destructive: boolean;
  /**
   * True when the item is off AND says why. Such a row is `aria-disabled` and STAYS FOCUSABLE,
   * because a skipped item is one whose reason a keyboard user can never hear; selection still
   * refuses it. An item off with no reason keeps the native `disabled` attribute.
   */
  stated: boolean;
  /**
   * Off with NO reason — the only row that leaves the walk, out of the tab order and not
   * pressable. One with a stated reason keeps its place, or the sentence explaining it is announced
   * to nobody.
   */
  inert: boolean;
  /** Whether the switcher's tick column and checked state apply to this row. */
  checked: boolean;
}

/** One place that reads a `MenuItem`'s flags. */
export function menuRowShape(item: MenuItem, radio: boolean): MenuRowShape {
  const disabled = item.disabled === true;
  const stated = disabled && hasReason(item);
  return {
    disabled,
    destructive: item.destructive === true,
    stated,
    inert: disabled && !stated,
    checked: radio && item.selected === true,
  };
}

/** A flag reaches the stylesheet as a STRING — `[data-x="true"]` is what Menu.css matches on. */
export type BoolAttr = 'true' | 'false';

export interface MenuRowAttrs {
  /** The roving walk's current row. A disabled row never takes the tint, only the position. */
  'data-active': BoolAttr;
  'data-destructive': BoolAttr;
  'data-disabled': BoolAttr;
  /** A stated reason makes the row two lines, so it tops-aligns and takes its own padding. */
  'data-reason': BoolAttr;
}

/**
 * The `data-*` vocabulary a row publishes to Menu.css, in ONE declaration — markup and stylesheet
 * read the same list, so a state cannot be styled that the row never sets.
 */
export function menuRowAttrs(shape: MenuRowShape, active: boolean, twoLine: boolean): MenuRowAttrs {
  return {
    'data-active': active && !shape.disabled ? 'true' : 'false',
    'data-destructive': shape.destructive ? 'true' : 'false',
    'data-disabled': shape.disabled ? 'true' : 'false',
    'data-reason': twoLine ? 'true' : 'false',
  };
}
