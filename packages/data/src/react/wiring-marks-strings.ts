import { panelKey } from '@raylinea/domain';
import { overPanel, type PanelSpot } from './panel-spots';
import type { StringDrawn, WiringDrawn } from './wiring-drawn';
import { BARE, type Laid, type Spots, type WiringMarkSaid } from './wiring-mark';

/** The marks over the panels (`T-M05-006`): the strings, their numbers, the parts under some, and what is amber. */

/** How far over a panel its mark stands, in metres. */
const OVER_PANEL_M = 0.3;
const NUMBER_M = 0.1;

/** Where a string's tag may stand along its panels: the middle first, its ends last. */
const ALONG = [1 / 2, 1 / 4, 3 / 4, 0, 1] as const;

type Panels = StringDrawn['panels'];
const spotsOf = (panels: Panels, spots: Spots) =>
  panels.flatMap((panel) => spots.get(panelKey(panel)) ?? []);
const along = (panels: Panels, spots: Spots) =>
  spotsOf(
    ALONG.flatMap(
      (share) => panels[Math.min(Math.floor(panels.length * share), panels.length - 1)] ?? [],
    ),
    spots,
  );

/** Each string's number and its panels, at the first of `places` that has the room. */
const stringMarks = (
  strings: WiringDrawn['strings'],
  places: (string: StringDrawn) => ReturnType<typeof along>,
): readonly Laid[] =>
  strings.flatMap((string) => {
    const { id, nth, panels, tone } = string;
    const [at, ...also] = places(string).map((spot) => overPanel(spot, OVER_PANEL_M));
    if (at === undefined) return [];
    const said = { of: 'string' as const, id, nth, panels: panels.length };
    return [{ ...BARE, key: `string:${id}`, said, at, also, tone }];
  });

/** The numbers of the string in hand, in the order the current walks it; its two ends stand before the rest. */
export const numberMarks = ({ strings }: WiringDrawn, spots: Spots): readonly Laid[] =>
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

/**
 * The strings, and the round marks of the parts under their panels: a string's tag stands over its other
 * panels, the farthest from those first, so what was put under some is seen. One with a part under each
 * panel keeps its tag first.
 */
export function stringsAndParts(drawn: WiringDrawn, spots: Spots): readonly Laid[] {
  const under = new Set(drawn.parts.map(panelKey));
  const has = (panel: Panels[number]) => under.has(panelKey(panel));
  const full = drawn.strings.filter(({ panels }) => panels.every(has));
  const rest = drawn.strings.filter((string) => !full.includes(string));
  const clear = ({ panels }: StringDrawn) => {
    const parts = spotsOf(panels.filter(has), spots);
    const places = along(
      panels.filter((panel) => !has(panel)),
      spots,
    );
    const farOf = ({ at }: PanelSpot) =>
      Math.min(
        ...parts.map((part) => Math.hypot(part.at.east - at.east, part.at.north - at.north)),
      );
    return parts.length === 0 ? places : places.sort((a, b) => farOf(b) - farOf(a));
  };
  return [
    ...stringMarks(full, ({ panels }) => along(panels, spots)),
    ...partMarks(drawn, spots),
    ...stringMarks(rest, clear),
  ];
}

/** One amber tag for all of `panels`, at the first of them and over them all. */
export function amberMark(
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
