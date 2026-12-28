import {
  boxesMeet,
  type ModelPoint,
  type ScreenBox,
  type ScreenPoint,
  screenRoomOf,
} from '@raylinea/domain';
import type { BoxTagged, WiringMark, WiringMarkSaid } from './wiring-mark';

/**
 * Where the marks of the wiring stand on the screen: each on its thing, never on another,
 * under a card or off the screen. What finds no free place is left out: a list has every string and every
 * inverter too.
 */

/** The screen as the marks are laid on it, and the eye that looks. */
export interface WiringMarksScreen {
  readonly w: number;
  readonly h: number;
  /** The bars, the tools and the card at the foot. */
  readonly keep: readonly ScreenBox[];
  readonly eye: ModelPoint;
  /** How many pixels a metre is at one metre from the eye. */
  readonly focalPx: number;
  /** A tag's height, as the page draws it. */
  readonly tagH: number;
  /** Whether the house stands between the eye and a point on a wall. */
  readonly hides: (at: ModelPoint) => boolean;
  /** Where a point of the house falls; `null` behind the eye. */
  readonly screenOf: (at: ModelPoint) => ScreenPoint | null;
}

export interface WiringMarkLaid {
  readonly mark: WiringMark;
  readonly text: string;
  readonly box: ScreenBox;
  /** Where its thing fell on the screen as it was laid: while the view moves the mark goes with it. */
  readonly from: ScreenPoint;
  /** Its thing has no room for a name, or is too small from here: it shows while the keys are on it. */
  readonly quiet?: true;
}

/** The most tags at once: past it they hide the roof, and the lists say them. */
const TAGS_MOST = 40;
/** A round number, and a white dot. */
const ROUND_PX = 22;
/** Two tags nearer than a finger are one. */
const APART_PX = 44;
/** And a row of inverters is one tag up to about its own width. */
const ROW_PX = 3 * APART_PX;
/** A tag's glyph with the room beside it. */
const GLYPH_PX = 22;
const GAP_PX = 4;
/** A tag stands clear over its case, from near as from far. */
const OVER_CASE_PX = 6;
/** A name shows once its thing is this tall on the screen. */
const NEAR_PX = 34;
/**
 * The steps a tag goes up or down to find a free place, in its own height; over a case only up, and one that
 * has other places along its own thing never far from it.
 */
const STEPS = [0, -1, 1, -2, 2] as const;
const STEPS_NEAR = [0, -1, 1] as const;
const STEPS_UP = [0, -1, -2] as const;

type Say = (said: WiringMarkSaid) => string;
type WidthOf = (text: string) => number;

/** A mark that lies on its own point and never steps aside. */
const isRound = (said: WiringMarkSaid): boolean =>
  said.of === 'panel' ||
  said.of === 'part' ||
  said.of === 'dot' ||
  (said.of === 'box' && said.number && said.boxes.length === 1);
/** One that a person must find: it is laid over what it meets. */
const MUST_SHOW: ReadonlySet<WiringMark['said']['of']> = new Set(['dot', 'no', 'pin']);
const mustShow = ({ said }: WiringMark): boolean => MUST_SHOW.has(said.of);

const boxAt = ({ x, y }: ScreenPoint, w: number, h: number): ScreenBox => ({
  ...{ x: Math.round(x - w / 2), y: Math.round(y - h / 2) },
  ...{ w, h },
});

const isInside = ({ x, y, w, h }: ScreenBox, screen: WiringMarksScreen): boolean =>
  x >= GAP_PX && y >= GAP_PX && x + w <= screen.w - GAP_PX && y + h <= screen.h - GAP_PX;

/** On the screen, and under no bar. */
const isOpen = (box: ScreenBox, screen: WiringMarksScreen): boolean =>
  isInside(box, screen) && !screen.keep.some((each) => boxesMeet(box, each, GAP_PX));

/** Seen from here at all: before its wall, with no other wall before that, and near enough for a name that shows from near. */
function isSeen({ out, at, nearM }: WiringMark, screen: WiringMarksScreen): boolean {
  const { eye, focalPx, hides } = screen;
  const way = { east: eye.east - at.east, north: eye.north - at.north, up: eye.up - at.up };
  if (out !== null && way.east * out.east + way.north * out.north <= 0) return false;
  if (out !== null && hides(at)) return false;
  if (nearM === null) return true;
  return (nearM * focalPx) / Math.max(1, Math.hypot(way.east, way.north, way.up)) >= NEAR_PX;
}

interface Standing {
  readonly mark: WiringMark;
  readonly from: ScreenPoint;
}

