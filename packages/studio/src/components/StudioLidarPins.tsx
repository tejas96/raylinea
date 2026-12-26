'use client';
import type { StudioScreen, SunlessStudio } from '@raylinea/data/react';
import type { PinLaid } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { useFrame } from '@react-three/fiber';
import { memo, type RefObject, useCallback, useRef, useState } from 'react';
import type { StudioDrive } from './StudioCameraRig';
import { useSunWords } from './StudioLidarKey';
import { type SceneScreen, screenOfFrame } from './scene-screen';

/** One pin's place in the scene: its spot on the roof's own top, at the top's height. */
export interface PinAnchor {
  readonly index: number;
  readonly east: number;
  readonly north: number;
  readonly topM: number;
}

/**
 * The controls a pin keeps off (L6): the head and what stands under it, the tools, the strip, the
 * rows, the sheets, the notes and the picked thing's bar. A pin whose number would stand on one is not drawn.
 */
const CONTROLS = [
  '.hg-lidar-head-start',
  '.hg-lidar-looks',
  '.hg-studio-compass',
  '.hg-sun-stands',
  '.hg-lidar-under',
  '.hg-studio-hint',
  '.hg-studio-tools button',
  '.hg-studio-zoom-pill',
  '.hg-time-strip',
  '.hg-studio-view-panel',
  '.hg-studio-bar',
  '.hg-roof-sheet',
  '.hg-studio-object-float',
  '.hg-lidar-sheet',
  '.hg-lidar-rows',
  '.hg-lidar-wipe-tag',
  '.hg-lidar-wipe-grip',
].join(', ');

/** How often the controls' boxes are read again while the view moves, in seconds. */
const CONTROLS_READ_S = 0.25;

/** A joined mark's roofs, as its key. */
const keyOf = (roofs: readonly number[]) => roofs.join(',');

/**
 * LiDAR's pins (the LiDAR board, frames 5–7): a dot on each drawn roof and a short
 * number over it — its height, or its sun a year in the key's unit with Sunlight; a roof the system
 * could not place carries the warning mark. A single pin takes no tap: the tap goes to its roof.
 * Close pins join into one mark, a real button that zooms in until they part. The page draws them;
 * the scene places them each frame (`LidarPinFollower`), by the domain's rule.
 */
export const StudioLidarPins = memo(function StudioLidarPins({
  studio,
  words,
  page,
  drive,
}: {
  studio: SunlessStudio;
  words: StudioCanvasWords;
  /** The pins' holder, which the scene places each frame, and the joined marks it last found. */
  page: {
    readonly holder: RefObject<HTMLDivElement | null>;
    readonly joined: readonly (readonly number[])[];
  };
  drive: RefObject<StudioDrive | null>;
}) {
  const { holder, joined } = page;
  const said = usePinWords(studio, words);
  const { lidar } = studio;
  const { view } = lidar;
  const shown = view.on && studio.view !== 'top' && lidar.scan === 'in';
  if (!shown) return null;
  const levels = studio.scene.levels;
  const pins = lidar.pins.flatMap((pin) => {
    const topM = levels[pin.index]?.topM;
    if (topM === undefined) return [];
    const { text, level } = said(pin, topM);
    return [{ ...pin, topM, text, level }];
  });
  // A tap on a joined mark: the view's middle to its roofs, nearer, until they part.
  const zoomOn = (roofs: readonly number[]) => {
    const members = pins.filter((pin) => roofs.includes(pin.index));
    if (members.length === 0) return;
    const mean = (of: (pin: (typeof members)[number]) => number) =>
      members.reduce((sum, pin) => sum + of(pin), 0) / members.length;
    drive.current?.zoomInOn({
      east: mean((pin) => pin.spot.east),
      north: mean((pin) => pin.spot.north),
      height: mean((pin) => pin.topM),
    });
  };
  return (
    <div ref={holder} className="hg-lidar-pins">
      {pins.map((pin) => (
        <span
          key={`dot-${pin.index}`}
          className="hg-lidar-pin-dot"
          data-dot={pin.index}
          data-warn={pin.warn}
          data-hidden="true"
          aria-hidden
        />
      ))}
      {pins.map((pin) => (
        <span
          key={pin.index}
          className="hg-lidar-pin"
          data-index={pin.index}
          data-picked={pin.picked}
          data-warn={pin.warn}
          data-bare={pin.text === '' && !pin.level}
          data-level={pin.level}
          data-hidden="true"
          aria-hidden
        >
          {pin.warn ? (
            <ShellGlyph name="alert-triangle" size="xs" tone="current" />
          ) : pin.level ? (
            <ShellGlyph name="check" size="xs" tone="current" />
          ) : null}
          {pin.text}
        </span>
      ))}
      {/* The joined tag's width at its longest, which the rule lays a joined mark by. */}
      <span className="hg-lidar-pin" data-ruler data-hidden="true" data-warn="true" aria-hidden>
        <ShellGlyph name="alert-triangle" size="xs" tone="current" />
        {words.lidarRoofsJoined(pins.length)}
      </span>
      {joined.map((roofs) => {
        const warn = pins.some((pin) => roofs.includes(pin.index) && pin.warn);
        const picked = pins.some((pin) => roofs.includes(pin.index) && pin.picked);
        return (
          <span
            key={keyOf(roofs)}
            className="hg-lidar-pin-join"
            data-roofs={keyOf(roofs)}
            data-hidden="true"
          >
            <Pressable
              className="hg-lidar-pin-press"
              accessibilityLabel={words.lidarRoofsJoined(roofs.length)}
              accessibilityHint={words.zoomIn}
              ripple="none"
              onPress={() => {
                zoomOn(roofs);
                // The mark parts into its pins and goes: the focus goes to the map it zoomed.
                holder.current?.parentElement
                  ?.querySelector<HTMLElement>('.hg-studio-scene')
                  ?.focus();
              }}
            >
              <span className="hg-lidar-pin" data-warn={warn} data-picked={picked} aria-hidden>
                {warn ? <ShellGlyph name="alert-triangle" size="xs" tone="current" /> : null}
                {words.lidarRoofsJoined(roofs.length)}
              </span>
            </Pressable>
          </span>
        );
      })}
    </div>
  );
});

