import type { LegEnd, SteelJoint } from './steel';
import type { ReadyAsk } from './steel-ready-words';
import type { SteelTap } from './steel-taps';

/**
 * What stands open in the Structure step: one part at its foot. Every part the step
 * will have is named here, so a later screen only adds its own sheet; a part with no screen yet is never
 * opened.
 */

/**
 * A part of the steel a finger picked: the table, its line and end where it stands on one, and its kind
 * by the maker's code (`STEEL_BAR_KINDS`, `STEEL_SPOT_KINDS`). The 3D keeps these for every bar it
 * draws, so a pick and a size read the same part.
 */
export interface SteelPick {
  /** The table, by its place in the maker's answer. */
  readonly row: number;
  /** Its leg line, by its place in the table; `null` for a part on no line. */
  readonly line: number | null;
  readonly end: LegEnd | null;
  readonly mid: number;
  readonly part: 'bar' | 'spot';
  readonly kind: number;
  /**
   * Of several parts of one kind at one place (the purlins of a table, two braces on a line), which,
   * counted from the first the maker made there; absent: the first.
   */
  readonly nth?: number;
}

/** The two sides of a leg's cleat plate a bolt goes through: the leg, or the rafter. */
export const CLEAT_SIDES = ['leg', 'rafter'] as const;
export type CleatSide = (typeof CLEAT_SIDES)[number];

/** A row's own numbers a mark on the steel opens: its legs apart at most, and its ends. */
export const STEEL_ROW_NUMBERS = ['span', 'end'] as const;
export type SteelRowNumber = (typeof STEEL_ROW_NUMBERS)[number];

/**
 * What a sheet that changes a part changes: this part alone, its row, or every row on its frame.
 * It starts on the part tapped and is never remembered, so one tap never changes 64 legs by surprise.
 */
export const PART_SCOPES = ['part', 'row', 'all'] as const;
export type PartScope = (typeof PART_SCOPES)[number];

/**
 * The switch as a sheet shows it: *All* only where it reaches more than the one row — over one row it
 * is *This row* said twice, "All 1 row" — and the choice it stands on, *All* over one row read as
 * that row.
 */
export function partScopesShown(
  scopes: readonly PartScope[],
  on: PartScope,
  rows: number,
): { readonly scopes: readonly PartScope[]; readonly on: PartScope } {
  const shown = rows > 1 ? scopes : scopes.filter((one) => one !== 'all');
  if (shown.includes(on)) return { scopes: shown, on };
  const row = on === 'all' && shown.includes('row');
  return { scopes: shown, on: row ? 'row' : (shown[0] ?? on) };
}

/** The frames a maker's own table makes: a cable frame, an in-roof kit. */
export const STEEL_MAKER_FRAMES = ['cable', 'in_roof'] as const;
export type SteelMakerFrame = (typeof STEEL_MAKER_FRAMES)[number];

/** More's own sheets: the company's frames, and the list an engineer checks. */
export const STEEL_OWN_SHEETS = ['frames', 'engineer'] as const;
export type SteelOwnSheet = (typeof STEEL_OWN_SHEETS)[number];

/** The sheets of a frame chosen: a pergola's posts and rain, rail-less points with no rib. */
export const STEEL_FRAME_SHEETS = ['pergola', 'ribs'] as const;
export type SteelFrameSheet = (typeof STEEL_FRAME_SHEETS)[number];

/** A picked leg's own sheets: its section and its row's height. */
export const LEG_SHEETS = ['shape', 'height'] as const;
export type LegSheet = (typeof LEG_SHEETS)[number];

/** Why a line may not be taken out: it ends its run, or the bay left would pass the longest a bay spans. */
export type LegOutRefused = 'end' | 'too_long';

/** A rule-book line a bay passes: the row's own spacing at most, or the one past which a sag rod is asked. */
export interface LegBayRule {
  readonly rule: 'span' | 'sag_rod';
  readonly ruleM: number;
}

/**
 * What the step says of a leg that may not be taken out: why it stays. A leg taken out that leaves a bay
 * past the rule asks of its change instead, which waits unsaved for the answer.
 */
export interface LegOutSaid {
  readonly kind: 'stays';
  readonly why: LegOutRefused;
}

