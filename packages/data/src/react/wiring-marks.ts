import type {
  Earthed,
  EarthPitStands,
  GroundPoint,
  InHand,
  ModelPoint,
  StringId,
  WiringFoot,
} from '@raylinea/domain';
import { panelKey } from '@raylinea/domain';
import { overPanel, type PanelSpot } from './panel-spots';
import type { BoxDrawn, DrawnTone, ThingDrawn, WiringDrawn } from './wiring-drawn';
import { footOpens } from './wiring-foot-of';
import { hangsOn, wallRunsOf } from './wiring-wall-runs';

/** An inverter as its tag names it. */
export interface BoxTagged extends Pick<BoxDrawn, 'id' | 'nth' | 'kw'> {}

/** What a mark over the house says: the page has the words. */
export type WiringMarkSaid =
  | { readonly of: 'string'; readonly id: StringId; readonly nth: number; readonly panels: number }
  /** A panel's place in the string in hand; the first and the last carry the cable. */
  | { readonly of: 'panel'; readonly nth: number; readonly end: boolean }
  | { readonly of: 'free'; readonly panels: number }
  /**
   * One inverter, or those that stand too close to tell apart; `all` of the design. `number`: its number
   * alone, on its case, where the tags with their size would not stand beside each other.
   */
  | {
      readonly of: 'box';
      readonly boxes: readonly BoxTagged[];
      readonly all: number;
      readonly inside: boolean;
      readonly number: boolean;
      /** Some others share one tag: this one is told by its name, for "8 · 20 kW" beside "7 × 20 kW" reads as 15. */
      readonly beside: boolean;
    }
  | {
      readonly of: 'thing';
      readonly what: ThingDrawn['what'];
      readonly thing: InHand;
      readonly guess: boolean;
      readonly holds: ThingDrawn['holds'];
    }
  | { readonly of: 'dot'; readonly nth: number }
  | { readonly of: 'pit'; readonly earthed: Earthed }
  | { readonly of: 'sun'; readonly hours: number }
  /** On each panel with a small part under it. */
  | { readonly of: 'part' }
  /** Over the first panel in shade, while the card about them stands. */
  | { readonly of: 'shade' }
  | { readonly of: 'no'; readonly why: NonNullable<WiringDrawn['no']>['why'] };

export interface WiringMark {
  readonly key: string;
  readonly said: WiringMarkSaid;
  readonly at: ModelPoint;
  /** Other places on its own thing, where one of its neighbours has the first: along the panels of its string. */
  readonly also: readonly ModelPoint[];
  /** The panels it speaks of: it stands over them all, never on one. */
  readonly clear: readonly ModelPoint[];
  /** The middle of an inverter's case, where its number alone stands. */
  readonly face: ModelPoint | null;
  /** On a wall: it shows only to an eye before the wall. */
  readonly out: GroundPoint | null;
  readonly tone: DrawnTone;
  readonly picked: boolean;
  /** A name that shows only where its thing is this tall on the screen; `null` shows from far too. */
  readonly nearM: number | null;
  /** A press on it opens its part now; else the press goes to the house. */
  readonly opens: boolean;
}

/** How far over a panel, over a case and over an earth pit its mark stands, in metres. */
const OVER_PANEL_M = 0.3;
const NUMBER_M = 0.1;
const OVER_CASE_M = 0;
const OVER_COVER_M = 0.2;
const OVER_PIT_M = 0.6;
const HALF = 0.5;

type Spots = ReadonlyMap<string, PanelSpot>;
type Laid = Omit<WiringMark, 'opens'>;
type Bare = Omit<Laid, 'key' | 'said' | 'at'>;
const BARE: Bare = {
  also: [],
  clear: [],
  face: null,
  out: null,
  tone: null,
  picked: false,
  nearM: null,
};
/** From so many inverters on, a tag has the number alone. */
const NUMBERS_FROM = 4;

/** Over a case, clear of the cover of one that has its own stand: where its tag stands. */
export const overCase = ({ pose, size }: Pick<BoxDrawn, 'pose' | 'size'>): ModelPoint => ({
  ...pose.middle,
  up: pose.middle.up + size.highM * HALF + (pose.stands ? OVER_COVER_M : OVER_CASE_M),
});

