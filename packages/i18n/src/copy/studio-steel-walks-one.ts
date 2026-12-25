import type { TranslatedText } from '@raylinea/contracts';
import {
  STEEL_KG_M2,
  STEEL_WALK_WIDTH_M,
  type WalkFix,
  type WalkKindName,
  type WalkMadeName,
  type WalkMisfit,
  type WalkWhere,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { studioSteelWalkShapeWords } from './studio-steel-walk-shape';

type T = Translator['t'];

/**
 * One walkway's choices: its kind, what it is made of, its width and height, each edge,
 * its way up, what holds it, its faults, and its path pulled by hand. A walkway's rail is a hand rail,
 * never the rail panels stand on. Never a word that says safe, strong or enough.
 */

const KIND: Readonly<Record<WalkKindName, { id: string }>> = {
  path: /*i18n*/ { id: 'On the floor' },
  pavers: /*i18n*/ { id: 'Pavers' },
  sheet: /*i18n*/ { id: 'On the sheet' },
  seam: /*i18n*/ { id: 'On the seams' },
  hook: /*i18n*/ { id: 'On hook bolts' },
  staging: /*i18n*/ { id: 'Staging' },
  steps: /*i18n*/ { id: 'Roof steps' },
  pads: /*i18n*/ { id: 'Pads' },
  raised: /*i18n*/ { id: 'Raised grating' },
  under: /*i18n*/ { id: 'Inspection, under the frame' },
};

/** A path on the floor, named by what is built on it. */
const SAID = {
  path: /*i18n*/ { id: 'Free path' },
  path_rails: /*i18n*/ { id: 'Path with hand rails' },
  path_lifeline: /*i18n*/ { id: 'Path with a lifeline' },
} as const;

const MISFIT: Readonly<Record<WalkMisfit, { id: string }>> = {
  floor: /*i18n*/ { id: 'Needs a concrete floor' },
  trapezoidal: /*i18n*/ { id: 'Needs a trapezoidal sheet' },
  seam: /*i18n*/ { id: 'Needs a standing seam roof' },
  corrugated: /*i18n*/ { id: 'Needs corrugated sheet or fibre cement' },
  fragile: /*i18n*/ { id: 'This roof breaks under a foot: a staging only' },
  no_fragile: /*i18n*/ { id: 'Only where a sheet or a skylight is fragile' },
  tiles: /*i18n*/ { id: 'Needs tiles or shingle' },
  cover: /*i18n*/ { id: 'Needs a waterproof cover' },
  tall: /*i18n*/ { id: 'Only under tall frames' },
  very_tall: /*i18n*/ { id: 'Needs {need} under the panels' },
};

const MADE: Readonly<Record<WalkMadeName, { id: string }>> = {
  frp: /*i18n*/ { id: 'FRP' },
  aluminium: /*i18n*/ { id: 'Aluminium' },
  gi: /*i18n*/ { id: 'GI steel' },
  rubber: /*i18n*/ { id: 'Rubber' },
  concrete: /*i18n*/ { id: 'Concrete' },
};

const FIX: Readonly<Record<WalkFix, { id: string }>> = {
  none: /*i18n*/ { id: 'No fixing' },
  loose: /*i18n*/ { id: 'Laid loose' },
  welded: /*i18n*/ { id: 'Welded, taped or bonded' },
  crest: /*i18n*/ { id: 'Short rails on the crests' },
  clamp: /*i18n*/ { id: 'Seam clamps' },
  hookbolt: /*i18n*/ { id: 'Hook bolts' },
  battens: /*i18n*/ { id: 'Screwed to the battens' },
  rafters: /*i18n*/ { id: 'Brackets to the rafters' },
  legs: /*i18n*/ { id: 'Brackets on the legs' },
  posts: /*i18n*/ { id: 'Own posts' },
  hangers: /*i18n*/ { id: 'Hangers' },
};

/** What a walkway of each kind is, in one line, as the offer says it. */
const WHAT: Readonly<Record<WalkKindName, { id: string }>> = {
  path: /*i18n*/ { id: 'A free path: nothing to build' },
  pavers: /*i18n*/ { id: 'Pavers laid loose on the floor' },
  sheet: /*i18n*/ { id: '{made} grating on short rails across two crests, sealed screws' },
  seam: /*i18n*/ { id: '{made} grating on seam clamps, no hole' },
  hook: /*i18n*/ { id: '{made} grating on hook bolts round the purlins' },
  staging: /*i18n*/ { id: '{made} staging over the purlins, rails on both sides' },
  steps: /*i18n*/ { id: 'Roof steps screwed to the battens' },
  pads: /*i18n*/ { id: 'Welded by the roofer on TPO or PVC, taped on EPDM' },
  raised: /*i18n*/ { id: '{made} grating {width} wide, {height} up, on brackets from the legs' },
  under: /*i18n*/ { id: '{made} grating on hangers under the rafters, for looking, not cleaning' },
};

const ONE = {
  title: /*i18n*/ { id: 'Walkway {n}' },
  where: /*i18n*/ { id: '{kind}, by row {row}' },
  whereTwo: /*i18n*/ { id: '{kind}, between rows {a} and {b}' },
  whereDoor: /*i18n*/ { id: '{kind}, from the roof door' },
  whereUp: /*i18n*/ { id: '{kind}, from the way up' },
  whereFront: /*i18n*/ { id: '{kind}, in front of row {row}' },
  whereBehind: /*i18n*/ { id: '{kind}, behind row {row}' },
  whereRidge: /*i18n*/ { id: '{kind}, along the ridge' },
  whereBeside: /*i18n*/ { id: '{kind}, down beside the rows' },
  kind: /*i18n*/ { id: 'Kind' },
  otherKinds: /*i18n*/ { id: 'Other kinds' },
  made: /*i18n*/ { id: 'Made of' },
  own: /*i18n*/ { id: 'Your own' },
  ownName: /*i18n*/ { id: 'Its name' },
  ownKg: /*i18n*/ { id: 'Kilos a square metre' },
  ownWidth: /*i18n*/ { id: 'Its width, m' },
  ownUse: /*i18n*/ { id: 'Use it' },
  ownNameWrong: /*i18n*/ { id: 'Type its name.' },
  ownKgWrong: /*i18n*/ { id: 'Type its kilos as a number from {min} to {max}.' },
  ownWidthWrong: /*i18n*/ { id: 'Type its width as a number from {min} to {max} m.' },
  width: /*i18n*/ { id: 'Width' },
  rare: /*i18n*/ { id: 'Rare use' },
  often: /*i18n*/ { id: 'Often' },
  height: /*i18n*/ { id: 'Height over the roof' },
  held: /*i18n*/ { id: 'Held by' },
  left: /*i18n*/ { id: 'Left edge' },
  right: /*i18n*/ { id: 'Right edge' },
  noRail: /*i18n*/ { id: 'No rail' },
  rail: /*i18n*/ { id: 'Rail' },
  toe: /*i18n*/ { id: 'Toe board' },
  lifeline: /*i18n*/ { id: 'Lifeline' },
  guarded: /*i18n*/ { id: "The Panels step's rail stands on this side" },
  ends: /*i18n*/ { id: 'Its ends' },
  open: /*i18n*/ { id: 'Left open' },
  closed: /*i18n*/ { id: 'Closed' },
  up: /*i18n*/ { id: 'Way up' },
  ladder: /*i18n*/ { id: 'Ladder' },
  stairs: /*i18n*/ { id: 'Stairs' },
  door: /*i18n*/ { id: 'Roof door' },
  noUp: /*i18n*/ { id: 'None' },
  cage: /*i18n*/ { id: 'A cage from {from} ({source}), a self-closing gate at the top' },
  line: /*i18n*/ {
    id: 'A fall-arrest line from {from} ({source}), a self-closing gate at the top',
  },
  gate: /*i18n*/ { id: 'A self-closing gate at the top' },
  slope: /*i18n*/ { id: 'The roof slopes {deg}°.' },
  cleats: /*i18n*/ { id: 'Cleats on the treads.' },
  steps: /*i18n*/ { id: 'Steps, not a ramp.' },
  railBeside: /*i18n*/ { id: 'A rail beside it.' },
  thisOne: /*i18n*/ { id: 'This walkway' },
  all: /*i18n*/ { id: 'All walkways' },
  counted: /*i18n*/ { id: '{metres}, {kg} of grating, rails and stringers counted' },
  countedLaid: /*i18n*/ { id: '{metres}, {kg} counted' },
  nothing: /*i18n*/ { id: '{metres}, nothing to build' },
  railed: /*i18n*/ {
    id: '{metres}: hand rail {sides, select, both {both sides} one {on one side} other {at its ends}}{toe, select, both {, toe boards both sides} one {, a toe board on one side} other {}}, {posts, plural, one {# post} other {# posts}}, {kg}',
  },
  lined: /*i18n*/ { id: '{metres}: a lifeline along it' },
  onLegs: /*i18n*/ {
    id: '{count, plural, one {On # leg: {kg} on it} other {On # legs: {kg} on each}}',
  },
  path: /*i18n*/ { id: 'Change its path' },
  remove: /*i18n*/ { id: 'Delete' },
} as const;

/** The words of a place with no row in them, by why a walkway runs there. */
function placeOf(where: WalkWhere): { id: string } | null {
  if (where.why === 'way_in') return where.door ? ONE.whereDoor : ONE.whereUp;
  if (where.why === 'beside') return ONE.whereBeside;
  return where.why === 'behind' && where.ridge ? ONE.whereRidge : null;
}

/** Where a walkway runs, as the offer named it; one drawn by hand, by the rows beside it. */
function whereOf(t: T, named: TranslatedText, where: WalkWhere): TranslatedText {
  const place = placeOf(where);
  if (place !== null) return t(place, { kind: named });
  const [a, b] = where.rows;
  if (a === undefined) return named;
  if (where.why === 'front') return t(ONE.whereFront, { kind: named, row: a });
  if (where.why === 'behind') return t(ONE.whereBehind, { kind: named, row: a });
  return b === undefined
    ? t(ONE.where, { kind: named, row: a })
    : t(ONE.whereTwo, { kind: named, a, b });
}

/** What a path on the floor builds, as its foot names it: its own rails and their posts, a lifeline. */
export interface WalkBuiltSaid {
  readonly rails: 'both' | 'one' | 'ends' | null;
  readonly toe: 'both' | 'one' | null;
  readonly posts: number;
  readonly lifeline: boolean;
}

/** One walkway's words, joined into the walkways' own. */
export function studioSteelWalkOneWords(t: T) {
  const kind = (name: WalkKindName) => t(KIND[name] ?? KIND.path);
  const saidAs = (name: WalkKindName | keyof typeof SAID) =>
    name in SAID ? t(SAID[name as keyof typeof SAID]) : kind(name as WalkKindName);
  const made = (name: WalkMadeName | 'own') =>
    name === 'own' ? t(ONE.own) : t(MADE[name] ?? MADE.frp);
  return {
    kind,
    misfit: (why: WalkMisfit, need: string) => t(MISFIT[why], { need }),
    made,
    fix: (name: WalkFix) => t(FIX[name] ?? FIX.none),
    /** A kind's one line: `made` as `made()` gives it, the width and height in the reader's units. */
    what: (name: WalkKindName, values: { made: TranslatedText; width: string; height: string }) =>
      t(WHAT[name] ?? WHAT.path, values),
    one: {
      title: (n: number) => t(ONE.title, { n }),
      /** Where it runs, after what it is: a path on the floor by what is built on it. */
      where: (name: WalkKindName | keyof typeof SAID, where: WalkWhere) =>
        whereOf(t, saidAs(name), where),
      kind: t(ONE.kind),
      otherKinds: t(ONE.otherKinds),
      made: t(ONE.made),
      own: t(ONE.own),
      ownName: t(ONE.ownName),
      ownKg: t(ONE.ownKg),
      ownWidth: t(ONE.ownWidth),
      ownUse: t(ONE.ownUse),
      /** Why a grating of their own is not used yet: the box that is wrong and what it takes. */
      ownWrong: {
        name: t(ONE.ownNameWrong),
        kgM2: t(ONE.ownKgWrong, { ...STEEL_KG_M2 }),
        widthM: t(ONE.ownWidthWrong, { ...STEEL_WALK_WIDTH_M }),
      },
      width: t(ONE.width),
      rare: t(ONE.rare),
      often: t(ONE.often),
      height: t(ONE.height),
      held: t(ONE.held),
      left: t(ONE.left),
      right: t(ONE.right),
      noRail: t(ONE.noRail),
      rail: t(ONE.rail),
      toe: t(ONE.toe),
      lifeline: t(ONE.lifeline),
      guarded: t(ONE.guarded),
      ends: t(ONE.ends),
      open: t(ONE.open),
      closed: t(ONE.closed),
      up: t(ONE.up),
      ladder: t(ONE.ladder),
      stairs: t(ONE.stairs),
      door: t(ONE.door),
      noUp: t(ONE.noUp),
      gate: t(ONE.gate),
      cleats: t(ONE.cleats),
      steps: t(ONE.steps),
      railBeside: t(ONE.railBeside),
      thisOne: t(ONE.thisOne),
      all: t(ONE.all),
      path: t(ONE.path),
      remove: t(ONE.remove),
      guard: (cage: boolean, from: string, source: string) =>
        t(cage ? ONE.cage : ONE.line, { from, source }),
      slope: (deg: string) => t(ONE.slope, { deg }),
      counted: (metres: string, kg: string | null, grating: boolean): TranslatedText => {
        if (kg === null) return t(ONE.nothing, { metres });
        return t(grating ? ONE.counted : ONE.countedLaid, { metres, kg });
      },
      /** A path on the floor's foot: its own rails and their posts, or the lifeline along it. */
      built: (metres: string, built: WalkBuiltSaid, kg: string): TranslatedText => {
        if (built.rails === null) return t(ONE.lined, { metres });
        const toe = built.toe ?? 'none';
        return t(ONE.railed, { metres, sides: built.rails, toe, posts: built.posts, kg });
      },
      onLegs: (count: number, kg: string) => t(ONE.onLegs, { count, kg }),
    },
    ...studioSteelWalkShapeWords(t),
  };
}