/** What stands at the foot; with nothing open, the step's bar does (or its one line, while it has no steel). */
export type StructureFoot =
  /** The first offer, and the steel chosen again: the ready frames as pictures, and one yes. */
  | { readonly kind: 'card' }
  /** More: the notes first, then the acts with their names. */
  | { readonly kind: 'more' }
  /** Every note, the most serious first; `from` comes back once it closes. */
  | { readonly kind: 'notes'; readonly from: 'card' | 'more' }
  /** A part picked on the steel: its sheet. */
  | { readonly kind: 'part'; readonly pick: SteelPick }
  /**
   * A picked leg's sheet over its part: its section, or its row's height — a row's own number, so its
   * switch has no *This leg* — the switch's scope, and the steel's kilos as it opened, for the change
   * the sheet made.
   */
  | {
      readonly kind: 'leg';
      readonly sheet: 'shape';
      readonly pick: SteelPick;
      readonly scope: PartScope;
      readonly kgFrom: number | null;
    }
  | {
      readonly kind: 'leg';
      readonly sheet: 'height';
      readonly pick: SteelPick;
      readonly scope: Exclude<PartScope, 'part'>;
      readonly kgFrom: number | null;
    }
  /** Legs to place: a new line, or a copy of the picked leg's (`pick`). */
  | { readonly kind: 'place'; readonly pick: SteelPick | null }
  /** A leg that may not be taken out, and why it stays. */
  | { readonly kind: 'leg_out'; readonly pick: SteelPick; readonly said: LegOutSaid }
  /**
   * A row's own numbers: spacing, ends, purlins, braces, the wind shield; `from` All steel as it was
   * opened from, which comes back once it closes. With rows picked in the list every change goes
   * to each of them.
   */
  | {
      readonly kind: 'row';
      readonly row: number;
      readonly scope: Exclude<PartScope, 'part'>;
      readonly from: AllSteelFoot | null;
    }
  /**
   * The bolts of a joint, and one of them open to change — leg to rafter by its side of the cleat
   * plate (`side`); `from` the picked part they opened over.
   */
  | {
      readonly kind: 'joint';
      readonly pick: SteelPick;
      readonly scope: PartScope;
      readonly bolt: SteelJoint | null;
      readonly side?: CleatSide;
      readonly from: SteelPick | null;
    }
  /** What a leg stands on, bolts and the slab; `from` the picked part it opened over. */
  | {
      readonly kind: 'feet';
      readonly pick: SteelPick;
      readonly scope: PartScope;
      readonly from: SteelPick | null;
    }
  /** All steel, row by row; rows picked there live in the step's state. `from`: opened from More. */
  | { readonly kind: 'rows'; readonly from: 'more' | null }
  /** A floor that falls to its drain, one roof. */
  | { readonly kind: 'slope'; readonly roof: string }
  /** A lightning rod on its own foot: the Panels step's rod, shown and moved here. */
  | { readonly kind: 'rod'; readonly id: string }
  /**
   * A picked rail's supports: apart in the middle and near the edges, from its frame's rail table;
   * `from` All steel as it was opened from, else the rail's pill comes back once it closes.
   */
  | { readonly kind: 'rails'; readonly pick: SteelPick; readonly from: AllSteelFoot | null }
  /** One number of a row, opened by a tap on its mark: the slider, and the small keyboard. */
  | { readonly kind: 'number'; readonly row: number; readonly number: SteelRowNumber }
  | { readonly kind: 'parts' }
  /** The leg plan, a top view on the 3D. */
  | { readonly kind: 'plan' }
  /** How it is built, step by step. */
  | { readonly kind: 'build' }
  /** A walk under the panels. */
  | { readonly kind: 'walk' }
  /** What the customer sees: no kilos, no price, no buttons. */
  | { readonly kind: 'customer' }
  | { readonly kind: 'weather' }
  /** The floor: its fall, drains, joints, thickness and coat; `from` the notes its *Set it* was pressed on. */
  | { readonly kind: 'floor'; readonly from: NotesFoot | null }
  /**
   * A question a line of the card asks before its steel stands true: the line by its key. `from`: the
   * card, or the notes whose *Set it* opened it — what comes back once it closes.
   */
  | {
      readonly kind: 'ask';
      readonly line: string;
      readonly ask: ReadyAsk;
      readonly from: 'card' | NotesFoot | null;
    }
  /** *Add a maker*: a cable frame's or an in-roof kit's table, typed once from its sheet. */
  | { readonly kind: 'maker'; readonly ready: SteelMakerFrame; readonly from: 'card' | null }
  /** A pergola's posts, rain and head room, on the steel chosen. */
  | { readonly kind: 'pergola' }
  /** Rail-less clamp points with no rib in their range, and *Fit to the ribs*. */
  | { readonly kind: 'ribs' }
  /**
   * Taps on the 3D mark a thing of the floor (`SteelTap`) on the roofs `on`; `from`, the sheet it was
   * started from, comes back on *Done*. One kind at a time.
   */
  | {
      readonly kind: 'tap';
      readonly tap: SteelTap;
      /** The roofs tapped on, by id: one at least. */
      readonly on: readonly [string, ...string[]];
      /** The sheet the taps came over; a new kind of tap takes the place of one running, never over it. */
      readonly from: Exclude<StructureFoot, { readonly kind: 'tap' }> | null;
    }
  | { readonly kind: 'walks' }
  /** The company's own frames. */
  | { readonly kind: 'frames' }
  /** The list an engineer checks. */
  | { readonly kind: 'engineer' };

