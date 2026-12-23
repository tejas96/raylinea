import type { TranslatedText } from '@raylinea/contracts';
import type {
  ReadyAsk,
  RoofAsked,
  RoofNone,
  SteelFramePart,
  SteelMakerSaid,
  SteelSaidNote,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { listOf } from './list-of';
import { READY_ASK, READY_NONE, READY_OFF, READY_SAYS } from './studio-steel-roofs';

type T = Translator['t'];

/** A note's figures already in the reader's format, by the names its words read. */
export type NoteFigures = Readonly<Record<string, string>>;

/**
 * What the steel maker says of its tables (`T-M05-005`, `E25`), as the notes and the engineer's list
 * say it: the rows it is on, then one line (what to do: `studio-steel-said-why.ts`). A fact asked uses
 * the card's own question. Never strong, safe, enough or passed; mm, kg and MNRE are never translated.
 */

export const SAID_ROWS = {
  named: /*i18n*/ { id: '{count, plural, one {Row {rows}} other {Rows {rows}}}' },
  counted: /*i18n*/ { id: '{count, plural, one {# row} other {# rows}}' },
  at: /*i18n*/ { id: '{rows}: {line}' },
} as const;

/** Past this many rows a line counts them instead of naming each. */
export const ROWS_NAMED_MOST = 4;

const PART = /*i18n*/ {
  id: '{part, select, leg {legs} rafter {rafters} purlin {purlins} brace {braces} other {rails}}',
};

const ASKED = {
  ribAt: /*i18n*/ { id: 'Tap one rib' },
  laps: /*i18n*/ { id: 'Tap one lap' },
  purlinKind: /*i18n*/ { id: 'Purlin kind not known: the fixing is the installer’s' },
  notHere: /*i18n*/ { id: 'This frame does not stand on this roof' },
} as const;

export const SAID_LINE = {
  failed: /*i18n*/ { id: 'the steel could not be made' },
  noFrame: /*i18n*/ { id: 'no frame stands here: {why}' },
  beamsAlong: /*i18n*/ { id: 'the beams below run along the row' },
  beamsApart: /*i18n*/ { id: 'the beams below stand farther apart than a bay' },
  curved: /*i18n*/ { id: 'a curved roof: short rails on crest brackets' },
  vault: /*i18n*/ { id: 'a concrete vault: no sheet holds a short rail' },
  overhang: /*i18n*/ { id: 'the panels hang past the posts farther than the start allows' },
  beams: /*i18n*/ { id: 'the pergola’s beams have no size' },
  drawn: /*i18n*/ { id: 'an engineer draws the frame' },
  join: /*i18n*/ {
    id: 'no smaller tube slides inside the tube bars, so an engineer draws their joins',
  },
  cleat: /*i18n*/ {
    id: 'no angle of your steel holds the purlins by their middle line, so an engineer draws the purlin to rafter joints',
  },
  tilted: /*i18n*/ {
    id: 'the long bars lie at the panels’ tilt, so no flat plate fits the legs: an engineer draws that joint, an angle cleat or a bent plate',
  },
  sideOff: /*i18n*/ { id: 'a side of the roof gets no steel from this frame' },
  noSize: /*i18n*/ { id: 'your frame names no size for the {part}' },
  spacing: /*i18n*/ {
    id: 'the cable lines cannot keep both the anchors’ spacing and the clamp range',
  },
  shortSide: /*i18n*/ {
    id: 'the panels lie sideways and their maker names no clamps on the short side',
  },
  anchors: /*i18n*/ {
    id: '{anchors, plural, one {the maker’s table holds # anchor for {ends} line ends} other {the maker’s table holds # anchors for {ends} line ends}}',
  },
  blockOpen: /*i18n*/ { id: 'the panels are not one closed block' },
  overThing: /*i18n*/ { id: 'the pergola stands {m} over a stair room or a tank' },
  headOpen: /*i18n*/ { id: 'the pergola’s head room is not final' },
  boltDeep: /*i18n*/ { id: 'hanger bolts reach {mm} into the slab, past {most}' },
  anchorDeep: /*i18n*/ { id: 'the feet’s anchors reach {mm} into the slab, past {most}' },
  anchorEdge: /*i18n*/ { id: 'an anchor stands {mm} from the slab’s edge, nearer than {least}' },
  stubOff: /*i18n*/ { id: 'a leg stands beside a column stub, not on it' },
  runLong: /*i18n*/ { id: 'a heat gap is due along the row' },
  sizeFrom: /*i18n*/ { id: 'the {part} take the section of the {from}: your frame names none' },
  noHoles: /*i18n*/ { id: 'the panel names no hole spacing' },
  lineOff: /*i18n*/ { id: 'a line of legs you placed no longer stands under the panels' },
  endNoRoom: /*i18n*/ { id: 'the end you typed, {m}, leaves no room between the ends' },
  purlinsShort: /*i18n*/ { id: 'a tier of panels lies on fewer than two purlins' },
  purlinsOld: /*i18n*/ {
    id: '{tiers, plural, one {the purlins you placed were for {was} tiers; the row now has # tier} other {the purlins you placed were for {was} tiers; the row now has # tiers}}',
  },
  joinOff: /*i18n*/ { id: 'a joint you placed was too near a bar’s end' },
  joinedFrame: /*i18n*/ { id: 'a row joined to it has a frame of its own' },
  joinedHand: /*i18n*/ { id: 'a row joined to it has changes of its own' },
  carryShort: /*i18n*/ { id: 'people carry up {m} at most, less than the shortest piece' },
  roofer: /*i18n*/ { id: 'rails on posts through the cover' },
  fewSupports: /*i18n*/ {
    id: '{n, plural, one {a rail stands on # support} other {a rail stands on # supports}}',
  },
  crosses: /*i18n*/ {
    id: '{edge, select, ridge {no bar crosses the ridge} hip {no bar crosses a hip} valley {no bar crosses the valley} other {no bar crosses an edge of the roof}}',
  },
  steepShort: /*i18n*/ { id: 'the steep part, {m}, is too short for a panel on its side' },
  gridWide: /*i18n*/ { id: 'supports stand {m} apart, more than the rail maker’s spacing' },
  hangLong: /*i18n*/ { id: 'a rail’s end hangs {m} past its last support' },
  noRib: /*i18n*/ {
    id: '{points, plural, one {# clamp point has no rib in the panel’s range: these rows take rails} other {# clamp points have no rib in the panel’s range: these rows take rails}}',
  },
  crossOpening: /*i18n*/ { id: 'a cable line would cross a hatch or a skylight' },
  crossDrain: /*i18n*/ { id: 'a cable line would cross a drain' },
  blockMargin: /*i18n*/ { id: 'the block stands {m} from an edge, nearer than the kit’s margin' },
} as const;

/** Row numbers joined as the reader lists them: "3, 5 and 8". */
export const rowNumbersOf = (t: T, rows: readonly number[]): TranslatedText =>
  listOf(
    t,
    rows.map((n) => assembled(String(n))),
  );

/** Row numbers as one phrase: "Row 3", "Rows 3 and 6", or past four "12 rows". */
export function saidRowsOf(t: T, rows: readonly number[]): TranslatedText {
  if (rows.length > ROWS_NAMED_MOST) return t(SAID_ROWS.counted, { count: rows.length });
  return t(SAID_ROWS.named, { count: rows.length, rows: rowNumbersOf(t, rows) });
}

const partOf = (t: T, part: SteelFramePart) => t(PART, { part });

/** Why no frame stands: the card's own word for that reason. */
function noFrameWhy(t: T, why: RoofNone): TranslatedText {
  switch (why) {
    case 'no_panels':
    case 'asbestos':
      return t(READY_NONE[why].title);
    case 'what_like':
      return t(READY_ASK.like);
    case 'no_board':
      return t(READY_ASK.solid_board);
    case 'not_here':
      return t(ASKED.notHere);
    default:
      return t(READY_OFF[why]);
  }
}

/** A maker's note's one line, before its rows; figures in the reader's format. */
function sayLine(t: T, say: SteelMakerSaid, f: NoteFigures): TranslatedText {
  const m = f.m ?? '';
  switch (say.kind) {
    case 'failed':
      return t(SAID_LINE.failed);
    case 'no_frame':
      return t(SAID_LINE.noFrame, { why: noFrameWhy(t, say.why) });
    case 'beams_along':
      return t(SAID_LINE.beamsAlong);
    case 'beams_apart':
      return t(SAID_LINE.beamsApart);
    case 'engineer':
      return t(
        {
          curved: SAID_LINE.curved,
          vault: SAID_LINE.vault,
          overhang: SAID_LINE.overhang,
          beams: SAID_LINE.beams,
          drawn: SAID_LINE.drawn,
          join: SAID_LINE.join,
          cleat: SAID_LINE.cleat,
          tilted: SAID_LINE.tilted,
        }[say.why],
      );
    case 'side_off':
      return t(SAID_LINE.sideOff);
    case 'no_size':
      return t(SAID_LINE.noSize, { part: partOf(t, say.part) });
    case 'cable_cannot':
      return t(say.why === 'spacing' ? SAID_LINE.spacing : SAID_LINE.shortSide);
    case 'cable_anchors':
      return t(SAID_LINE.anchors, { anchors: say.anchors, ends: say.ends });
    case 'block_open':
      return t(SAID_LINE.blockOpen);
    case 'over_thing':
      return t(SAID_LINE.overThing, { m });
    case 'head_room_open':
      return t(SAID_LINE.headOpen);
    case 'bolt_deep':
      return t(SAID_LINE.boltDeep, { mm: f.mm ?? '', most: f.most ?? '' });
    case 'anchor_deep':
      return t(SAID_LINE.anchorDeep, { mm: f.mm ?? '', most: f.most ?? '' });
    case 'anchor_edge':
      return t(SAID_LINE.anchorEdge, { mm: f.mm ?? '', least: f.least ?? '' });
    default:
      return plainLine(t, say, m);
  }
}

/** The lines of the maker's notes that need no engineer. */
function plainLine(t: T, say: SteelMakerSaid, m: string): TranslatedText {
  switch (say.kind) {
    case 'run_long':
      return t(SAID_LINE.runLong);
    case 'size_from':
      return t(SAID_LINE.sizeFrom, { part: partOf(t, say.part), from: partOf(t, say.from) });
    case 'no_holes':
      return t(SAID_LINE.noHoles);
    case 'line_off':
      return t(SAID_LINE.lineOff);
    case 'end_no_room':
      return t(SAID_LINE.endNoRoom, { m });
    case 'purlins_short':
      return t(SAID_LINE.purlinsShort);
    case 'purlins_old':
      return t(SAID_LINE.purlinsOld, { was: say.was, tiers: say.tiers });
    case 'join_off':
      return t(SAID_LINE.joinOff);
    case 'joined_own':
      return t(say.what === 'frame' ? SAID_LINE.joinedFrame : SAID_LINE.joinedHand);
    case 'carry_short':
      return t(SAID_LINE.carryShort, { m });
    case 'roofer':
      return t(SAID_LINE.roofer);
    case 'few_supports':
      return t(SAID_LINE.fewSupports, { n: say.n });
    case 'crosses':
      return t(SAID_LINE.crosses, { edge: say.edge });
    case 'steep_short':
      return t(SAID_LINE.steepShort, { m });
    case 'grid_wide':
      return t(SAID_LINE.gridWide, { m });
    case 'hang_long':
      return t(SAID_LINE.hangLong, { m });
    case 'no_rib':
      return t(SAID_LINE.noRib, { points: say.points });
    case 'cable_crosses':
      return t(say.why === 'drain' ? SAID_LINE.crossDrain : SAID_LINE.crossOpening);
    case 'block_margin':
      return t(SAID_LINE.blockMargin, { m });
    default:
      return t(SAID_LINE.stubOff);
  }
}

/** A fact asked: the card's own question where it has one. */
function askedLine(t: T, fact: RoofAsked): TranslatedText {
  if (fact === 'rib_at') return t(ASKED.ribAt);
  if (fact === 'laps') return t(ASKED.laps);
  if (fact === 'purlin_kind') return t(ASKED.purlinKind);
  if (fact === 'rail_maker') return t(READY_SAYS.ask_rail_maker);
  return t(READY_ASK[fact satisfies ReadyAsk]);
}

/** A line of the maker's: its rows, then what it says; a fact asked by its question alone. */
export function saidLine(t: T, note: SteelSaidNote, figures: NoteFigures): TranslatedText {
  if (note.kind === 'asked') return askedLine(t, note.fact);
  return t(SAID_ROWS.at, { rows: saidRowsOf(t, note.rows), line: sayLine(t, note.say, figures) });
}
