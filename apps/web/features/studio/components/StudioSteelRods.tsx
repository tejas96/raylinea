'use client';
import { type SteelDrawn, type SteelRodDrawn, steelPlanLaid } from '@raylinea/data/react';
import type { MarkAsk, ScreenPoint } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, type RefObject, useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, CylinderGeometry, MeshStandardMaterial, Vector3 } from 'three';
import { type PartPullHeld, useLegHeld } from '../hooks/steel-leg-held';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { inLayer } from './row-marks-layer';
import { sceneAt } from './scene-point';
import type { SteelInScene } from './steel-in-scene';
import { keptOf } from './steel-marks-lines';
import { moveFigure, phoneWide } from './steel-view-marks';

/**
 * The lightning rods in the Structure step: each on its own foot on the roof's
 * floor — never on the frame — with its earth strips across the roof to the edges of two sides and
 * down the walls to the ground. The rod open at the foot stands in the studio blue, and while a finger drags it,
 * where it would stand; its height is named at its top, by its number where the design has two or
 * more, and its earth wire along the nearest strip. The rod's own mast is the Panels step's (`StudioSafety`).
 */

/** Its foot: a small concrete block under the mast, this wide each way and this high. */
const FOOT_SIDE_M = 0.3;
const FOOT_HIGH_M = 0.12;
/** The mast's shape is one metre high and one wide: each rod scales it to its own. */
const UNIT_RADIUS = 0.5;
/** The picked mast, a little wider than the Panels step's, so the blue shows round it. */
const PICKED_M = 0.08;
const ROUND = 10;
/** The strip is drawn this wide on the screen, so it never thins away far off. */
const STRIP_PX = 2;
const PICKED_PX = 3;
/** An LA's strips, the nearest edge first. */
const WAYS = ['near', 'other'] as const;
const untouched = () => null;

type Point = readonly [number, number, number];

/** The rod's height is named this far over its top. */
const NAME_OVER_M = 0.3;

/** A word on the picked rod and the point it names, in the order the placing rule lays them. */
interface RodWord {
  readonly id: string;
  readonly at: Point;
  readonly text: string;
}

/**
 * The words on the picked rod: dark pills in the page's own layer. Each
 * drawn frame lays them by the studio's one placing rule (`steelPlanLaid`), as the sizes on the steel
 * are: inside the screen, clear of the bars and the tools over the map and of each other, so a phone
 * never cuts one at its edge.
 */
function RodWords({
  words,
  layer,
  room,
}: {
  words: readonly RodWord[];
  layer: RefObject<HTMLDivElement | null>;
  room: ChromeRoom;
}) {
  const nodes = useRef(new Map<string, HTMLSpanElement>());
  const point = useRef(new Vector3()).current;
  useFrame(({ camera, size }) => {
    const anchors = new Map<string, ScreenPoint>();
    const asks: MarkAsk[] = [];
    words.forEach(({ id, at, text }, prio) => {
      const node = nodes.current.get(id);
      point.set(...sceneAt(at[0], at[1], at[2])).project(camera);
      if (node === undefined || point.z < -1 || point.z > 1) return;
      const a = { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height };
      anchors.set(id, a);
      const box = { w: node.offsetWidth, h: node.offsetHeight };
      asks.push({ id, text, a, prio, always: true, counted: false, ...box });
    });
    const keep = keptOf(room);
    const phone = phoneWide(size);
    const placed = steelPlanLaid(asks, { w: size.width, h: size.height, keep, phone });
    for (const [id, node] of nodes.current) moveFigure(node, placed.get(id), anchors.get(id));
  });
  const keepNode = (id: string) => (node: HTMLSpanElement | null) => {
    if (node === null) nodes.current.delete(id);
    else nodes.current.set(id, node);
  };
  return words.map(({ id, at, text }) => (
    <Html
      key={id}
      position={sceneAt(at[0], at[1], at[2])}
      center
      className="hg-steel-tap-mark"
      {...inLayer(layer)}
    >
      <span ref={keepNode(id)} className="hg-steel-tap-name" data-hidden="true">
        {text}
      </span>
    </Html>
  ));
}