/** Over an earth pit: where its tag stands. */
export const overPit = ({ at }: Pick<EarthPitStands, 'at'>): ModelPoint => ({
  ...at,
  up: OVER_PIT_M,
});

/** Where a string's tag may stand along its panels: the middle first, its ends last. */
const ALONG = [1 / 2, 1 / 4, 3 / 4, 0, 1] as const;

/** Each string's number and its panels, on the middle of its panels. */
const stringMarks = ({ strings }: WiringDrawn, spots: Spots): readonly Laid[] =>
  strings.flatMap(({ id, nth, panels, tone }) => {
    const [at, ...also] = ALONG.flatMap((share) => {
      const panel = panels[Math.min(Math.floor(panels.length * share), panels.length - 1)];
      const spot = panel === undefined ? undefined : spots.get(panelKey(panel));
      return spot === undefined ? [] : [overPanel(spot, OVER_PANEL_M)];
    });
    if (at === undefined) return [];
    const said = { of: 'string' as const, id, nth, panels: panels.length };
    return [{ ...BARE, key: `string:${id}`, said, at, also, tone }];
  });

/** The numbers of the string in hand, in the order the current walks it; its two ends stand before the rest. */
const numberMarks = ({ strings }: WiringDrawn, spots: Spots): readonly Laid[] =>
  strings
    .filter(({ picked }) => picked)
    .flatMap(({ panels }) =>
      panels.flatMap((panel, i) => {
        const key = panelKey(panel);
        const spot = spots.get(key);
        if (spot === undefined) return [];
        const end = i === 0 || i === panels.length - 1;
        const said = { of: 'panel' as const, nth: i + 1, end };
        return [{ ...BARE, key: `panel:${key}`, said, at: overPanel(spot, NUMBER_M) }];
      }),
    )
    .sort((a, b) => Number(b.said.end) - Number(a.said.end));

/** A small round mark on each panel that has a part of its own under it. */
const partMarks = ({ parts }: WiringDrawn, spots: Spots): readonly Laid[] =>
  parts.flatMap((panel) => {
    const key = panelKey(panel);
    const spot = spots.get(key);
    if (spot === undefined) return [];
    return [{ ...BARE, key: `part:${key}`, said: { of: 'part' }, at: overPanel(spot, NUMBER_M) }];
  });

/** One amber tag for all of `panels`, at the first of them and over them all. */
function amberMark(
  panels: WiringDrawn['free'],
  spots: Spots,
  said: Extract<WiringMarkSaid, { readonly of: 'shade' | 'free' }>,
): readonly Laid[] {
  const clear = panels.flatMap((panel) => {
    const spot = spots.get(panelKey(panel));
    return spot === undefined ? [] : [overPanel(spot, OVER_PANEL_M)];
  });
  const [at] = clear;
  return at === undefined ? [] : [{ ...BARE, key: said.of, said, at, clear, tone: 'amber' }];
}

/** The inverters by name; while some of them are carried, those alone: the hand holds what is named. */
function boxMarks({ boxes, hand }: WiringDrawn): readonly Laid[] {
  const held = hand === 'carry' ? boxes.filter(({ picked }) => picked) : [];
  const middle = held[Math.floor((held.length - 1) / 2)];
  // A whole row in hand has one name: it goes as one.
  if (held.length > 1 && middle !== undefined) {
    const named = held.map(({ id, nth, kw }) => ({ id, nth, kw }));
    const { pose, tone } = middle;
    return [
      {
        ...{ ...BARE, key: 'boxes', at: overCase(middle), face: pose.middle, tone, picked: true },
        said: {
          ...{ of: 'box', boxes: named, all: boxes.length },
          ...{ inside: pose.inside, number: false, beside: false },
        },
      },
    ];
  }
  return (held.length > 0 ? held : boxes).map((box) => {
    const { id, nth, kw, tone, picked, pose } = box;
    const said = { of: 'box' as const, boxes: [{ id, nth, kw }], all: boxes.length };
    return {
      ...{ ...BARE, key: `box:${id}`, at: overCase(box), face: pose.middle, tone, picked },
      said: {
        ...said,
        inside: pose.inside,
        number: !pose.inside && boxes.length >= NUMBERS_FROM,
        beside: false,
      },
    };
  });
}