/** Two tags of inverters with their size that stand over each other: then all wear their number alone. */
function tooClose(standing: readonly Standing[], wideOf: (mark: WiringMark) => number): boolean {
  const boxes = standing.filter(({ mark }) => mark.said.of === 'box' && !mark.said.inside);
  return boxes.some((one, i) => {
    const next = boxes[i + 1];
    if (next === undefined) return false;
    const [across, down] = [Math.abs(one.from.x - next.from.x), Math.abs(one.from.y - next.from.y)];
    return across < wideOf(one.mark) + GAP_PX && down < APART_PX && Math.hypot(across, down) > 0;
  });
}

/** Numbers on cases with no room for each other: one of them would not stand, so their row is one tag again. */
const tooTight = (numbers: readonly Standing[], wideOf: (mark: WiringMark) => number): boolean =>
  numbers.some(({ mark, from }, i) => {
    const next = numbers[i + 1];
    if (next === undefined) return false;
    const [across, down] = [Math.abs(from.x - next.from.x), Math.abs(from.y - next.from.y)];
    return across <= wideOf(mark) + GAP_PX && down <= ROUND_PX + GAP_PX;
  });
/** A number's round, as wide as its figures ask. */
const roundWide = (textPx: number): number => Math.max(ROUND_PX, textPx - GLYPH_PX / 2);

/** Inverters whose tags would touch are one tag, at the first of them. */
function boxesJoined(standing: readonly Standing[]): readonly Standing[] {
  const groups: {
    readonly from: ScreenPoint;
    readonly at: ScreenPoint[];
    mark: WiringMark;
    readonly boxes: BoxTagged[];
  }[] = [];
  const out: Standing[] = [];
  for (const one of standing) {
    const { said, tone, picked } = one.mark;
    if (said.of !== 'box') {
      out.push(one);
      continue;
    }
    const toHere = ({ x, y }: ScreenPoint) => Math.hypot(x - one.from.x, y - one.from.y);
    // Numbers are laid only where they stand clear of each other.
    const near = said.number
      ? undefined
      : groups.find(
          ({ from, at }) => at.some((each) => toHere(each) < APART_PX) && toHere(from) < ROW_PX,
        );
    if (near === undefined) groups.push({ ...one, at: [one.from], boxes: [...said.boxes] });
    else {
      near.boxes.push(...said.boxes);
      near.at.push(one.from);
      const worst = near.mark.tone === 'red' || tone === null ? near.mark.tone : tone;
      near.mark = { ...near.mark, tone: worst, picked: near.mark.picked || picked };
    }
  }
  const shares = groups.some(({ boxes }) => boxes.length > 1);
  const joined = groups.map(({ from, mark, boxes }): Standing => {
    const { said } = mark;
    const beside = shares && boxes.length === 1;
    return { from, mark: said.of === 'box' ? { ...mark, said: { ...said, boxes, beside } } : mark };
  });
  // In the order they matter in: what cannot be and the white dots before them, all else after.
  const first = out.filter(({ mark }) => mustShow(mark));
  return [...first, ...joined, ...out.filter(({ mark }) => !mustShow(mark))];
}

/** A mark at a place of its own, with the room it takes there. */
interface Stood extends Standing {
  readonly box: ScreenBox;
  /** The best of its places: one that must show takes it over what it meets. */
  readonly best: boolean;
}

/**
 * The places of a tag, the best first: its point, then the others along its own thing, then over or under
 * each of them where another stands on it. It never lies on a case.
 */
function tagPlaces(
  { mark, from }: Standing,
  textPx: number,
  screen: WiringMarksScreen,
): readonly Stood[] {
  const { w, tagH, screenOf } = screen;
  const { said, also, clear, nearM, tone } = mark;
  // A string that cannot be wears a warning too.
  const wide = textPx + (said.of === 'string' && tone === 'red' ? 2 : 1) * GLYPH_PX;
  const onCase = said.of === 'thing' || said.of === 'box';
  // What the bar or the card is about is seen: its tag stands over it, not on it.
  const over = onCase || said.of === 'no' || clear.length > 0;
  // A name that shows from near only is left out where its place is taken.
  const free = also.length === 0 ? STEPS : STEPS_NEAR;
  const steps = !onCase ? free : nearM === null ? STEPS_UP : STEPS_UP.slice(0, 1);
  // At the screen's side it slides in, for as long as its point still lies under it.
  const half = wide / 2 + GAP_PX;
  const seen = from.x >= 0 && from.x <= w;
  const x = seen ? Math.min(Math.max(from.x, half), w - half) : from.x;
  const overAt = (top: number) => top - tagH / 2 - OVER_CASE_PX;
  // One off the screen or under a bar, as a person comes near, does not take the tag along.
  const under = clear
    .flatMap((at) => screenOf(at) ?? [])
    .filter((at) => {
      if (Math.abs(at.x - x) > half) return false;
      return isOpen(boxAt({ x, y: overAt(at.y) }, wide, tagH), screen);
    });
  const top = under.length === 0 ? from.y : Math.min(...under.map((at) => at.y));
  const y = over ? overAt(top) : from.y;
  const own = also.flatMap((at) => {
    const on = screenOf(at);
    return on === null ? [] : [{ mark: { ...mark, at }, from: on, x: on.x, y: on.y }];
  });
  const at = [{ mark, from, x, y }, ...own];
  const stepped = (step: number) =>
    at.map((one, i): Stood => {
      const box = boxAt({ x: one.x, y: one.y + step * (tagH + GAP_PX) }, wide, tagH);
      return { mark: one.mark, from: one.from, box, best: step === 0 && i === 0 };
    });
  return steps.flatMap(stepped);
}

