import type { EarthPitStands, ModelPoint, WiringFoot } from '@raylinea/domain';
import type { BoxDrawn, ThingDrawn, WiringDrawn } from './wiring-drawn';
import { footOpens } from './wiring-foot-of';
import { BARE, type Laid, type Spots, type WiringMark, type WiringMarkSaid } from './wiring-mark';
import { amberMark, numberMarks, stringsAndParts } from './wiring-marks-strings';
import { hangsOn, wallRunsOf } from './wiring-wall-runs';

/** How far over a case and over an earth pit its mark stands, in metres. */
const OVER_CASE_M = 0;
const OVER_COVER_M = 0.2;
const OVER_PIT_M = 0.6;
const HALF = 0.5;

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

/** The inverters by name; while some of them are carried, those alone: the hand holds what is named. */
function boxMarks({ boxes, hand }: WiringDrawn): readonly Laid[] {
  const held = hand === 'carry' ? boxes.filter(({ picked }) => picked) : [];
  const middle = held[Math.floor((held.length - 1) / 2)];
  // A whole row in hand has one name: it goes as one.
  if (held.length > 1 && middle !== undefined) {
    const named = held.map(({ id, nth, kw, pose }) => ({
      ...{ id, nth, kw },
      inside: pose.inside,
    }));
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
    const { inside } = pose;
    const said = { of: 'box' as const, boxes: [{ id, nth, kw, inside }], all: boxes.length };
    return {
      ...{ ...BARE, key: `box:${id}`, at: overCase(box), face: pose.middle, tone, picked },
      said: {
        ...said,
        inside,
        number: !inside && boxes.length >= NUMBERS_FROM,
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
      const { key, what, guess, holds, picked, size, tone } = stands;
      const thing = stands.fresh ? null : stands.thing;
      const told = holds !== null && !('before' in holds);
      const far = picked || told || (what === 'meter' && (look === 'offer' || hand === 'carry'));
      return {
        ...{ ...BARE, key, at: overCase(stands), picked, tone, nearM: far ? null : size.highM },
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
      if (said.holds !== null && 'nth' in said.holds) {
        return { kind: 'board', board: said.holds.nth - 1 };
      }
      return said.thing === null ? null : { kind: 'move', thing: said.thing };
    default:
      return null;
  }
}

/** The red pin of a design sent back, over the thing that must change. */
export const pinMark = (name: string, at: ModelPoint): WiringMark => ({
  ...{ ...BARE, key: 'pin', at, tone: 'red', opens: false },
  said: { of: 'pin', name },
});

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
    // What is in hand is named before all that stands beside it.
    ...things.filter(({ picked }) => picked),
    ...boxMarks(drawn),
    ...things.filter(({ nearM, picked }) => nearM === null && !picked),
    ...pits.map((pit) => ({
      ...{ ...BARE, key: `pit:${pit.of}`, at: overPit(pit) },
      said: { of: 'pit' as const, earthed: pit.of },
    })),
    // Panels in shade say so once; the string they are on then needs no numbers.
    ...(dark.length > 0 ? amberMark(dark, spots, { of: 'shade' }) : numberMarks(drawn, spots)),
    ...(hand === 'carry' ? [] : amberMark(free, spots, { of: 'free', panels: free.length })),
    ...(rests && look === 'wiring' ? stringsAndParts(drawn, spots) : []),
    ...things.filter(({ nearM }) => nearM !== null),
    ...sunMarks(drawn),
  ];
}
