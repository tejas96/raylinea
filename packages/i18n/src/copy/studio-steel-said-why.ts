import type { TranslatedText } from '@raylinea/contracts';
import type { SteelMakerSaid, SteelSaidNote } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { ASK_SAID, READY_SAYS } from './studio-steel-roofs';

type T = Translator['t'];

/**
 * What to do about each line the steel maker says: one plain sentence beside its
 * line on the notes and in the engineer's list. Never strong, safe, enough or passed.
 */

const ASKED = {
  start: /*i18n*/ { id: 'The steel stands on a start value until you set it.' },
  purlinKindWhy: /*i18n*/ {
    id: 'Z or C, angle, channel or wood: each takes its own screw or bolt.',
  },
  ribsWhy: /*i18n*/ { id: 'Until then each foot slides to the nearest crest on site.' },
  lapsWhy: /*i18n*/ { id: 'Never on a lap rib: move the bracket one rib.' },
  railMakerWhy: /*i18n*/ { id: 'Rails on a side over 60° are the rail maker’s to say.' },
  frameWhy: /*i18n*/ {
    id: 'End clamps and their bolts are listed for your panel’s frame height until you set it.',
  },
} as const;

const WHY = {
  failed: /*i18n*/ {
    id: 'Its other rows stand. Change the row in Panels, or an engineer draws it.',
  },
  noFrame: /*i18n*/ { id: 'Pick another frame for it, or an engineer draws it.' },
  spreader: /*i18n*/ {
    id: 'The legs stand on a spreader beam from beam to beam: an engineer draws it.',
  },
  join: /*i18n*/ { id: 'An engineer draws their joins.' },
  cleat: /*i18n*/ { id: 'An engineer draws the purlin to rafter joints.' },
  tilted: /*i18n*/ { id: 'An engineer draws that joint: a cleat angle or a bent plate.' },
  beamsTaken: /*i18n*/ { id: 'Tap a second beam, or type how far apart they stand.' },
  noSize: /*i18n*/ { id: 'No steel stands here until the frame names one, in Your own frames.' },
  noFrameRows: /*i18n*/ {
    id: 'No frame for these rows yet: move them in Panels, or an engineer draws it.',
  },
  anchors: /*i18n*/ { id: 'Check the table: each line end takes one anchor. The frame waits.' },
  closeUp: /*i18n*/ { id: 'The kit joins only panels that touch: close them up in Panels.' },
  overThing: /*i18n*/ { id: 'Keep the head room over it, or step the pergola up there.' },
  headOpen: /*i18n*/ { id: 'Its beams have no size yet: an engineer sizes them.' },
  boltDeep: /*i18n*/ { id: 'A shorter bolt: your engineer decides.' },
  anchorDeep: /*i18n*/ { id: 'A shorter anchor, or blocks in its place: your engineer decides.' },
  barsDeep: /*i18n*/ {
    id: 'Shorter bars, or blocks that are not tied: your engineer decides.',
  },
  anchorEdge: /*i18n*/ {
    id: 'Move the leg in from the edge, or the anchor maker’s own distance: your engineer decides.',
  },
  stubOff: /*i18n*/ {
    id: 'Its line could not move onto the stub. Move the leg onto it and a cap is cast there; else its own foot stands beside it.',
  },
  runLong: /*i18n*/ { id: 'Make shorter rows with a gap between them.' },
  checks: /*i18n*/ { id: 'Your engineer checks it.' },
  noHoles: /*i18n*/ {
    id: 'The purlins stand at the clamp place. Bolt only through holes the panel maker allows.',
  },
  placeAgain: /*i18n*/ { id: 'It is left out: place it again.' },
  endShare: /*i18n*/ { id: 'The ends hang the frame’s share instead.' },
  addPurlin: /*i18n*/ { id: 'Those panels get fewer clamps: add a purlin in the row’s sheet.' },
  purlinsAgain: /*i18n*/ {
    id: 'They stand where the frame puts them: place them again in the row’s sheet.',
  },
  purlinOff: /*i18n*/ { id: 'Move each one under the panels, or delete it.' },
  purlinsTouch: /*i18n*/ { id: 'Move one of them, or delete it.' },
  endsNear: /*i18n*/ { id: 'Each frame needs room for its own end clamps and rails.' },
  joined: /*i18n*/ { id: 'The bar is joined where it may be.' },
  joinedOwn: /*i18n*/ { id: 'Rows that touch stand on the first row’s steel.' },
  carryShort: /*i18n*/ { id: 'The bars are cut at that length, with more joints.' },
  twoSupports: /*i18n*/ {
    id: 'A rail needs two supports at least: move the row in Panels, or use another frame.',
  },
  noSupport: /*i18n*/ { id: 'Move or turn the row in Panels, or use another frame.' },
  sides: /*i18n*/ { id: 'Each side’s rails stop at its own edge.' },
  noRails: /*i18n*/ { id: 'No rails stand on it.' },
  gridWide: /*i18n*/ {
    id: 'Add a support between them, or a rail that spans it: your engineer decides.',
  },
  hangLong: /*i18n*/ {
    id: 'What it carries stands more than a third of the spacing past its last support: add a support near the end.',
  },
  fitRibs: /*i18n*/ { id: 'Fit the rows to the ribs, or use rails.' },
  splits: /*i18n*/ { id: 'The row splits there.' },
  moveRow: /*i18n*/ { id: 'Move the row in Panels.' },
  drawn: /*i18n*/ {
    id: '{count, plural, one {You marked it: no steel is counted for it. Moved in Panels, it asks again.} other {You marked them: no steel is counted for them. Moved in Panels, they ask again.}}',
  },
} as const;

