'use client';
import type { StudioScreen, WalksScreen } from '@raylinea/data/react';
import type { ModelPoint, ScreenProjector } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable } from '@raylinea/ui';
import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import type { StudioDrive } from './camera-drive';
import type { WalkHandlesFeed } from './StudioSteelWalkways';
import { steelTapFirst } from './steel-marks-tap';

/**
 * The ends and corners of the walkway being shaped, over the 3D: each a round
 * handle a finger reaches (44 px), pulled across the roof at the walkway's own height; a *T* where it joins
 * another; the point a split cuts at; the points tapped while one is drawn. They keep to the walkway as the view moves, placed each
 * frame without a render. The arrow keys move a handle 5 cm, with Shift 1 cm; each release is one Undo,
 * and a pull the phone takes away puts the point back.
 */

const NUDGE_M = 0.05;
const FINE_M = 0.01;
const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

/** One mark over the 3D: a handle to pull, a join, or a point drawn. */
interface Spot {
  readonly key: string;
  readonly at: ModelPoint;
  readonly kind: 'handle' | 'join' | 'dot' | 'cut';
  readonly index: number;
}

type HandlesStudio = Pick<StudioScreen, 'step' | 'steel' | 'steelDrawn'>;

export function StudioSteelWalkHandles({
  studio,
  feed,
  drive,
  words,
}: {
  studio: HandlesStudio;
  feed: RefObject<WalkHandlesFeed | null>;
  drive: RefObject<StudioDrive | null>;
  words: StudioCanvasWords;
}) {
  const drawn = studio.steelDrawn.walks;
  const { moves } = studio.steel.walks;
  const spots = useMemo(
    (): readonly Spot[] => [
      ...drawn.handles.map(({ index, at, join }) => ({
        key: join ? `t${at.east},${at.north}` : `h${index}`,
        at,
        kind: join ? ('join' as const) : ('handle' as const),
        index,
      })),
      ...(drawn.draft ?? []).map((at, index) => ({
        key: `d${at.east},${at.north}`,
        at,
        kind: 'dot' as const,
        index,
      })),
      ...(drawn.cut === null
        ? []
        : [{ key: 'cut', at: drawn.cut, kind: 'cut' as const, index: -1 }]),
    ],
    [drawn],
  );
  const nodes = useRef(new Map<string, HTMLElement>());
  const placed = useRef<readonly Spot[]>([]);
  useLayoutEffect(() => {
    placed.current = spots;
  }, [spots]);
  useImperativeHandle(
    feed,
    () => ({
      frame(screen: ScreenProjector) {
        for (const { key, at } of placed.current) {
          const node = nodes.current.get(key);
          if (node === undefined) continue;
          const p = screen(at.east, at.up, -at.north);
          node.dataset.hidden = String(p === null);
          if (p !== null) node.style.transform = `translate(${p.x}px, ${p.y}px)`;
        }
      },
    }),
    [],
  );
  const holding = useRef<{ index: number; up: number } | null>(null);
  const own = words.steel.walks.shape;
  const keep = (key: string) => (node: HTMLElement | null) => {
    if (node === null) nodes.current.delete(key);
    else nodes.current.set(key, node);
  };
  const onDown = (index: number, up: number) => (event: PointerEvent<HTMLSpanElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drive.current?.hold(true);
    holding.current = { index, up };
    moves.press(index);
  };
  const onMove = (event: PointerEvent<HTMLSpanElement>) => {
    const held = holding.current;
    if (held === null) return;
    const to = drive.current?.groundAt(event.clientX, event.clientY, held.up) ?? null;
    if (to !== null) moves.pull(held.index, to);
  };
  const onUp = (kept: boolean) => () => {
    if (holding.current === null) return;
    holding.current = null;
    drive.current?.hold(false);
    if (kept) moves.letGo();
    else moves.putBack();
  };
  const onKey = (index: number, at: ModelPoint) => (event: KeyboardEvent<HTMLSpanElement>) => {
    const way = ARROWS[event.key];
    if (way === undefined) return;
    event.preventDefault();
    const by = event.shiftKey ? FINE_M : NUDGE_M;
    moves.press(index);
    moves.pointTo(index, { east: at.east + way[0] * by, north: at.north + way[1] * by });
  };
  // The pull and the keys sit on the spot round the handle; the handle itself is the finger's target.
  const gripOf = (index: number, at: ModelPoint) => ({
    onPointerDown: onDown(index, at.up),
    onPointerMove: onMove,
    onPointerUp: onUp(true),
    onPointerCancel: onUp(false),
    onKeyDown: onKey(index, at),
  });
  if (studio.step !== 'structure' || spots.length === 0) return null;
  return (
    <div className="hg-walks-handles">
      {spots.map(({ key, at, kind, index }) =>
        kind === 'handle' ? (
          <span
            key={key}
            ref={keep(key)}
            className="hg-walks-spot"
            data-hidden="true"
            {...gripOf(index, at)}
          >
            <Pressable
              className="hg-walks-handle"
              accessibilityLabel={own.point(index + 1)}
              ripple="none"
            >
              <span className="hg-walks-handle-ring" />
            </Pressable>
          </span>
        ) : (
          <span key={key} ref={keep(key)} className="hg-walks-spot" data-hidden="true">
            {kind === 'join' ? (
              <span className="hg-walks-join" role="img" aria-label={own.join} />
            ) : (
              <span
                className={kind === 'cut' ? 'hg-walks-cut' : 'hg-walks-dot'}
                aria-hidden="true"
              />
            )}
          </span>
        ),
      )}
    </div>
  );
}

type Tap = (x: number, y: number) => void;

/**
 * Where a tap on the map goes in the Structure step: while taps mark a thing of the floor, theirs alone;
 * while the walkways are open, a point drawn or a walkway picked; while Rain shows, a drain on a slab;
 * then a bar of the steel within a finger; at rest, a walkway no bar took; then the map.
 */
export function walkTaps(
  studio: Pick<StudioScreen, 'step' | 'steel'>,
  drive: RefObject<StudioDrive | null>,
  sizes: Parameters<typeof steelTapFirst>[0],
  mapTap: Tap,
): Tap {
  const here = studio.step === 'structure';
  const walks: WalksScreen | null = here ? studio.steel.walks : null;
  const roofs = here ? studio.steel.roofs : null;
  const tapped = (x: number, y: number) => (heightM: number) =>
    drive.current?.groundAt(x, y, heightM) ?? null;
  const atRest = steelTapFirst(sizes, (x, y) => {
    if (walks !== null && walks.open === null && walks.count > 0 && walks.moves.tapAt(tapped(x, y)))
      return;
    mapTap(x, y);
  });
  const weather = here ? studio.steel.weather : null;
  return (x, y) => {
    // Taps that mark the floor take every tap while they run, on a roof or not.
    if (roofs?.tap != null && roofs.moves.tapAt(tapped(x, y))) return;
    if (walks?.open != null && walks.moves.tapAt(tapped(x, y))) return;
    // While Rain shows, a tap on a slab's floor sets a drain there (`W05`).
    if (weather?.on === 'rain' && weather.moves.tapAt(tapped(x, y))) return;
    atRest(x, y);
  };
}
