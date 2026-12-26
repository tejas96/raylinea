import type { PanelWant, RoofChoice } from './panel-card';

/** The ways past the end of the slider (S2 to S4), the free ones first. */
export const MORE_ROOMS = [
  /** The sides traced from a photo measured: their spare comes back. */
  'measure',
  /** Places with less of their sun than the market takes. */
  'shady',
  /** Rows on tall frames over the things people reach from below. */
  'over',
  /** A lower roof's panels lifted out of the shade of the wall beside it. */
  'level',
] as const;
export type MoreRoom = (typeof MORE_ROOMS)[number];

/** The card that offers a layout, as a person has it now; nothing of it is saved until its yes. */
export interface PanelCardState {
  /** The one roof it lays, from that roof's own *Place*; `null`: every roof of the design. */
  readonly on: string | null;
  /** The ways to make more room stand in the pictures' place. */
  readonly page: 'offer' | 'more';
  /** Every line of the page stands there in their place; *Back* leads to the page again. */
  readonly lines: boolean;
  /** It changes rows that stand: their layout, or the panel they are of; `null`: it lays the first ones. */
  readonly changes: 'layout' | 'panel' | null;
  /** The rows a person changed stay, and the new ones go round them. */
  readonly keep: boolean;
  /** The way to make more room that is looked at; `null`: the first one. */
  readonly more: MoreRoom | null;
  /** How many panels; `null` until the first layout says what the need comes to. */
  readonly want: PanelWant | null;
  /** How many is typed, in two boxes, in the slider's place. */
  readonly typing: boolean;
  /** What was chosen for each roof on this card, by the roof's id. */
  readonly choices: Readonly<Record<string, RoofChoice>>;
}

export const PANEL_CARD_START: PanelCardState = {
  on: null,
  page: 'offer',
  lines: false,
  changes: null,
  keep: true,
  more: null,
  want: null,
  typing: false,
  choices: {},
};
