'use client';
import {
  type SteelPlanSize,
  type SteelPlanView,
  type SteelPoint,
  steelPlanLaid,
} from '@raylinea/data/react';
import type { MarkAsk, MeasurementSystem, ScreenPoint } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { ThemePalette } from '@raylinea/theme';
import { useFormat } from '@raylinea/ui';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { type Group, Vector3 } from 'three';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { lengthLook } from './StudioObjectMarks';
import { StudioSteelWalkFree } from './StudioSteelWalkFree';
import type { SteelInScene } from './steel-in-scene';
import {
  barsKept,
  middleOf,
  moveFigure,
  phoneWide,
  sceneOf,
  screenOf,
  shifted,
  tickOf,
} from './steel-view-marks';

/**
 * What a view of the steel writes on the roof: the leg plan's tape lengths from its corner
 * (`P04`) — along the wall, in from it, on past its end, a diagonal — the corner's letter, the start
 * block's star and each leg's number; and the walk's free height to the lowest steel (`P07`). The plan's
 * figures are laid by the studio's one placing rule (`steelPlanLaid`): none covers another, a bar or a
 * line; one laid away from its line draws a thin line back to it; one with no room hides. A leg's number
 * names a point, so the cap on sizes never holds it back.
 */

/**
 * A figure's priority, after the corner: each leg's number beside its dot, small and first, as the
 * corner's letter; then the tape lengths; then the start block, which must show (`must`) and so takes a
 * place clear of them and their lines; the diagonal last.
 */
const PRIO = { leg: 1, along: 2, in: 2, on: 2, start: 3, diagonal: 4 } as const;
/**
 * The lengths along the wall stand off it by screen pixels, the first this far and each next one a
 * figure's height and its gaps further, so every figure keeps to its own line at any zoom. Lengths in
 * from the wall on one line stand beside it by the same step, the shortest on the line itself.
 */
const ALONG_FIRST_PX = 20;
const ALONG_STEP_PX = 32;

/** How far a length stands off its line, px: along the wall from it, in from it beside one another. */
const offPxOf = (kind: SteelPlanSize['kind'], tier: number): number =>
  kind === 'along' ? ALONG_FIRST_PX + ALONG_STEP_PX * tier : ALONG_STEP_PX * tier;
/**
 * A leg's number stands at most this far from its dot, px, on a line if it must: farther, its thin line
 * would read as a length.
 */
const LEG_REACH_PX = 30;
/** A metre shorter than this on the screen is no scale to stand lengths off by. */
const LEAST_PX = 1e-3;

type Words = StudioCanvasWords['steel']['views'];

/** A figure of the plan: its words, the point it hangs on, and the length it names. */
interface PlanMark {
  readonly id: string;
  readonly text: string;
  readonly kind: 'size' | 'corner' | 'start' | 'leg';
  readonly at: SteelPoint;
  readonly a?: SteelPoint;
  readonly b?: SteelPoint;
  readonly prio: number;
  readonly always?: boolean;
  readonly must?: boolean;
  /** A length that stands off its line: its place off it, and the way (`off` or `back`). */
  readonly tier?: number;
  readonly sizeKind?: SteelPlanSize['kind'];
  readonly counted?: boolean;
  readonly reach?: number;
}

function usePlanMarks(plan: SteelPlanView, words: Words, units: MeasurementSystem): PlanMark[] {
  const format = useFormat();
  return useMemo(() => {
    const length = (metres: number) => format.steelLength(metres, units);
    // Each line its plain length: the legs' numbers stand on their own dots.
    const marks: PlanMark[] = plan.sizes.map((size, i) => ({
      id: `size-${i}`,
      text: length(size.metres),
      kind: 'size',
      at: middleOf(size.a, size.b),
      a: size.a,
      b: size.b,
      prio: PRIO[size.kind],
      ...(size.tier !== undefined && { tier: size.tier, sizeKind: size.kind }),
    }));
    if (plan.corner !== null)
      marks.push({
        id: 'corner',
        text: plan.corner.letter,
        kind: 'corner',
        at: plan.corner.at,
        prio: 0,
        always: true,
      });
    if (plan.start !== null) {
      const mm = plan.start.mm === null ? null : format.withUnit(plan.start.mm, 'mm');
      marks.push({
        id: 'start',
        text: words.plan.start(mm),
        kind: 'start',
        at: plan.start.at,
        prio: PRIO.start,
        must: true,
        counted: false,
      });
    }
    for (const leg of plan.legs)
      marks.push({
        id: `leg-${leg.n}`,
        text: String(leg.n),
        kind: 'leg',
        at: leg.at,
        prio: PRIO.leg,
        counted: false,
        reach: LEG_REACH_PX,
      });
    return marks;
  }, [plan, words, units, format]);
}

type Screen = (p: SteelPoint) => ScreenPoint | null;

/** How many metres one pixel is, off the wall at the corner, as the camera stands now; 0 with no corner. */
function metresAPixel(plan: SteelPlanView, screen: Screen): number {
  const { corner, off } = plan;
  const p = corner === null ? null : screen(corner.at);
  const q = corner === null || off === null ? null : screen(shifted(corner.at, off, 1));
  const px = p === null || q === null ? 0 : Math.hypot(q.x - p.x, q.y - p.y);
  return px < LEAST_PX ? 0 : 1 / px;
}