/**
 * What a pin says: in Compare (L7) the roof's height against the scan — a tick where level, the gap
 * with its sign where not, its height where there is nothing to say; with Sunlight, its sun a year
 * in the key's one unit, which the key says once (L5), the dot alone until it is in (L31); else its
 * height.
 */
function usePinWords(studio: SunlessStudio, words: StudioCanvasWords) {
  const format = useFormat();
  const sun = useSunWords(words);
  const { view } = studio.lidar;
  const lengthOf = (metres: number) => format.roofHeight(metres, studio.units);
  return (pin: SunlessStudio['lidar']['pins'][number], topM: number) => {
    const height = lengthOf(topM - pin.groundM);
    const { gap } = pin;
    if (view.compare < 1) {
      if (gap === null) return { text: height, level: false };
      if (gap.kind === 'level') return { text: '', level: true };
      return {
        text: `${gap.metres > 0 ? '+' : '−'}${lengthOf(Math.abs(gap.metres))}`,
        level: false,
      };
    }
    if (view.look !== 'sunlight') return { text: height, level: false };
    // Each roof's figure carries its unit: a bare number on the map says nothing.
    return { text: pin.sun === null ? '' : sun.said(pin.sun), level: false };
  };
}

/** The pins' anchors: each pinned roof's spot at its top. */
export function pinAnchorsOf(
  pins: StudioScreen['lidar']['pins'],
  levels: StudioScreen['scene']['levels'],
): PinAnchor[] {
  return pins.flatMap((pin) => {
    const topM = levels[pin.index]?.topM;
    return topM === undefined ? [] : [{ index: pin.index, ...pin.spot, topM }];
  });
}

/**
 * The joined marks the page draws (L32): which pins join changes the page only when the joining
 * changes, never as a state write on each frame; the follower places what is drawn each frame.
 */
export function useJoinedPins() {
  const [joined, setJoined] = useState<readonly (readonly number[])[]>([]);
  const onJoined = useCallback((next: readonly (readonly number[])[]) => {
    setJoined((now) => (keysOf(now) === keysOf(next) ? now : next));
  }, []);
  return { joined, onJoined };
}

const keysOf = (marks: readonly (readonly number[])[]) => marks.map(keyOf).join(' ');

const show = (node: HTMLElement, at: { x: number; y: number } | null) => {
  node.dataset.hidden = String(at === null);
  if (at !== null) node.style.transform = `translate(-50%, -50%) translate(${at.x}px, ${at.y}px)`;
};

