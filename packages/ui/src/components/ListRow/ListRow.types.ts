import type { ReactNode } from 'react';
import type { ThemeColor } from '../../primitives/Color/colors';
import type { NamedGapInput } from '../NamedGap';
import type { PendingActionSpec } from '../PendingAction';
import type { ProvenanceProps, ProvenanceTierSpec } from '../Provenance';
import type { ValueSourceLevel, ValueSourceSpec } from '../ValueSource';

export interface ListRowProps {
  /** icon node rendered inside a circular IconCircle — or the tile `iconShape` names */
  icon?: ReactNode;
  /**
   * `circle` (default) the tinted `IconCircle`; `tile` a soft accent pane lit from its top edge — a
   * settings row's mark, never a control. The tile takes the icon as it is, in its own ink.
   */
  iconShape?: 'circle' | 'tile';
  /** A DS colour token reference — the web half takes `var(--…)`, the native half a theme value. */
  iconColor?: ThemeColor;
  /** use instead of icon for an avatar leading element */
  avatar?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /**
   * The subtitle wraps whole instead of cutting to one line — for a line that must never sit
   * behind a tap: what paused and until when. Default `false`.
   */
  subtitleWrap?: boolean;
  /** The subtitle's ink when it carries a state — the meter's warning, pause or overage. */
  subtitleTone?: 'warning' | 'danger' | 'info';
  /**
   * **The subtitle's value is absent, and this names what is missing** — "no city yet".
   * Rendered by `NamedGap` in the subtitle's place, and it **replaces** the subtitle rather than
   * joining it: there is one value, and it is absent. Never a blank line, never a dash.
   */
  gap?: NamedGapInput;
  /** Marks this row carries — nodes, rendered through `MarkRow`, under the subtitle. */
  marks?: ReactNode | ReactNode[];
  /**
   * Which layer supplied this row's value — `ValueSource`. Sits above the
   * provenance line. Mutually exclusive with an override: an overridden value speaks through
   * `FieldOverride`.
   */
  attribution?: ReactNode | ValueSourceLevel | ValueSourceSpec;
  /**
   * The provenance tier for a figure in this row. **The slot is the third line
   * of the text column, under the subtitle** — the row's number usually sits in `trailing`, and a
   * tier wedged in there competes with the action. Never fold it into `subtitle`.
   */
  provenance?: ProvenanceProps | ProvenanceTierSpec;
  /**
   * **An act on this row is in flight** — rendered by `PendingAction` as the
   * row's last line, under everything the row says about its values. It never dims the row and
   * never disables `trailing`: a pending row is visibly pending **and still operable**. A failure
   * comes back as `{state: "returned", reason}` and the row is already back to what it was.
   */
  pending?: PendingActionSpec | ReactNode;
  /** trailing action / chevron / chip */
  trailing?: ReactNode;
  density?: 'expressive' | 'functional';
  /**
   * Makes the row the target: a button on both halves — on the web with a tab stop, Enter and
   * Space — so its `trailing` holds no control, only a mark such as a chevron. The DS declares
   * `(e: React.MouseEvent) => void`; the shared contract carries no DOM event, so the platform
   * halves call it with nothing.
   */
  onClick?: () => void;
}