/** Each figure the eye sees, as the placing rule asks it, and the point it hangs on. */
function asksOf(
  marks: readonly PlanMark[],
  screen: Screen,
  moved: (mark: PlanMark, p: SteelPoint) => SteelPoint,
) {
  const asks: MarkAsk[] = [];
  const anchors = new Map<string, ScreenPoint>();
  for (const mark of marks) {
    const anchor = screen(mark.at);
    const a = screen(moved(mark, mark.a ?? mark.at));
    const b = mark.b === undefined ? undefined : screen(moved(mark, mark.b));
    if (anchor === null || a === null || b === null) continue;
    anchors.set(mark.id, anchor);
    const ends = b === undefined ? { a } : { a, b };
    const { id, text, prio, always, counted, must, reach } = mark;
    asks.push({ id, text, ...ends, prio, always, counted, must, reach });
  }
  return { asks, anchors };
}

/** The leg plan's lengths on the roof, and their figures placed clear of each other. */
function PlanMarks({
  plan,
  words,
  units,
  palette,
  free,
}: {
  plan: SteelPlanView;
  words: Words;
  units: MeasurementSystem;
  palette: ThemePalette;
  free: ChromeRoom;
}) {
  const marks = usePlanMarks(plan, words, units);
  const group = useRef<Group>(null);
  const figures = useRef(new Map<string, HTMLElement>());
  const tiers = useRef(new Map<number, Group>());
  const point = useRef(new Vector3()).current;
  const look = { lineWidth: lengthLook.widthPx, transparent: true, depthTest: false };
  // Dark lines read on the plain light floor the step draws, as a tape's lengths on a drawing.
  const ink = palette['scene-shade'];
  // Each drawn frame stands the lengths off their lines by the screen's pixels, then lays the figures
  // again from where the camera stands: none on another, a bar or a line.
  useFrame(({ camera, size }) => {
    const at = group.current;
    if (at === null) return;
    const screen = screenOf(at.matrixWorld, camera, size, point);
    const perPx = metresAPixel(plan, screen);
    const none = { east: 0, north: 0 };
    const wayOf = (kind: SteelPlanSize['kind']) =>
      (kind === 'along' ? plan.off : plan.back) ?? none;
    for (const [i, node] of tiers.current) {
      const size = plan.sizes[i];
      if (size === undefined) continue;
      const way = wayOf(size.kind);
      const k = offPxOf(size.kind, size.tier ?? 0) * perPx;
      node.position.set(way.east * k, 0, -way.north * k);
    }
    const moved = (mark: PlanMark, p: SteelPoint) =>
      mark.tier === undefined || mark.sizeKind === undefined
        ? p
        : shifted(p, wayOf(mark.sizeKind), offPxOf(mark.sizeKind, mark.tier) * perPx);
    const { asks, anchors } = asksOf(marks, screen, moved);
    const keep = barsKept(size, free);
    const phone = phoneWide(size);
    const placed = steelPlanLaid(asks, { w: size.width, h: size.height, keep, phone });
    for (const [id, node] of figures.current) moveFigure(node, placed.get(id), anchors.get(id));
  });
  return (
    <group ref={group}>
      {plan.sizes.map((size, i) => {
        const across = tickOf(size.a, size.b);
        return (
          <group
            // biome-ignore lint/suspicious/noArrayIndexKey: a length's place in the plan is its key
            key={i}
            ref={(node) => {
              if (node === null || size.tier === undefined) tiers.current.delete(i);
              else tiers.current.set(i, node);
            }}
          >
            <Line points={[sceneOf(size.a), sceneOf(size.b)]} color={ink} {...look} />
            {[size.a, size.b].map((end) => (
              <Line
                key={`${end.east},${end.north}`}
                points={[sceneOf(shifted(end, across, 1)), sceneOf(shifted(end, across, -1))]}
                color={ink}
                {...look}
              />
            ))}
          </group>
        );
      })}
      {marks.map((mark) => (
        <Html
          key={mark.id}
          position={[...sceneOf(mark.at)]}
          center
          zIndexRange={[...lengthLook.z]}
          className="hg-measure-mark"
        >
          <span
            ref={(node) => {
              if (node === null) figures.current.delete(mark.id);
              else figures.current.set(mark.id, node);
            }}
            className="hg-steel-plan-figure"
            data-kind={mark.kind}
            data-hidden="true"
          >
            {mark.text}
          </span>
        </Html>
      ))}
    </group>
  );
}

export function StudioSteelViewMarks({
  steel,
  palette,
  free,
}: {
  steel: SteelInScene;
  palette: ThemePalette;
  free: ChromeRoom;
}) {
  const { view, words, units } = steel;
  if (view === null) return null;
  const walkFree = view.camera?.kind === 'walk' ? view.camera.free : null;
  return (
    <>
      {view.plan === null ? null : (
        <PlanMarks plan={view.plan} {...{ words, units, palette, free }} />
      )}
      {walkFree === null ? null : (
        <StudioSteelWalkFree free={walkFree} room={free} {...{ words, units, palette }} />
      )}
    </>
  );
}