/** A strip's run across the roof shorter than this is named on the wall, a little way down it. */
const RUN_LEAST_M = 1;
const DOWN_WALL_M = 1.2;

/** Where the earth wire is named: halfway along its run across the roof, or down the wall from the edge. */
const wireAt = (strip: readonly Point[]): Point => {
  const [a, b, c] = strip;
  if (a === undefined) return [0, 0, 0];
  if (b === undefined) return a;
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= RUN_LEAST_M || c === undefined)
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return [b[0], b[1], Math.max(c[2], b[2] - DOWN_WALL_M)];
};

/** A rod where a drag would put it: its foot moved, with the ends of its strips there. */
function movedOf(rod: SteelRodDrawn, part: PartPullHeld | null): SteelRodDrawn {
  if (part === null || part.facts.kind !== 'rod' || part.way === null || !rod.picked) return rod;
  const [we, wn] = part.facts.ways[part.way]?.way ?? [0, 0, 0];
  const by = (p: Point): Point => [p[0] + we * part.by, p[1] + wn * part.by, p[2]];
  return {
    ...rod,
    foot: by(rod.foot),
    strips: rod.strips.map((strip) => strip.map((p, i) => (i === 0 ? by(p) : p))),
  };
}

export const StudioSteelRods = memo(function StudioSteelRods({
  rods,
  palette,
  words,
  layer,
  room,
}: {
  rods: SteelDrawn['rods'];
  palette: ThemePalette;
  words: SteelInScene['rod'];
  /** The page's layer the words are written into. */
  layer: RefObject<HTMLDivElement | null>;
  /** The bars and tools over the map: no word stands under one. */
  room: ChromeRoom;
}) {
  const { part } = useLegHeld();
  const shapes = useMemo(
    () => ({
      foot: new BoxGeometry(FOOT_SIDE_M, FOOT_HIGH_M, FOOT_SIDE_M),
      mast: new CylinderGeometry(UNIT_RADIUS, UNIT_RADIUS, 1, ROUND),
    }),
    [],
  );
  const looks = useMemo(
    () => ({
      foot: new MeshStandardMaterial({ color: palette['scene-roof-concrete'], roughness: 0.9 }),
      picked: new MeshStandardMaterial({ color: palette['scene-line'], roughness: 0.4 }),
    }),
    [palette],
  );
  useEffect(
    () => () => {
      for (const each of Object.values(shapes)) each.dispose();
    },
    [shapes],
  );
  useEffect(
    () => () => {
      for (const each of Object.values(looks)) each.dispose();
    },
    [looks],
  );
  return (
    <group name="steel-rods">
      {rods.map((drawn) => {
        const rod = movedOf(drawn, part);
        const [e, n, u] = rod.foot;
        return (
          <group key={rod.id}>
            <mesh
              geometry={shapes.foot}
              material={rod.picked ? looks.picked : looks.foot}
              position={sceneAt(e, n, u + FOOT_HIGH_M / 2)}
              castShadow
              raycast={untouched}
            />
            {rod.picked ? (
              <mesh
                geometry={shapes.mast}
                material={looks.picked}
                position={sceneAt(e, n, u + rod.heightM / 2)}
                scale={[PICKED_M, rod.heightM, PICKED_M]}
                raycast={untouched}
              />
            ) : null}
            {WAYS.map((way, i) => {
              const strip = rod.strips[i];
              return strip === undefined ? null : (
                <Line
                  key={way}
                  points={strip.map((p) => sceneAt(p[0], p[1], p[2]))}
                  color={palette[rod.picked ? 'scene-line' : 'scene-roof-galvanised']}
                  lineWidth={rod.picked ? PICKED_PX : STRIP_PX}
                />
              );
            })}
            {rod.picked ? (
              <RodWords
                words={[
                  {
                    id: 'height',
                    at: [e, n, u + rod.heightM + NAME_OVER_M],
                    text: words.mark(rod.n, rod.heightM),
                  },
                  { id: 'wire', at: wireAt(rod.strips[0] ?? []), text: words.wire },
                ]}
                {...{ layer, room }}
              />
            ) : null}
          </group>
        );
      })}
    </group>
  );
});
