import {
  CARD_FRAMES,
  type CardFrame,
  type SteelNoteAnswer,
  type SteelStepState,
  type StructureFoot,
  type StudioDocument,
  type StudioSteel,
  steelCardStands,
  steelNoteKeyOf,
  steelNoteSetOf,
} from '@raylinea/domain';
import { PICKED, STANDING, type SteelKey } from './steel-card-keys';
import { type CardGiven, steelCardOf } from './steel-card-of';
import { cardSizedOf } from './steel-card-tiles';
import type { SteelStormSaid } from './steel-roofs-view';
import type { SteelFootHeld, SteelNotesShown, SteelSaid, SteelScreen } from './steel-screen-view';
import { panelsIn, steelBarOf } from './steel-shown';
import { type StepSteels, steelChosen } from './use-steel-made';

/**
 * What stands in the Structure step now: the card or the bar, the one line said while
 * there is no steel to show. Pure: the hook gives it the state and the answers.
 */

/** Whether the card shows: chosen again over the steel, or by itself while there is none. */
export function steelCardShown(facts: {
  readonly here: boolean;
  readonly editable: boolean;
  readonly document: StudioDocument | null;
  readonly state: SteelStepState;
}): boolean {
  const { document, state } = facts;
  if (!facts.here || !facts.editable || (document?.panels?.rows.length ?? 0) === 0) return false;
  if (state.foot !== null) return steelCardStands(state.foot);
  return !steelChosen(document) && !state.declined;
}

export interface SteelNow {
  /** The steel the step waits for first: the card's picks together, or the design's own. */
  readonly primaryIn: boolean;
  /**
   * The card may stand: its picks are in, the steel drawn before stands while a newer ask is made, or
   * its roofs take no steel yet (asbestos, a question not answered), so there is nothing to wait for.
   */
  readonly cardIn: boolean;
  readonly failed: boolean;
  /** Asked, and not in yet. */
  readonly waiting: boolean;
}

/**
 * The card's own steel failed, and so did every other steel on it: no frame is left that could be
 * picked instead. Only then does the failure stand in the card's place; else the card stays, the failed
 * frame says so and the yes waits with *Try again*.
 */
function cardStuck({ offers, answers, coming }: StepSteels): boolean {
  if (offers === null || offers.size === 0) return false;
  const own: SteelKey[] = answers.has(STANDING) || coming.has(STANDING) ? [STANDING] : [];
  return [...offers.keys(), ...own].every((key) => answers.get(key) === 'failed');
}

/**
 * How the first steel stands: the card's picks together, or the design's own. While a newer ask of the
 * card is made — its legs apart changed, a frame picked — the steel drawn before stands, so the card
 * keeps its place until the new numbers come, never going blank or making the camera move; its figures
 * say they are worked out meanwhile.
 */
export function steelNowOf(steels: StepSteels, cardShown: boolean): SteelNow {
  const primary = cardShown ? (steels.offers?.has(PICKED) === true ? PICKED : null) : STANDING;
  const got = primary === null ? undefined : steels.answers.get(primary);
  const primaryIn = primary !== null && !steels.coming.has(primary) && got !== undefined;
  const before = primary === null ? undefined : steels.drawn.get(primary);
  const standing = !primaryIn && before !== undefined && before !== 'failed';
  return {
    primaryIn,
    cardIn: primaryIn || standing || (steels.offers !== null && primary === null),
    failed: cardShown ? cardStuck(steels) : primaryIn && got === 'failed',
    waiting: steels.asking && primary !== null && !primaryIn,
  };
}

/** What the step says while it has no steel to show: no panels, the maker failing or slow, or ×. */
export function steelSaidOf(facts: {
  readonly here: boolean;
  readonly document: StudioDocument | null;
  readonly declined: boolean;
  readonly cardShown: boolean;
  readonly now: SteelNow;
  readonly making: boolean;
}): SteelSaid | null {
  const { document, now } = facts;
  if (!facts.here || document === null) return null;
  if ((document.panels?.rows.length ?? 0) === 0) return { kind: 'no_panels' };
  // With steel chosen the failure stays said: the steel is in the design, and going on without it is
  // no way out. Before any is chosen, *Go on without* puts it aside.
  const chosen = steelChosen(document);
  if (now.failed && (chosen || !facts.declined))
    return { kind: 'failed', chosen, card: facts.cardShown };
  if (facts.cardShown && !now.cardIn) return facts.making ? { kind: 'making' } : null;
  if (steelChosen(document) || facts.cardShown) return null;
  return { kind: 'none', panels: panelsIn(document) };
}