/** How many of the controls stand shown now: read with no layout, so on every frame. */
const shownControls = () =>
  [...document.querySelectorAll<HTMLElement>(CONTROLS)].filter(
    (control) => control.dataset.hidden !== 'true',
  ).length;

/** Each control's box on the pins' page, where a pin keeps off it. */
function keepOffOf(page: DOMRect) {
  return [...document.querySelectorAll<HTMLElement>(CONTROLS)].flatMap((control) => {
    const r = control.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || getComputedStyle(control).visibility === 'hidden') {
      return [];
    }
    const at = { x: r.left - page.left + r.width / 2, y: r.top - page.top + r.height / 2 };
    return [{ at, width: r.width, height: r.height }];
  });
}

/** Every pin, dot and joined mark of the page where the rule laid it; hidden where it laid none. */
function place(box: HTMLElement, laid: readonly PinLaid[]) {
  const alone = new Map<number, PinLaid>();
  const dots = new Map<number, { x: number; y: number }>();
  for (const mark of laid) {
    if (mark.roofs.length === 1) alone.set(mark.roofs[0] ?? -1, mark);
    mark.roofs.forEach((roof, k) => {
      const dot = mark.dots[k];
      if (dot !== undefined) dots.set(roof, dot);
    });
  }
  for (const node of box.querySelectorAll<HTMLElement>('.hg-lidar-pin[data-index]')) {
    const mark = alone.get(Number(node.dataset.index));
    show(node, node.dataset.bare === 'true' ? null : (mark?.at ?? null));
  }
  for (const node of box.querySelectorAll<HTMLElement>('[data-dot]')) {
    show(node, dots.get(Number(node.dataset.dot)) ?? null);
  }
  for (const node of box.querySelectorAll<HTMLElement>('[data-roofs]')) {
    show(node, laid.find((mark) => keyOf(mark.roofs) === node.dataset.roofs)?.at ?? null);
  }
}

/**
 * Places LiDAR's pins with the camera of the frame being drawn, by the domain's rule (`layPins`):
 * every size is measured here, the rule decides. A joining that changed is told once.
 */
export function LidarPinFollower({
  holder,
  anchors,
  screen,
  layPins,
  onJoined,
}: {
  holder: RefObject<HTMLDivElement | null>;
  anchors: readonly PinAnchor[];
  screen: SceneScreen;
  layPins: StudioScreen['lidar']['layPins'];
  onJoined: (joined: readonly (readonly number[])[]) => void;
}) {
  const told = useRef('');
  const controls = useRef<{ at: number; shown: number; boxes: ReturnType<typeof keepOffOf> }>({
    at: 0,
    shown: 0,
    boxes: [],
  });
  useFrame(({ camera, size, clock, invalidate }) => {
    const box = holder.current;
    if (box === null) return;
    const project = screenOfFrame(screen, camera, size);
    // The controls never move with the camera: their boxes are read again only after a while, so a
    // turning view lays no page out on each frame for them — or at once when one comes or goes (a
    // picked thing's bar), with one more frame so the pins move off it while the view stands still.
    const seconds = clock.elapsedTime;
    const shown = shownControls();
    const came = shown !== controls.current.shown;
    const stale = seconds - controls.current.at > CONTROLS_READ_S;
    if (came || stale || controls.current.boxes.length === 0) {
      controls.current = { at: seconds, shown, boxes: keepOffOf(box.getBoundingClientRect()) };
      if (came) invalidate();
    }
    const keepOff = controls.current.boxes;
    const widths = new Map<number, number>();
    let tagHeight = 0;
    for (const node of box.querySelectorAll<HTMLElement>('.hg-lidar-pin[data-index]')) {
      widths.set(Number(node.dataset.index), node.offsetWidth);
      tagHeight = node.offsetHeight;
    }
    const joinedWidth = box.querySelector<HTMLElement>('[data-ruler]')?.offsetWidth ?? 0;
    const asks = anchors.map((anchor) => ({
      roof: anchor.index,
      dot: project(anchor.east, anchor.topM, -anchor.north),
      width: widths.get(anchor.index) ?? 0,
    }));
    const room = { width: size.width, height: size.height, tagHeight, joinedWidth, keepOff };
    const laid = layPins(asks, room);
    place(box, laid);
    const joined = laid.filter((mark) => mark.roofs.length > 1).map((mark) => mark.roofs);
    const now = keysOf(joined);
    if (now !== told.current) {
      told.current = now;
      onJoined(joined);
    }
  });
  return null;
}
