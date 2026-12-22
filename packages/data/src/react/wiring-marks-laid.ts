import { type ModelPoint, type ScreenBox, type ScreenPoint, screenRoomOf } from '@raylinea/domain';
import type { BoxTagged, WiringMark, WiringMarkSaid } from './wiring-marks';

/**
 * Where the marks of the wiring stand on the screen (`T-M05-006`): each on its thing, never on another,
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
  /** Where a point of the house falls; `null` behind the eye. */
  readonly screenOf: (at: ModelPoint) => ScreenPoint | null;
}

export interface WiringMarkLaid {
  readonly mark: WiringMark;
  readonly text: string;
  readonly box: ScreenBox;
  /** Where its thing fell on the screen as it was laid: while the view moves the mark goes with it. */
  readonly from: ScreenPoint;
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
/** The steps a tag goes up or down to find a free place, in its own height. */
const STEPS = [0, -1, 1, -2, 2] as const;

type Say = (said: WiringMarkSaid) => string;
type WidthOf = (text: string) => number;

/** A mark that lies on its own point and never steps aside. */
const isRound = ({ of }: WiringMarkSaid): boolean => of === 'panel' || of === 'dot';
/** One that a person must find: it is laid over what it meets. */
const mustShow = ({ said }: WiringMark): boolean => said.of === 'dot' || said.of === 'no';

const boxAt = ({ x, y }: ScreenPoint, w: number, h: number): ScreenBox => ({
  ...{ x: Math.round(x - w / 2), y: Math.round(y - h / 2) },
  ...{ w, h },
});

/** Seen from here at all: before its wall, and near enough for a name that shows from near. */
function isSeen({ out, at, nearM }: WiringMark, { eye, focalPx }: WiringMarksScreen): boolean {
  const way = { east: eye.east - at.east, north: eye.north - at.north, up: eye.up - at.up };
  if (out !== null && way.east * out.east + way.north * out.north <= 0) return false;
  if (nearM === null) return true;
  return (nearM * focalPx) / Math.max(1, Math.hypot(way.east, way.north, way.up)) >= NEAR_PX;
}

interface Standing {
  readonly mark: WiringMark;
  readonly from: ScreenPoint;
}

/** Inverters whose tags would touch are one tag, at the first of them. */
function boxesJoined(standing: readonly Standing[]): readonly Standing[] {
  const groups: {
    readonly from: ScreenPoint;
    last: ScreenPoint;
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
    const near = groups.find(({ from, last }) => toHere(last) < APART_PX && toHere(from) < ROW_PX);
    if (near === undefined) groups.push({ ...one, last: one.from, boxes: [...said.boxes] });
    else {
      near.boxes.push(...said.boxes);
      near.last = one.from;
      const worst = near.mark.tone === 'red' || tone === null ? near.mark.tone : tone;
      near.mark = { ...near.mark, tone: worst, picked: near.mark.picked || picked };
    }
  }
  const joined = groups.map(({ from, mark, boxes }): Standing => {
    const { said } = mark;
    return { from, mark: said.of === 'box' ? { ...mark, said: { ...said, boxes } } : mark };
  });
  // In the order they matter in: what cannot be and the white dots before them, all else after.
  const first = out.filter(({ mark }) => mustShow(mark));
  return [...first, ...joined, ...out.filter(({ mark }) => !mustShow(mark))];
}

/** Lays the marks for the view as it stands. */
export function wiringMarksLaid(
  marks: readonly WiringMark[],
  screen: WiringMarksScreen,
  say: Say,
  widthOf: WidthOf,
): readonly WiringMarkLaid[] {
  const { w, h, keep, tagH, screenOf } = screen;
  const room = screenRoomOf<null>();
  for (const box of keep) room.lay(box, null);
  const inside = (box: ScreenBox) =>
    box.x >= GAP_PX &&
    box.y >= GAP_PX &&
    box.x + box.w <= w - GAP_PX &&
    box.y + box.h <= h - GAP_PX;
  const isFree = (box: ScreenBox) => inside(box) && !room.meets(box, GAP_PX);
  const standing = marks.flatMap((mark): Standing[] => {
    const from = isSeen(mark, screen) ? screenOf(mark.at) : null;
    return from === null ? [] : [{ mark, from }];
  });
  /** A number or a white dot stands on its point or nowhere. */
  const roundAt = ({ said }: WiringMark, text: string, from: ScreenPoint): ScreenBox | null => {
    const dot = said.of === 'dot';
    const wide = dot ? ROUND_PX : Math.max(ROUND_PX, widthOf(text) - GLYPH_PX / 2);
    const box = boxAt(from, wide, ROUND_PX);
    return (dot ? inside(box) : isFree(box)) ? box : null;
  };
  /** A tag goes over or under its point where another stands on it; a board's never lies over its neighbour. */
  const tagAt = (mark: WiringMark, text: string, from: ScreenPoint): ScreenBox | null => {
    const wide = widthOf(text) + GLYPH_PX;
    const { of } = mark.said;
    const steps = of === 'thing' ? STEPS.slice(0, 1) : STEPS;
    const y = of === 'thing' || of === 'box' ? from.y - tagH / 2 - OVER_CASE_PX : from.y;
    const places = steps.map((step) =>
      boxAt({ x: from.x, y: y + step * (tagH + GAP_PX) }, wide, tagH),
    );
    const fits = (box: ScreenBox) =>
      isFree(box) || (step0(box, from) && mustShow(mark) && inside(box));
    return places.find(fits) ?? null;
  };
  let tags = 0;
  return boxesJoined(standing).flatMap(({ mark, from }): WiringMarkLaid[] => {
    const text = say(mark.said);
    const round = isRound(mark.said);
    if (!round && tags >= TAGS_MOST) return [];
    const box = round ? roundAt(mark, text, from) : tagAt(mark, text, from);
    if (box === null) return [];
    if (!round) tags += 1;
    room.lay(box, null);
    return [{ mark, text, box, from }];
  });
}

/** The first place of a tag: on its own point. */
const step0 = (box: ScreenBox, { y }: ScreenPoint): boolean => Math.abs(box.y + box.h / 2 - y) <= 1;