/** What the holder of the foot reads of the step's screen. */
type HeldFrom = Pick<
  SteelScreen,
  | 'here'
  | 'foot'
  | 'card'
  | 'notes'
  | 'said'
  | 'number'
  | 'weather'
  | 'frames'
  | 'engineer'
  | 'legs'
  | 'hand'
  | 'roofs'
  | 'walks'
  | 'follow'
>;

/** A part that holds the foot when its view is there; `null` while it is not. */
const heldIf = (shown: boolean, held: SteelFootHeld): SteelFootHeld | null => (shown ? held : null);

/**
 * Whether a note is answered here: only the design's own steel is cut, moved apart or slid onto its ribs. A steel on
 * offer has no rows of it to change yet.
 */
function answeredNow(
  set: SteelNoteAnswer | null,
  from: Extract<StructureFoot, { kind: 'notes' }>['from'],
  { cuts, apartOff }: Pick<SteelScreen['hand'], 'cuts' | 'apartOff'>,
): boolean {
  if (set === 'split') return cuts;
  if (set === 'apart') return apartOff !== null;
  return set !== 'ribs' || from !== 'card';
}

/** What an open part holds, by the foot's kind: every kind is named, so a new one cannot be missed. */
function openHeld(screen: HeldFrom, foot: StructureFoot): SteelFootHeld | null {
  const { card, notes, number, weather, frames, engineer, legs, hand, roofs } = screen;
  switch (foot.kind) {
    case 'card':
      return card === null ? null : { kind: 'card', card };
    case 'more':
      return { kind: 'more' };
    case 'notes':
      return notes === null
        ? null
        : {
            kind: 'notes',
            notes: notes.notes,
            keys: notes.notes.map(steelNoteKeyOf),
            sets: notes.notes
              .map(steelNoteSetOf)
              .map((set) => (answeredNow(set, foot.from, hand) ? set : null)),
            coming: notes.coming,
            storm: notes.storm,
          };
    // A picked part's pill stands in the bar's own place: it holds no foot.
    case 'part':
      return null;
    case 'leg':
      return heldIf(legs.shape !== null || legs.height !== null, { kind: 'legs' });
    case 'place':
      return heldIf(legs.placing !== null, { kind: 'legs' });
    case 'leg_out':
      return { kind: 'legs' };
    case 'row':
      return heldIf(hand.row !== null, { kind: 'hand' });
    case 'joint':
      return heldIf(hand.joint !== null, { kind: 'hand' });
    case 'feet':
      return heldIf(hand.feet !== null, { kind: 'hand' });
    case 'rows':
      return heldIf(hand.rows !== null, { kind: 'hand' });
    case 'slope':
      return heldIf(hand.slope !== null, { kind: 'hand' });
    case 'rod':
      return heldIf(hand.acts?.kind === 'rod', { kind: 'hand' });
    case 'rails':
      return heldIf(hand.rails !== null, { kind: 'hand' });
    case 'number':
      return number === null ? null : { kind: 'number', number };
    case 'parts':
    case 'plan':
    case 'build':
    case 'walk':
      return { kind: 'view' };
    case 'weather':
      return weather === null ? null : { kind: 'weather', weather };
    case 'ask':
      return heldIf(roofs.ask !== null, { kind: 'roofs' });
    case 'maker':
      return heldIf(roofs.maker !== null, { kind: 'roofs' });
    case 'floor':
      return heldIf(roofs.floor !== null, { kind: 'roofs' });
    case 'pergola':
      return heldIf(roofs.pergola !== null, { kind: 'roofs' });
    case 'ribs':
      return heldIf(roofs.ribs !== null, { kind: 'roofs' });
    case 'tap':
      return heldIf(roofs.tap !== null, { kind: 'roofs' });
    case 'walks':
      return heldIf(screen.walks.open !== null, { kind: 'walks' });
    case 'frames':
      return frames === null ? null : { kind: 'frames', frames };
    case 'engineer':
      return engineer === null ? null : { kind: 'engineer', engineer };
  }
}

