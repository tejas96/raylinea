import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

/**
 * What a target IS. The DS's own closed vocabulary, spelled the ARIA way.
 *
 * A pressable is always a REAL control, so this list holds only interactive roles: a heading, a
 * list or a progressbar is not something you press, and asking for one here would be asking the
 * primitive to stop being a button. `link` is deliberately absent — navigation is an `<a>`, not a
 * button wearing a link's clothes.
 */
export type PressableRole =
  | 'button'
  | 'checkbox'
  | 'combobox'
  | 'menuitem'
  | 'menuitemcheckbox'
  | 'menuitemradio'
  | 'radio'
  | 'switch'
  | 'tab';

/**
 * What a target's state IS — the five announcements a role needs beyond its name. Each has an exact
 * `aria-*` partner.
 *
 * `disabled` is the top-level `disabled` prop unless it is restated here, and the two mean
 * different things: the prop makes a target INERT, this makes it merely SAY SO. A menu row that is
 * off for a stated reason has to stay reachable, or the sentence explaining it is announced to
 * nobody — that row is `disabled: true` in the state and NOT in the prop.
 */
export interface PressableAccessibilityState {
  /** OFF, BUT STILL REACHABLE — `aria-disabled`.
   *  Defaults to the top-level `disabled` prop; set it alone to announce off without going inert. */
  disabled?: boolean;
  /** THE CHOSEN ONE OF A SET. `aria-selected` on a `tab`; `aria-pressed` on every other role,
   *  because ARIA gives `aria-selected` to no button. */
  selected?: boolean;
  /** TICKED / UNTICKED, and `'mixed'` for a partly-ticked parent. `aria-checked`. */
  checked?: boolean | 'mixed';
  /** THIS TARGET'S OWN ACT IS IN FLIGHT. `aria-busy`. Not a page-level spinner. */
  busy?: boolean;
  /** THE THING THIS TARGET OPENS IS OPEN. `aria-expanded`. */
  expanded?: boolean;
  /** THE PAGE IN VIEW of a set of places — a settings side list's row. `aria-current="page"`. */
  current?: boolean;
}

/**
 * The ink a touch leaves. `bounded` spreads inside the target's own shape, `borderless` past it —
 * for an icon with no ground of its own — and `none` leaves the sink alone, for a target that draws
 * its own pressed look. It is drawn for a touch or a pen, never a mouse, which has hover instead.
 */
export type PressableRipple = 'bounded' | 'borderless' | 'none';

/**
 * How far a press sinks the target: a `control` to `--press-scale` (0.98), a round `icon` control
 * further, to `--press-scale-icon` (0.95) — OneOhm's button and icon button.
 */
export type PressableSink = 'control' | 'icon';

export interface PressableProps {
  children?: ReactNode;
  onPress?: () => void;
  /** Disabled targets stay visible and keep their footprint; they never shrink the target. */
  disabled?: boolean;
  /** Accessible name — required whenever the children are not text (icon-only targets). */
  // biome-ignore lint/plugin/copy-prop-type: composed by the control that holds it, from its TranslatedText words and facts (a sheet's name)
  accessibilityLabel?: string;
  /** What the target does or holds beyond its name — said after it (`aria-description` on the web). */
  accessibilityHint?: TranslatedText;
  /**
   * WHAT THIS TARGET IS. Omitted means `button` — a bare `<button>`.
   *
   * A component that needs different semantics passes them HERE. It does not reach past the
   * primitive for a bare element: the 44px floor and the focus ring are the reason this
   * file exists, and no role turns either of them off.
   */
  accessibilityRole?: PressableRole;
  /**
   * WHAT THIS TARGET'S STATE IS. Announced alongside the name, so "which one is on" is never left
   * to a tint — the defect. It maps to `aria-*`, with the top-level
   * `disabled` merged in.
   */
  accessibilityState?: PressableAccessibilityState;
  /** The ink a touch leaves (`PressableRipple`). Default `bounded`. */
  ripple?: PressableRipple;
  /** How far a press sinks it (`PressableSink`). Default `control`. */
  sink?: PressableSink;
  /**
   * One option of a radio group: the group is ONE tab stop — the chosen option, else the first —
   * and the arrows move between its options (WAI-ARIA radio group).
   */
  focusGroup?: PressableFocusGroup;
}

export interface PressableFocusGroup {
  /** The group's one tab stop: the chosen option, else the first. */
  readonly tabbable: boolean;
  /** A key pressed on this option; `true` when the group used it, so the browser does not. */
  readonly onKey: (key: string) => boolean;
}
