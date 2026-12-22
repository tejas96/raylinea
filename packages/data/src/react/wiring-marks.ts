import type { GroundPoint, ModelPoint, StringId } from '@raylinea/domain';
import { panelKey } from '@raylinea/domain';
import type { Earthed } from '@raylinea/domain/studio-kernel';
import { overPanel, type PanelSpot } from './panel-spots';
import type { InHand } from './use-wiring-move';
import type { BoxDrawn, DrawnTone, ThingDrawn, WiringDrawn } from './wiring-drawn';
import { wallRunsOf } from './wiring-wall-runs';

/** An inverter as its tag names it. */
export interface BoxTagged extends Pick<BoxDrawn, 'id' | 'nth' | 'kw'> {}

/** What a mark over the house says: the page has the words. */
export type WiringMarkSaid =
  | { readonly of: 'string'; readonly id: StringId; readonly nth: number; readonly panels: number }
  /** A panel's place in the string in hand; the first and the last carry the cable. */
  | { readonly of: 'panel'; readonly nth: number; readonly end: boolean }
  | { readonly of: 'free'; readonly panels: number }
  /** One inverter, or those that stand too close to tell apart; `all` of the design. */
  | {
      readonly of: 'box';
      readonly boxes: readonly BoxTagged[];
      readonly all: number;
      readonly inside: boolean;
    }
  | {
      readonly of: 'thing';
      readonly what: ThingDrawn['what'];
      readonly thing: InHand;
      readonly guess: boolean;
    }
  | { readonly of: 'dot'; readonly nth: number }
  | { readonly of: 'pit'; readonly earthed: Earthed }
  | { readonly of: 'sun'; readonly hours: number }
  | { readonly of: 'no'; readonly why: NonNullable<WiringDrawn['no']>['why'] };

export interface WiringMark {
  readonly key: string;
  readonly said: WiringMarkSaid;
  readonly at: ModelPoint;
  /** On a wall: it shows only to an eye before the wall. */
  readonly out: GroundPoint | null;
  readonly tone: DrawnTone;
  readonly picked: boolean;
  /** A name that shows only where its thing is this tall on the screen; `null` shows from far too. */
  readonly nearM: number | null;
}

/** How far over a panel, over a case and over an earth pit its mark stands, in metres. */
const OVER_PANEL_M = 0.3;
const NUMBER_M = 0.1;
const OVER_CASE_M = 0;
const OVER_COVER_M = 0.2;
const OVER_PIT_M = 0.6;
const HALF = 0.5;

type Spots = ReadonlyMap<string, PanelSpot>;
type Bare = Omit<WiringMark, 'key' | 'said' | 'at'>;
const BARE: Bare = { out: null, tone: null, picked: false, nearM: null };

/** Over a case, clear of the cover of one that has its own stand. */
const overCase = ({ pose, size }: Pick<BoxDrawn, 'pose' | 'size'>): ModelPoint => ({
  ...pose.middle,
  up: pose.middle.up + size.highM * HALF + (pose.stands ? OVER_COVER_M : OVER_CASE_M),
});

/** Each string's number and its panels, on the middle of its panels. */
const stringMarks = ({ strings }: WiringDrawn, spots: Spots): readonly WiringMark[] =>
  strings.flatMap(({ id, nth, panels, tone }) => {
    const middle = panels[Math.floor(panels.length / 2)];
    const spot = middle === undefined ? undefined : spots.get(panelKey(middle));
    if (spot === undefined) return [];
    const said = { of: 'string' as const, id, nth, panels: panels.length };
    return [{ ...BARE, key: `string:${id}`, said, at: overPanel(spot, OVER_PANEL_M), tone }];
  });

/** The numbers of the string in hand, in the order the current walks it; its two ends stand before the rest. */
const numberMarks = ({ strings }: WiringDrawn, spots: Spots): readonly WiringMark[] =>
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

function freeMark({ free }: WiringDrawn, spots: Spots): readonly WiringMark[] {
  const [first] = free;
  const spot = first === undefined ? undefined : spots.get(panelKey(first));
  if (spot === undefined) return [];
  const said = { of: 'free' as const, panels: free.length };
  return [{ ...BARE, key: 'free', said, at: overPanel(spot, OVER_PANEL_M), tone: 'amber' }];
}

const boxMarks = ({ boxes }: WiringDrawn): readonly WiringMark[] =>
  boxes.map((box) => {
    const { id, nth, kw, tone, picked, pose } = box;
    const said = { of: 'box' as const, boxes: [{ id, nth, kw }], all: boxes.length };
    return {
      ...{ ...BARE, key: `box:${id}`, at: overCase(box), tone, picked },
      said: { ...said, inside: pose.inside },
    };
  });

/** The meter that is only guessed, or that is moved now, says its name from far; the rest from near. */
const thingMarks = ({ things, look, hand }: WiringDrawn): readonly WiringMark[] =>
  things.map((stands) => {
    const { key, what, thing, guess, picked, size } = stands;
    const far = what === 'meter' && ((look === 'offer' && guess) || hand === 'carry');
    return {
      ...{ ...BARE, key, at: overCase(stands), picked, nearM: far ? null : size.highM },
      said: { of: 'thing', what, thing, guess: guess && look === 'offer' },
    };
  });

/** Every mark of the wiring as it is drawn, those that matter most first. */
export function wiringMarksOf(drawn: WiringDrawn, spots: Spots): readonly WiringMark[] {
  const { here, look, hand, strings, cables, no, dots, pits, walls } = drawn;
  if (!here) return [];
  const inHand = strings.some(({ picked }) => picked) || cables.some(({ picked }) => picked);
  const rests = !inHand && hand !== 'carry' && hand !== 'dig';
  return [
    ...(no === null
      ? []
      : [
          {
            ...{ ...BARE, key: 'no', at: no.at, tone: 'red' as const },
            said: { of: 'no' as const, why: no.why },
          },
        ]),
    ...dots.map(({ at, nth, fresh }) => ({
      ...{ ...BARE, key: `dot:${nth}:${fresh ? 'new' : 'own'}:${at.east}:${at.up}`, at },
      said: { of: 'dot' as const, nth: nth + 1 },
    })),
    ...boxMarks(drawn),
    ...pits.map(({ of, at }) => ({
      ...{ ...BARE, key: `pit:${of}`, at: { ...at, up: OVER_PIT_M } },
      said: { of: 'pit' as const, earthed: of },
    })),
    ...numberMarks(drawn, spots),
    ...(hand === 'carry' ? [] : freeMark(drawn, spots)),
    ...(rests && look === 'wiring' ? stringMarks(drawn, spots) : []),
    ...thingMarks(drawn),
    ...(walls === null ? [] : wallRunsOf(walls))
      .filter(({ said }) => said)
      .map(({ key, at, out, hours }) => ({
        ...{ ...BARE, key: `sun:${key}`, at, out },
        said: { of: 'sun' as const, hours: Math.round(hours) },
      })),
  ];
}