/** The hours of sun on the walls; where an inverter in hand hangs, the bar says its own. */
function sunMarks({ walls, boxes }: WiringDrawn): readonly Laid[] {
  const held = boxes.filter(({ picked }) => picked);
  return (walls === null ? [] : wallRunsOf(walls))
    .filter((run) => run.said && !held.some(({ pose }) => hangsOn(run, pose.middle)))
    .map(({ key, at, out, hours }) => ({
      ...{ ...BARE, key: `sun:${key}`, at, out },
      said: { of: 'sun' as const, hours: Math.round(hours) },
    }));
}

/** Which name has the room where they stand side by side: the meter's, then that of the switch for a power cut. */
const FIRST_NAMED: readonly ThingDrawn['what'][] = ['meter', 'backup'];
const namedAt = ({ what }: ThingDrawn): number => {
  const at = FIRST_NAMED.indexOf(what);
  return at < 0 ? FIRST_NAMED.length : at;
};

/** The meter of an offer or of a move, and what is in hand itself, say their name from far; the rest from near. */
const thingMarks = ({ things, look, hand }: WiringDrawn): readonly Laid[] =>
  [...things]
    .sort((a, b) => namedAt(a) - namedAt(b))
    .map((stands) => {
      const { key, what, thing, guess, holds, picked, size } = stands;
      const far =
        picked || holds !== null || (what === 'meter' && (look === 'offer' || hand === 'carry'));
      return {
        ...{ ...BARE, key, at: overCase(stands), picked, nearM: far ? null : size.highM },
        said: { of: 'thing', what, thing, holds, guess: guess && look === 'offer' },
      };
    });

/** The part of the step a press on a mark opens; `null` for one that only says something. */
function footOfMark(said: WiringMarkSaid, offered: boolean): WiringFoot | null {
  switch (said.of) {
    case 'string':
      return { kind: 'string', string: said.id };
    case 'free':
      return { kind: 'free' };
    case 'box':
      return offered ? { kind: 'models', one: null } : { kind: 'boxes' };
    case 'thing':
      return said.holds !== null && 'nth' in said.holds
        ? { kind: 'board', board: said.holds.nth - 1 }
        : { kind: 'move', thing: said.thing };
    default:
      return null;
  }
}

/** Every mark of the wiring as it is drawn, those that matter most first. */
export function wiringMarksOf(drawn: WiringDrawn, spots: Spots): readonly WiringMark[] {
  const offered = drawn.look === 'offer';
  const { editable } = drawn;
  return marksLaid(drawn, spots).map((mark) => {
    const foot = footOfMark(mark.said, offered);
    return { ...mark, opens: foot !== null && footOpens(foot, { stands: !offered, editable }) };
  });
}

function marksLaid(drawn: WiringDrawn, spots: Spots): readonly Laid[] {
  const { here, look, hand, strings, cables, no, dots, pits, dark, free } = drawn;
  const stops: readonly Laid[] =
    no === null
      ? []
      : [
          {
            ...{ ...BARE, key: 'no', at: no.at, tone: 'red' as const },
            said: { of: 'no' as const, why: no.why },
          },
        ];
  if (!here) return stops;
  const inHand = strings.some(({ picked }) => picked) || cables.some(({ picked }) => picked);
  const things = thingMarks(drawn);
  const rests = !inHand && hand !== 'carry' && hand !== 'dig';
  return [
    ...stops,
    ...dots.map(({ at, nth, fresh }) => ({
      ...{ ...BARE, key: `dot:${nth}:${fresh ? 'new' : 'own'}:${at.east}:${at.up}`, at },
      said: { of: 'dot' as const, nth: nth + 1 },
    })),
    ...boxMarks(drawn),
    ...things.filter(({ nearM }) => nearM === null),
    ...pits.map((pit) => ({
      ...{ ...BARE, key: `pit:${pit.of}`, at: overPit(pit) },
      said: { of: 'pit' as const, earthed: pit.of },
    })),
    // Panels in shade say so once; the string they are on then needs no numbers.
    ...(dark.length > 0 ? amberMark(dark, spots, { of: 'shade' }) : numberMarks(drawn, spots)),
    ...(hand === 'carry' ? [] : amberMark(free, spots, { of: 'free', panels: free.length })),
    ...(rests && look === 'wiring'
      ? [...stringMarks(drawn, spots), ...partMarks(drawn, spots)]
      : []),
    ...things.filter(({ nearM }) => nearM !== null),
    ...sunMarks(drawn),
  ];
}