/** Lays the marks for the view as it stands. */
export function wiringMarksLaid(
  marks: readonly WiringMark[],
  screen: WiringMarksScreen,
  say: Say,
  widthOf: WidthOf,
): readonly WiringMarkLaid[] {
  const { keep, tagH, screenOf } = screen;
  const room = screenRoomOf<null>();
  for (const box of keep) room.lay(box, null);
  const inside = (box: ScreenBox) => isInside(box, screen);
  const isFree = (box: ScreenBox) => inside(box) && !room.meets(box, GAP_PX);
  const standOf = (mark: WiringMark): Standing[] => {
    if (!isSeen(mark, screen)) return [];
    // A tag about panels stands at the first of them in sight: a person who came near sees not all.
    const near = mark.clear.find((each) => {
      const on = screenOf(each);
      return on !== null && isOpen({ ...on, w: 0, h: 0 }, screen);
    });
    const at = near ?? mark.at;
    const from = screenOf(at);
    return from === null ? [] : [{ mark: at === mark.at ? mark : { ...mark, at }, from }];
  };
  /** An inverter with its number on its case, or with a tag over it. */
  const worn = (number: boolean) => (mark: WiringMark) => {
    if (mark.said.of !== 'box' || mark.face === null || mark.said.inside) return standOf(mark);
    const at = number ? mark.face : mark.at;
    return standOf({ ...mark, at, said: { ...mark.said, number } });
  };
  const tags = marks.flatMap(worn(false));
  const wants =
    marks.some(({ said }) => said.of === 'box' && said.number) ||
    tooClose(tags, ({ said }) => widthOf(say(said)) + GLYPH_PX);
  const numbers = wants ? marks.flatMap(worn(true)) : tags;
  const cased = numbers.filter(({ mark: { said } }) => said.of === 'box' && !said.inside);
  const tight = tooTight(cased, ({ said }) => roundWide(widthOf(say(said))));
  const standing = tight ? tags : numbers;
  /** A number or a white dot stands on its point or nowhere. */
  const roundAt = ({ said }: WiringMark, text: string, from: ScreenPoint): ScreenBox | null => {
    const dot = said.of === 'dot';
    const wide = dot ? ROUND_PX : roundWide(widthOf(text));
    const box = boxAt(from, wide, ROUND_PX);
    return (dot ? inside(box) : isFree(box)) ? box : null;
  };
  const fits = ({ mark, box, best }: Stood) =>
    isFree(box) || (best && mustShow(mark) && inside(box));
  /** The meter and the boards with no name on the screen now: the keys still reach each of them. */
  const quietOf = (all: readonly WiringMark[], named: ReadonlySet<string>): WiringMarkLaid[] =>
    all.flatMap((mark) => {
      const from = mark.said.of === 'thing' && !named.has(mark.key) ? screenOf(mark.at) : null;
      if (from === null) return [];
      const text = say(mark.said);
      const at = { x: from.x, y: from.y - tagH / 2 - OVER_CASE_PX };
      const box = boxAt(at, widthOf(text) + GLYPH_PX, tagH);
      return inside(box) ? [{ mark, text, box, from, quiet: true }] : [];
    });
  let laid = 0;
  const shown = boxesJoined(standing).flatMap(({ mark, from }): WiringMarkLaid[] => {
    const text = say(mark.said);
    const round = isRound(mark.said);
    if (!round && laid >= TAGS_MOST) return [];
    const lies = round ? roundAt(mark, text, from) : null;
    const stood = round
      ? lies && { mark, from, box: lies, best: true }
      : tagPlaces({ mark, from }, widthOf(text), screen).find(fits);
    if (stood == null) return [];
    if (!round) laid += 1;
    room.lay(stood.box, null);
    return [{ ...stood, text }];
  });
  return [...shown, ...quietOf(marks, new Set(shown.map(({ mark }) => mark.key)))];
}