/**
 * What holds the step's foot now: the part opened over it, else what stands there by itself — a slab
 * joint's split or legs that met a thing, the first walkway offer, the card alone, the maker's failure,
 * then on a phone the note of what changed while away and a rail the rule asks. `null`: the bar. Every
 * steel of the card failing holds the foot in the card's place, so the foot is never blank.
 */
export function steelFootHeldOf(screen: HeldFrom): SteelFootHeld | null {
  const { foot, card, said, walks } = screen;
  if (!screen.here) return null;
  // Over the card or a question it opened, the failure stands in their place only once no frame on
  // the card is left to pick: before that the card stays, its failed frame says so, and the yes waits.
  if (steelCardStands(foot) && said?.kind === 'failed') return { kind: 'failed' };
  if (foot !== null) return openHeld(screen, foot);
  if (screen.hand.split !== null || screen.roofs.feet !== null) {
    return screen.hand.split !== null ? { kind: 'hand' } : { kind: 'roofs' };
  }
  if (walks.open !== null) return { kind: 'walks' };
  if (card !== null) return { kind: 'card', card };
  if (said?.kind === 'failed') return { kind: 'failed' };
  if (screen.follow.note !== null) return { kind: 'away' };
  return walks.line === null ? null : { kind: 'walk_line' };
}

/** What the card and the bar are worked out from. */
export interface StepShown {
  /** The card's first steel is in: before it the foot stays quiet, then says it is making. */
  readonly firstIn: boolean;
  readonly document: StudioDocument | null;
  readonly steels: StepSteels;
  readonly said: SteelSaid | null;
  readonly cardShown: boolean;
}

/** The card, once nothing else is said in its place. */
export function cardOf({ document, steels, said, cardShown, firstIn }: StepShown, card: CardGiven) {
  const { offers, tiles, answers, coming, before } = steels;
  if (!cardShown || !firstIn || said !== null || offers === null || document === null) return null;
  const failed = new Set([...answers].flatMap(([key, got]) => (got === 'failed' ? [key] : [])));
  const { lines, open } = card;
  const line = lines.length === 1 ? null : (lines.find(({ key }) => key === open) ?? null);
  const sized = cardSizedOf(offers, document, card.steelFacts, line);
  const figures = tiles;
  return steelCardOf({ ...card, ...sized, document, offers, figures, failed, coming, before });
}

/**
 * The bar at rest: the steel there is, with nothing over it. Just after the yes the answer of the picks
 * it was chosen as stands in, quiet, until the design's own steel is made.
 */
export function barOf({ document, steels, said, cardShown }: StepShown) {
  const steel = document?.steel;
  if (document === null || steel === undefined || !steelChosen(document)) return null;
  if (said !== null || cardShown) return null;
  return steelBarOf(document, steel, steels.own, steels.coming.has(STANDING));
}

/**
 * The foot's notes: of the card's picks, or of the design's own steel. While that steel is made again
 * the notes it had stand, marked `coming`, until its new ones are in — never none for want of them.
 */
export function notesShownOf(
  foot: StructureFoot | null,
  steels: StepSteels,
  storm: SteelStormSaid | null,
): SteelNotesShown | null {
  if (foot?.kind !== 'notes') return null;
  const key = foot.from === 'card' ? PICKED : STANDING;
  const figures =
    key === PICKED ? (steels.tiles.get(PICKED) ?? steels.before.get(PICKED)) : steels.own;
  const notes = figures?.notes ?? [];
  const blocks = notes.some(({ kind }) => kind === 'blocks');
  return { notes, coming: steels.coming.has(key), storm: blocks ? storm : null };
}

/** The card's frame a design's steel was chosen as: the frame most of its first rows stand on. */
export function cardFrameOf(steel: StudioSteel): CardFrame | null {
  const ready = steel.frames[0]?.ready;
  return CARD_FRAMES.find((kind) => kind === ready) ?? null;
}

/** The frame a design's steel was chosen as; `null` with none chosen. */
export const chosenOf = (document: StudioDocument | null, steel: StudioSteel | null) =>
  steel === null || !steelChosen(document) ? null : cardFrameOf(steel);
