'use client';
import {
  type PanelRowShown,
  panelSpotsOf,
  pinMark,
  type StudioScreen,
  useViewCalm,
  type WiringMark,
  type WiringMarkLaid,
  wiringMarksLaid,
  wiringMarksOf,
} from '@raylinea/data/react';
import type { CameraPose, ModelPoint, ScreenBox, ScreenProjector } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph } from '@raylinea/ui';
import {
  type RefObject,
  useImperativeHandle,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { aboutSaid } from '../approval-said';
import { stringTintStyle } from '../constants';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { useSaidWith } from '../hooks/use-said-with';
import { useWiringFigures } from '../hooks/use-wiring-figures';
import { keptOf, lensUpOf, standOf } from './steel-marks-lines';
import { type MarkMeasure, markMeasureOf } from './steel-marks-say';
import { hidesFrom } from './wiring-facing';
import { type WiringMarksHandle, wiringMarksStand } from './wiring-marks-handle';
import { wiringMarkAct, wiringMarkGlyph, wiringMarkSay } from './wiring-marks-say';

/**
 * The marks over the wiring: each string's number, the numbers of the
 * string in hand, the inverters, the meter, the white dots of a cable and the sun on the walls. They go
 * with the house while the view moves, and settle again once it stands.
 */

const NONE: readonly WiringMarkLaid[] = [];
const NO_ROWS: readonly PanelRowShown[] = [];
/** A finger that comes down this near to a tag means it. */
const FINGER_PX = 8;
/** A tag's height where the page sets none. */
const TAG_PX = 28;

interface Seen {
  readonly screen: ScreenProjector | null;
  readonly size: { readonly width: number; readonly height: number };
  readonly pose: CameraPose | null;
  readonly stand: string;
}

const NOTHING: Seen = { screen: null, size: { width: 0, height: 0 }, pose: null, stand: '' };

/** A tag's circle with its string's number, or its glyph; its words beside it. */
function Inside({ mark: { said, tone }, text }: Pick<WiringMarkLaid, 'mark' | 'text'>) {
  const glyph = wiringMarkGlyph(said);
  return (
    <>
      {said.of === 'string' ? <span className="hg-wiring-tag-nth">{said.nth}</span> : null}
      {glyph === null ? null : <ShellGlyph name={glyph} size="sm" tone="current" />}
      {text}
      {said.of === 'string' && tone === 'red' ? (
        <ShellGlyph name="alert-triangle" size="sm" tone="current" />
      ) : null}
    </>
  );
}

const kindOf = ({ said, tone }: WiringMark): string =>
  tone !== null && said.of !== 'panel' ? tone : said.of;

export function StudioWiringMarks({
  handle,
  studio,
  words,
  free,
  desktop,
}: {
  handle: RefObject<WiringMarksHandle | null>;
  studio: Pick<
    StudioScreen,
    'wiring' | 'wiringDrawn' | 'panelsDrawn' | 'units' | 'view' | 'shown' | 'scene' | 'result'
  >;
  words: StudioCanvasWords;
  /** The room the bars and the tools take over the map. */
  free: ChromeRoom;
  desktop: boolean | null;
}) {
  const { wiring, wiringDrawn: drawn, panelsDrawn } = studio;
  const flat = studio.view === 'top';
  const phone = desktop === false;
  const say = useWiringFigures(studio.units);
  const layer = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const calm = useViewCalm();
  const rows = drawn.here ? panelsDrawn.rows : NO_ROWS;
  const spots = useMemo(() => panelSpotsOf(rows), [rows]);
  const { shown: signs, pin } = studio.result.approval;
  const said = useSaidWith(words, studio.units, signs);
  const named = pin === null ? null : aboutSaid(pin.named, said);
  const marks = useMemo(() => {
    const wired = wiringMarksOf(drawn, spots);
    return pin === null || named === null ? wired : [pinMark(named, pin.at), ...wired];
  }, [drawn, spots, pin, named]);
  const text = useMemo(() => wiringMarkSay(words.wiring, say, phone), [words, say, phone]);
  const kept = useMemo<readonly ScreenBox[]>(() => keptOf(free), [free]);
  const [laid, setLaid] = useState<readonly WiringMarkLaid[]>(NONE);
  const seen = useRef<Seen>(NOTHING);
  const measure = useRef<MarkMeasure | null>(null);

  const screenAt = (screen: ScreenProjector) => (at: ModelPoint) =>
    screen(at.east, flat ? 0 : at.up, -at.north);
  /** Lay the marks again for the view as it stands now. */
  const lay = () => {
    const { screen, size, pose } = seen.current;
    if (screen === null || pose === null || marks.length === 0) {
      setLaid((now) => (now.length === 0 ? now : NONE));
      return;
    }
    measure.current = markMeasureOf(layer.current, measure.current);
    const { widthOf, tall } = measure.current;
    const { position: eye } = pose;
    const from = { east: eye.x, north: -eye.z, up: eye.y };
    const view = {
      ...{ w: size.width, h: size.height, keep: kept, tagH: tall ?? TAG_PX },
      ...{ eye: from, hides: hidesFrom(studio, from) },
      focalPx: (lensUpOf(pose) * size.height) / 2,
      screenOf: screenAt(screen),
    };
    setLaid(wiringMarksLaid(marks, view, text, widthOf));
  };
  /** While the view moves, each mark goes with its point of the house. */
  const follow = () => {
    const { screen } = seen.current;
    if (screen === null) return;
    const at = screenAt(screen);
    for (const { mark, from } of laid) {
      const node = nodes.current.get(mark.key);
      if (node === undefined) continue;
      const now = at(mark.at);
      node.style.visibility = now === null ? 'hidden' : '';
      if (now !== null)
        node.style.transform = `translate(${now.x - from.x}px, ${now.y - from.y}px)`;
    }
  };
  const latest = useRef({ lay, follow, moved: calm.moved, laid });
  useInsertionEffect(() => {
    latest.current = { lay, follow, moved: calm.moved, laid };
  });
  useImperativeHandle(
    handle,
    () => ({
      frame(screen, size, pose) {
        const stand = standOf(pose, size);
        const moved = stand !== seen.current.stand;
        const { position, quaternion, projection } = pose;
        // The camera is one object that moves: its place and its lens are kept as they stand now.
        const now = { position: { ...position }, quaternion: { ...quaternion } };
        const kept = { ...now, projection: Array.from(projection) };
        seen.current = { screen, size, stand, pose: moved ? kept : seen.current.pose };
        if (!moved) return;
        latest.current.follow();
        latest.current.moved();
      },
      now: () => {
        const box = layer.current?.getBoundingClientRect();
        const { screen } = seen.current;
        return box === undefined || screen === null
          ? null
          : { screen, left: box.left, top: box.top };
      },
      tagAt: ({ x, y }, touch) => {
        const by = touch ? FINGER_PX : 0;
        const met = latest.current.laid.find(({ box, quiet }) => {
          if (quiet) return false;
          const beside = Math.max(box.x - x, x - box.x - box.w);
          return beside <= by && Math.max(box.y - y, y - box.y - box.h) <= by;
        });
        return met?.mark.said ?? null;
      },
    }),
    [],
  );
  // Laid again for new marks, words or room, and once the view has stood still; before the picture is shown,
  // so a mark goes with what a finger carries and each move is one picture.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each of these lays the marks anew
  useLayoutEffect(() => latest.current.lay(), [marks, text, kept, flat, calm.still]);
  // A mark laid anew stands where it was laid: what the moving view wrote on it goes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new laying clears it
  useLayoutEffect(() => {
    for (const node of nodes.current.values()) {
      node.style.transform = '';
      node.style.visibility = '';
    }
    latest.current.follow();
  }, [laid]);

  if (!wiringMarksStand(studio)) return null;
  // A thing in hand is carried by its tag too: the press goes on to the house.
  const holds = drawn.hand === 'carry' || drawn.hand === 'dig';
  return (
    <div ref={layer} className="hg-wiring-marks">
      {laid.map((one) => {
        const { mark, box, quiet, text: said } = one;
        const act = holds ? null : wiringMarkAct(mark, words.wiring, say, wiring.moves);
        const ends = mark.said.of === 'panel' && mark.said.end;
        return (
          <span
            key={mark.key}
            ref={(node) => {
              if (node === null) nodes.current.delete(mark.key);
              else nodes.current.set(mark.key, node);
            }}
            className="hg-wiring-mark"
            data-kind={kindOf(mark)}
            data-of={mark.said.of}
            data-quiet={quiet}
            data-picked={mark.picked}
            data-end={ends}
            style={{
              ...{ left: box.x, top: box.y, width: box.w, height: box.h },
              ...(mark.said.of === 'string' ? stringTintStyle(mark.said.nth) : {}),
            }}
          >
            <Inside mark={mark} text={said} />
            {act === null ? null : (
              <Pressable
                className="hg-wiring-mark-hit"
                accessibilityLabel={act.label}
                ripple="none"
                onPress={act.press}
              />
            )}
          </span>
        );
      })}
    </div>
  );
}
