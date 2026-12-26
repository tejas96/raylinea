import type { TranslatedText } from '@raylinea/contracts';
import type {
  KindLine,
  MeetChoice,
  NoWallWhy,
  RoofBecame,
  RoofKind,
  RoofName,
  RoofSaid,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { shownAsSent } from './assembled';
import { listOf } from './list-of';

type T = Translator['t'];

/**
 * The words for many roofs: what each roof is called, what the line says a
 * new roof became, and the chips that fix a wrong guess. "Roof n" names only a roof on the ground;
 * a roof on another is named by its kind.
 */
const KIND = {
  roofNumbered: /*i18n*/ { id: 'Roof {number}' },
  building: /*i18n*/ { id: 'Building' },
  stairRoom: /*i18n*/ { id: 'Stair room' },
  upperFloor: /*i18n*/ { id: 'Upper floor' },
  openShed: /*i18n*/ { id: 'Open shed' },
  hole: /*i18n*/ { id: 'Hole' },
  dormer: /*i18n*/ { id: 'Dormer' },
  separatePart: /*i18n*/ { id: 'Separate part' },
  joinWith: /*i18n*/ { id: 'Join with {roof}' },
  cutToEdge: /*i18n*/ { id: 'Cut to edge' },
  whatItIs: /*i18n*/ { id: 'What it is' },

  onRoof: /*i18n*/ { id: '{name} on {roof}' },
  overRoof: /*i18n*/ { id: '{name} over {roof}' },
  inRoof: /*i18n*/ { id: '{name} in {roof}' },
  partOfRoof: /*i18n*/ { id: '{name} of {roof}' },
  besideRoof: /*i18n*/ { id: '{name} beside {roof}' },

  openBelow: /*i18n*/ { id: 'Open down to the floor below' },
  sharesEdge: /*i18n*/ { id: 'Shares {roof}’s edge' },
  ownType: /*i18n*/ { id: 'Its own roof type · same building' },
  toCheck: /*i18n*/ { id: 'Check it on site.' },
  /* The line after a roof closes asks its kind: the question mark is the "to check". */
  asked: /*i18n*/ { id: '{name}? {facts}' },
  askedAlone: /*i18n*/ { id: '{name}?' },
  /* The same line once a person has said the kind. */
  told: /*i18n*/ { id: '{name} · {facts}' },
  above: /*i18n*/ { id: '{height} above {roof}' },
  aboveLowest: /*i18n*/ { id: '{height} above {roof}, the lowest a roof can stand' },
  offRoof: /*i18n*/ { id: 'A stair room stands on a roof. This is a building now.' },
  aboveOnPosts: /*i18n*/ { id: '{height} above {roof} · on posts' },
  partlyOver: /*i18n*/ { id: 'Partly over {roof}' },
  overBothArms: /*i18n*/ { id: 'Over both arms' },
  /* A status that waits for a look on site. */
  checked: /*i18n*/ { id: '{facts} · to check' },

  madeInto: /*i18n*/ { id: 'Changed to {name}. Undo puts it back.' },
  joinedWith: /*i18n*/ { id: 'Joined with {roof}' },
  copied: /*i18n*/ { id: 'Copy of {roof} · drag it onto its house' },
  deleted: /*i18n*/ { id: '{name} deleted · Undo brings it back' },
  /* `what`: a list, "Upper floor, 9 panels, steel and wiring". */
  deletedWith: /*i18n*/ { id: '{name} deleted with {what} · Undo brings it back' },
  goneRoofs: /*i18n*/ { id: '{count, plural, one {# roof on it} other {# roofs on it}}' },
  gonePanels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  goneThings: /*i18n*/ { id: '{count, plural, one {# object} other {# objects}}' },
  goneSteel: /*i18n*/ { id: 'steel' },
  goneWiring: /*i18n*/ { id: 'wiring' },
  sticksOut: /*i18n*/ { id: '{name} sticks out · to check' },
  sticksOutBy: /*i18n*/ { id: 'Sticks out {length} · to check' },
  wallsOn: /*i18n*/ {
    id: '{count, plural, one {Parapet on # side} other {Parapet on # sides}}',
  },
  wallsAllRound: /*i18n*/ { id: 'Parapet all round' },
  wallsNone: /*i18n*/ { id: 'No parapet on this roof' },
  sharedNoWall: /*i18n*/ { id: 'Shared with {roof} · no parapet' },
  noWallUnderStair: /*i18n*/ { id: 'No parapet where the stair room stands' },
  noWallUnderFloor: /*i18n*/ { id: 'No parapet where the upper floor stands' },
  noWallUnderWall: /*i18n*/ { id: 'No parapet where {roof}’s wall stands' },
  setFree: /*i18n*/ { id: '{name} is its own roof now · Undo puts it back' },
  notched: /*i18n*/ { id: 'Cut from {name}’s edge · Undo puts it back' },
} as const;

const KIND_WORD: Record<RoofKind, (typeof KIND)[keyof typeof KIND]> = {
  building: KIND.building,
  stair_room: KIND.stairRoom,
  upper_floor: KIND.upperFloor,
  open_shed: KIND.openShed,
  hole: KIND.hole,
  dormer: KIND.dormer,
  separate_part: KIND.separatePart,
};

/** A kind's own word: "Stair room", "Open shed". */
export function roofKindWord(t: T, kind: RoofKind): TranslatedText {
  return t(KIND_WORD[kind]);
}

/** What a roof is called: "Roof 2", or its kind's word. */
export function roofNameWord(t: T, name: RoofName): TranslatedText {
  return name.kind === 'roof'
    ? t(KIND.roofNumbered, { number: name.number })
    : roofKindWord(t, name.kind);
}

/** A chip on the line after a roof closes: a kind, Join with the roof it meets, or Cut to edge. */
export function meetChoiceWord(
  t: T,
  choice: MeetChoice,
  joinWith: RoofName | null,
): TranslatedText {
  if (choice === 'cut_to_edge') return t(KIND.cutToEdge);
  if (choice !== 'join') return roofKindWord(t, choice);
  return t(KIND.joinWith, { roof: joinWith === null ? '' : roofNameWord(t, joinWith) });
}

/** How a roof's place among the others is said after its name: on, over, in, of or beside a roof. */
function placeWord(became: RoofBecame) {
  if (became.is === 'hole') return KIND.inRoof;
  if (became.is === 'separate_part') return KIND.partOfRoof;
  if (became.is === 'building') return KIND.besideRoof;
  // An upper floor across both arms of one roof stands on it; one that sticks out lies over it.
  const over = became.is === 'open_shed' || (became.place !== 'inside' && !became.across);
  return over ? KIND.overRoof : KIND.onRoof;
}

/** The line's first words: "Stair room on Roof 1", "Hole in Roof 1", "Roof 2 beside Roof 1". */
export function roofBecameTitle(t: T, became: RoofBecame): TranslatedText {
  const name = roofNameWord(t, became.name);
  if (became.beside === null) return name;
  return t(placeWord(became), { name, roof: roofNameWord(t, became.beside) });
}

/** What a closed roof rests on, and whether a person must still look at it on site. */
interface BecameFacts {
  readonly words: TranslatedText;
  readonly check: boolean;
}

/**
 * The one reading of what a closed roof rests on: its place, how high it stands. `null` where
 * there is nothing to say. The status marks it "to check"; the asked line's question mark does.
 */
function roofBecameFacts(
  t: T,
  became: RoofBecame,
  height: (metres: number) => string,
): BecameFacts | null {
  const said = (words: TranslatedText, check: boolean) => ({ words, check });
  if (became.is === 'hole') return said(t(KIND.openBelow), false);
  if (became.is === 'separate_part') return said(t(KIND.ownType), false);
  if (became.beside === null) return null;
  const roof = roofNameWord(t, became.beside);
  if (became.is === 'building') return said(t(KIND.sharesEdge, { roof }), false);
  if (became.across) return said(t(KIND.overBothArms), true);
  if (became.place === 'partly_over') return said(t(KIND.partlyOver, { roof }), true);
  if (became.aboveM === null) return null;
  const facts = { height: height(became.aboveM), roof };
  if (became.unlike === 'raised') return said(t(KIND.aboveLowest, facts), true);
  return said(t(became.is === 'open_shed' ? KIND.aboveOnPosts : KIND.above, facts), true);
}

/**
 * The line's second half: how high it stands and that it waits for a look, or what its place
 * means. `height` formats a height in the reader's units.
 */
export function roofBecameStatus(
  t: T,
  became: RoofBecame,
  height: (metres: number) => string,
): TranslatedText | null {
  const facts = roofBecameFacts(t, became, height);
  if (facts === null) {
    // Beside a roof with no height yet: only that it waits for a look.
    const waits = became.beside !== null && became.aboveM === null && became.toCheck;
    return waits ? t(KIND.toCheck) : null;
  }
  return facts.check ? t(KIND.checked, { facts: facts.words }) : facts.words;
}

/**
 * The kind a closed roof seems to be, asked in one line: "Upper floor? 3.0 m above Roof 1". One a person
 * said is told: "Stair room · 3.0 m above Roof 1".
 */
function roofAskedLine(
  t: T,
  became: RoofBecame,
  height: (metres: number) => string,
): TranslatedText {
  if (became.unlike === 'off_roof') return t(KIND.offRoof);
  // The kind it seems to be, never its number: "Building?", not "Roof 2?".
  const name = roofKindWord(t, became.is);
  const facts = roofBecameFacts(t, became, height);
  if (facts === null) return became.byPerson ? name : t(KIND.askedAlone, { name });
  return t(became.byPerson ? KIND.told : KIND.asked, { name, facts: facts.words });
}

/** What a placed roof became, as one line: its second half, or its name where there is none. */
function becameLine(t: T, became: RoofBecame, height: (metres: number) => string): TranslatedText {
  return roofBecameStatus(t, became, height) ?? roofBecameTitle(t, became);
}

/** A roof deleted, with all that went with it: a roof on it by its name, more than one by their count. */
function deletedLine(
  t: T,
  { was, gone }: Extract<RoofSaid, { kind: 'roof_deleted' }>,
): TranslatedText {
  const name = roofNameWord(t, was);
  const [first, ...more] = gone.roofs;
  const roofs =
    first === undefined || more.length > 0
      ? t(KIND.goneRoofs, { count: gone.roofs.length })
      : roofNameWord(t, first);
  const what = [
    ...(first === undefined ? [] : [roofs]),
    ...(gone.panels === 0 ? [] : [t(KIND.gonePanels, { count: gone.panels })]),
    ...(gone.things === 0 ? [] : [t(KIND.goneThings, { count: gone.things })]),
    ...(gone.steel ? [t(KIND.goneSteel)] : []),
    ...(gone.wiring ? [t(KIND.goneWiring)] : []),
  ];
  return what.length === 0
    ? t(KIND.deleted, { name })
    : t(KIND.deletedWith, { name, what: listOf(t, what) });
}

/**
 * What the roof step says of a roof among the others, as one line: what it became, the kind a
 * person made it, the roof it joined, its copy, or what was deleted. `null` for any other line, and
 * for a roof closed with no word on its place.
 */
export function roofPlaceLine(
  t: T,
  said: RoofSaid,
  height: (metres: number) => string,
): TranslatedText | null {
  switch (said.kind) {
    case 'closed':
      if (said.became?.unlike === 'off_roof') return t(KIND.offRoof);
      // A roof that stands apart has no more to say of its place: the caller says its height.
      return said.became === undefined ? null : roofBecameStatus(t, said.became, height);
    case 'cut':
      return becameLine(t, said.became, height);
    case 'made':
      return t(KIND.madeInto, { name: roofNameWord(t, said.name) });
    case 'joined':
      return t(KIND.joinedWith, { roof: roofNameWord(t, said.name) });
    case 'copied':
      return t(KIND.copied, { roof: roofNameWord(t, said.of) });
    case 'roof_deleted':
      return deletedLine(t, said);
    case 'sticks_out':
      return t(KIND.sticksOut, { name: roofNameWord(t, said.name) });
    case 'side_wall':
      if (said.walled === 0) return t(KIND.wallsNone);
      return said.walled === said.sides
        ? t(KIND.wallsAllRound)
        : t(KIND.wallsOn, { count: said.walled });
    case 'set_free':
      return t(KIND.setFree, { name: roofNameWord(t, said.name) });
    case 'notched':
      return t(KIND.notched, { name: roofNameWord(t, said.name) });
    default:
      return null;
  }
}

/** The line after a roof closes, as the bar draws it: its name, why, and its chips, the lit one first. */
export function kindLineWords(t: T, line: KindLine, height: (metres: number) => string) {
  const { became, joined } = line;
  return {
    /** The chip row's name, for a screen reader. */
    chipsName: t(KIND.whatItIs),
    /** One line: the kind asked with what it rests on, or the roof it joined. */
    line:
      joined === null
        ? roofAskedLine(t, became, height)
        : t(KIND.joinedWith, { roof: roofNameWord(t, joined) }),
    chips: line.chips.map(({ choice, lit }) => ({
      choice,
      lit,
      label: meetChoiceWord(t, choice, became.beside),
    })),
  };
}

/** Why a stretch of the picked roof's side has no parapet: the roof that takes it. */
function noWallWhyLine(t: T, why: NoWallWhy): TranslatedText {
  if (why.why === 'shared') return t(KIND.sharedNoWall, { roof: roofNameWord(t, why.name) });
  if (why.name.kind === 'stair_room') return t(KIND.noWallUnderStair);
  if (why.name.kind === 'upper_floor') return t(KIND.noWallUnderFloor);
  return t(KIND.noWallUnderWall, { roof: roofNameWord(t, why.name) });
}

/** The words of the marks on a roof in the top view: its tags. */
export function roofTopWords(t: T) {
  return {
    noWallWhy: (why: NoWallWhy) => noWallWhyLine(t, why),
    /** The tag on a roof past the edge of the roof it stands on: how far, already formatted. */
    sticksOutBy: (length: string) => t(KIND.sticksOutBy, { length }),
    /** A roof's height above the roof it stands on, on it in the top view: "+3.0 m". */
    above: (height: string) => shownAsSent(`+${height}`),
  };
}