/** What to do about each maker's note. */
const SAY_WHY: Readonly<
  Record<Exclude<SteelMakerSaid['kind'], 'engineer' | 'anchor_deep'>, { id: string }>
> = {
  failed: WHY.failed,
  no_frame: WHY.noFrame,
  beams_along: WHY.spreader,
  beams_apart: WHY.spreader,
  beams_taken: WHY.beamsTaken,
  side_off: READY_SAYS.engineer_draws,
  no_size: WHY.noSize,
  cable_cannot: WHY.noFrameRows,
  cable_anchors: WHY.anchors,
  block_open: WHY.closeUp,
  over_thing: WHY.overThing,
  head_room_open: WHY.headOpen,
  bolt_deep: WHY.boltDeep,
  anchor_edge: WHY.anchorEdge,
  stub_off: WHY.stubOff,
  run_long: WHY.runLong,
  size_from: WHY.checks,
  no_holes: WHY.noHoles,
  line_off: WHY.placeAgain,
  end_no_room: WHY.endShare,
  purlins_short: WHY.addPurlin,
  purlins_old: WHY.purlinsAgain,
  purlin_off: WHY.purlinOff,
  purlins_touch: WHY.purlinsTouch,
  ends_near: WHY.endsNear,
  join_off: WHY.joined,
  joined_own: WHY.joinedOwn,
  carry_short: WHY.carryShort,
  roofer: READY_SAYS.sealed_by_roofer,
  few_supports: WHY.twoSupports,
  no_support: WHY.noSupport,
  crosses: WHY.sides,
  steep_short: WHY.noRails,
  grid_wide: WHY.gridWide,
  hang_long: WHY.hangLong,
  no_rib: WHY.fitRibs,
  cable_crosses: WHY.splits,
  block_margin: WHY.moveRow,
};

/** What a fact asked means meanwhile: no steel until it is said, or what stands on a start. */
function askedWhy(t: T, note: Extract<SteelSaidNote, { kind: 'asked' }>): TranslatedText {
  if (note.bare) return t(ASK_SAID.blocks);
  if (note.fact === 'purlin_kind') return t(ASKED.purlinKindWhy);
  if (note.fact === 'ribs' || note.fact === 'rib_at') return t(ASKED.ribsWhy);
  if (note.fact === 'laps') return t(ASKED.lapsWhy);
  if (note.fact === 'rail_maker') return t(ASKED.railMakerWhy);
  if (note.fact === 'frame_mm') return t(ASKED.frameWhy);
  return t(ASKED.start);
}

/** What the engineer draws: the one joint the line names, else the whole frame. */
function engineerWhy(
  t: T,
  why: Extract<SteelMakerSaid, { kind: 'engineer' }>['why'],
  count: number,
): TranslatedText {
  if (why === 'drawn') return t(WHY.drawn, { count });
  if (why === 'join' || why === 'cleat' || why === 'tilted') return t(WHY[why]);
  return t(READY_SAYS.engineer_draws);
}

/** What to do about a line of the maker's. */
export function saidWhy(t: T, note: SteelSaidNote): TranslatedText {
  if (note.kind === 'asked') return askedWhy(t, note);
  if (note.say.kind === 'engineer') return engineerWhy(t, note.say.why, note.rows.length);
  if (note.say.kind === 'anchor_deep')
    return t(note.say.of === 'bars' ? WHY.barsDeep : WHY.anchorDeep);
  return t(SAY_WHY[note.say.kind]);
}
