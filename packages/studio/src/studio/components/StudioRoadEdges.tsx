'use client';
import type { RoadLook, RoadScreen } from '@raylinea/data/react';
import type { RoadEdgeLine, RoadGrip, RoadScreenPoint, SiteLineUp } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable } from '@raylinea/ui';
import { type PointerEvent, useEffect, useRef } from 'react';
import type { LiveLook } from '../hooks/use-street-viewer';
import { roadLineUpKeys } from './StudioRoadSheet';

/**
 * The room the grips need: the line-up edge keeps in from the photo's sides, so a grip is never cut
 * off, and two grips stand a touch target apart.
 */
const GRIP_ROOM = { fromSides: 24, apart: 48 };
const GRIPS = [0, 1] as const;

/** What the road view reads to draw the design on its photo. */
export type RoadDrawn = Pick<RoadScreen, 'draw' | 'lineUp' | 'moves'>;

const spot = (at: RoadScreenPoint) => `${at.x.toFixed(1)} ${at.y.toFixed(1)}`;
const pathOf = (lines: readonly RoadEdgeLine[]) =>
  lines.map((line) => `M${spot(line.a)}L${spot(line.b)}`).join('');

/** A drag of a grip: the grips as it began, the look and the line-up it began under. */
interface Held {
  readonly grips: readonly RoadGrip[];
  readonly which: number;
  readonly from: { readonly look: RoadLook; readonly lineUp: SiteLineUp };
  /** The finger's place on the grip, kept through the drag. */
  readonly off: RoadScreenPoint;
  last: SiteLineUp;
}

const ringsOf = (rings: readonly (readonly RoadScreenPoint[])[]) =>
  rings.map((ring) => `M${ring.map(spot).join('L')}Z`).join('');

const NOTHING = { lines: [], panels: [], lineUp: null } as const;

/** Puts each grip's mark at its place on the photo; a grip with no place is out of sight. */
function place(marks: readonly (HTMLSpanElement | null)[], grips: readonly RoadScreenPoint[]) {
  for (const which of GRIPS) {
    const mark = marks[which];
    const at = grips[which];
    if (mark == null) continue;
    mark.dataset.hidden = String(at === undefined);
    if (at !== undefined) {
      mark.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
    }
  }
}

/** A finger's place in the photo's box. */
function fingerIn(event: PointerEvent<HTMLElement>): RoadScreenPoint | null {
  const box = event.currentTarget.parentElement?.getBoundingClientRect();
  return box === undefined ? null : { x: event.clientX - box.left, y: event.clientY - box.top };
}

/**
 * The design on the street photo (part i; board frames 8 and 18): the panels a person
 * in the street would see, and each roof's top edge, on the sides that face the camera, drawn in the scene's own mark with a dark edge so it
 * reads on a pale wall or the sky. It follows the photo on every frame the person turns or zooms
 * it, so it is placed in the page itself, never rendered again. While the house is lined up, the
 * longest edge carries two grips: a drag of one moves the whole design under the photo.
 */
export function StudioRoadEdges({
  road,
  look,
  lining,
  words,
}: {
  road: RoadDrawn;
  look: LiveLook;
  /** The line-up sheet is open, for a person who may line the house up. */
  lining: boolean;
  words: StudioCanvasWords;
}) {
  const panels = useRef<SVGPathElement>(null);
  const casing = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const main = useRef<SVGPathElement>(null);
  const marks = useRef<(HTMLSpanElement | null)[]>([]);
  const shown = useRef<readonly RoadGrip[]>([]);
  const held = useRef<Held | null>(null);

  useEffect(() => {
    const draw = () => {
      const now = look.get();
      const hold = held.current;
      const drawn = now === null ? NOTHING : road.draw.edges(now, GRIP_ROOM, lining);
      const path = pathOf(drawn.lines);
      panels.current?.setAttribute('d', ringsOf(drawn.panels));
      casing.current?.setAttribute('d', path);
      line.current?.setAttribute('d', path);
      main.current?.setAttribute('d', pathOf(drawn.lineUp === null ? [] : [drawn.lineUp.line]));
      if (hold === null) shown.current = drawn.lineUp?.grips ?? [];
      // A grip in hand stays under the finger: it is drawn where the point it holds shows now.
      const inHand = now !== null && hold !== null ? road.draw.held(now, hold.grips) : null;
      place(marks.current, inHand ?? shown.current.map((grip) => grip.at));
    };
    draw();
    return look.subscribe(draw);
  }, [road.draw, look, lining]);

  const onDown = (which: number) => (event: PointerEvent<HTMLSpanElement>) => {
    const now = look.get();
    const grip = shown.current[which];
    const finger = fingerIn(event);
    if (now === null || grip === undefined || finger === null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = {
      grips: shown.current,
      which,
      from: { look: now, lineUp: road.lineUp },
      off: { x: finger.x - grip.at.x, y: finger.y - grip.at.y },
      last: road.lineUp,
    };
  };
  const onMove = (event: PointerEvent<HTMLSpanElement>) => {
    const hold = held.current;
    const finger = fingerIn(event);
    const grip = hold?.grips[hold.which];
    if (hold === null || grip === undefined || finger === null) return;
    const to = { x: finger.x - hold.off.x, y: finger.y - hold.off.y };
    hold.last = road.draw.dragged(hold.from, grip, to);
    road.moves.drag(hold.last, false);
  };
  const onUp = (saved: boolean) => () => {
    const hold = held.current;
    if (hold === null) return;
    held.current = null;
    // A drag the phone took away saves nothing: the design goes back where the drag began.
    road.moves.drag(saved ? hold.last : null, saved);
  };

  const gripActs = (which: number) => ({
    onPointerDown: onDown(which),
    onPointerMove: onMove,
    onPointerUp: onUp(true),
    onPointerCancel: onUp(false),
    onKeyDown: roadLineUpKeys(road, look),
  });

  return (
    <>
      <svg className="hg-road-edges" aria-hidden="true">
        <path ref={panels} className="hg-road-panels" />
        <path ref={casing} className="hg-road-edge-case" />
        <path ref={line} className="hg-road-edge-line" />
        <path ref={main} className="hg-road-edge-main" />
      </svg>
      {lining
        ? GRIPS.map((which) => (
            <span
              key={which}
              ref={(mark) => {
                marks.current[which] = mark;
              }}
              className="hg-road-grip"
              data-hidden="true"
              {...gripActs(which)}
            >
              <Pressable
                className="hg-road-grip-hit"
                accessibilityLabel={words.roadEdgeGrip}
                ripple="none"
              >
                <span className="hg-road-grip-dot" />
              </Pressable>
            </span>
          ))
        : null}
    </>
  );
}