export type StructureFootKind = StructureFoot['kind'];

/** The notes as they stand open: a part their *Set it* opened goes back to them. */
type NotesFoot = Extract<StructureFoot, { readonly kind: 'notes' }>;

/** All steel as it stands open: a row's sheet opened from it goes back to it. */
type AllSteelFoot = Extract<StructureFoot, { readonly kind: 'rows' }>;

/** The picked part a sheet opens over: its pill comes back once the sheet closes; `null` with none. */
export const steelPartUnder = (foot: StructureFoot | null): SteelPick | null =>
  foot?.kind === 'part' ? foot.pick : null;

/** The views of the steel a person opens and leaves: each stands alone at the foot. */
export type SteelViewKind = Extract<
  StructureFootKind,
  'parts' | 'plan' | 'build' | 'walk' | 'customer'
>;

/** The views that hold the 3D as their own: the leg plan, how it is built, the walk, the customer's look. */
const SCENE_VIEWS: readonly StructureFootKind[] = ['plan', 'build', 'walk', 'customer'];

/** A view holds the 3D: a tap there is the view's, and picks no part of the steel. */
export const steelViewHoldsScene = (foot: StructureFoot | null): boolean =>
  foot !== null && SCENE_VIEWS.includes(foot.kind);

/**
 * What stands at the foot once the part on top of it closes: the part that opened it, else nothing.
 * Esc, *Done* and × all close this way, one part at a time, so nothing the person still needs goes
 * with it: a sheet goes back to the picked part it opened over, the part is let go next, then the step
 * is left.
 */
export function structureFootUnder(foot: StructureFoot | null): StructureFoot | null {
  switch (foot?.kind) {
    case 'notes':
      return { kind: foot.from };
    case 'tap':
    case 'row':
    case 'floor':
      return foot.from;
    // One bolt open goes back to its joint's bolts; the joint's list then to the part it opened over.
    case 'joint':
      return foot.bolt === null ? partPicked(foot.from) : { ...foot, bolt: null };
    case 'feet':
      return partPicked(foot.from);
    case 'rows':
      return foot.from === null ? null : { kind: foot.from };
    // A rail's supports opened from All steel go back to it; else to the rail's pill.
    case 'rails':
      return foot.from ?? partPicked(foot.pick);
    // A leg's sheet, a copy waiting to be placed, a leg that stays: back to the part they opened from.
    case 'leg':
    case 'place':
    case 'leg_out':
      return partPicked(foot.pick);
    case 'ask':
      return foot.from === 'card' ? { kind: 'card' } : foot.from;
    case 'maker':
      return foot.from === null ? null : { kind: foot.from };
    default:
      return null;
  }
}

/** A picked part's pill at the foot; `null` with no part. */
const partPicked = (pick: SteelPick | null): StructureFoot | null =>
  pick === null ? null : { kind: 'part', pick };

/** The card stands at the foot, or waits under its notes, a question it asked, or what they opened. */
export function steelCardStands(foot: StructureFoot | null): boolean {
  if (foot?.kind === 'card') return true;
  // Taps started from a question of the card keep the card's offer under them; so does the floor or
  // a question its notes' *Set it* opened.
  if (foot?.kind === 'tap' || foot?.kind === 'floor') return steelCardStands(foot.from);
  if (foot?.kind === 'ask') return foot.from === 'card' || steelCardStands(foot.from);
  const over = foot?.kind === 'notes' || foot?.kind === 'maker';
  return over && foot.from === 'card';
}
