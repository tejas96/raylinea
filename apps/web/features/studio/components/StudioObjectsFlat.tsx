'use client';
import type { ObjectShown } from '@raylinea/data/react';
import { type GroundPoint, OBJECT_FAMILIES, OBJECT_KIND_FAMILY } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Line } from '@react-three/drei';
import { memo, useEffect, useMemo } from 'react';
import { type BufferGeometry, Shape, ShapeGeometry } from 'three';
import type { ObjectsInScene } from './objects-bar-note';
import { drawnKeyOf, edgeSegments, flatFootprintOf, mergedFills } from './objects-flat-shapes';
import { ThingMarks } from './StudioObjectMarks';

/**
 * The things in the top view (owner 2026-12-05: "a 2D view like Reslink's, no 3D
 * thing in it"; owner 2026-12-09: one shape per thing, its edge in its family's colour): each lies
 * flat on the picture as its footprint, as every roof does there — a round thing and a tree a
 * circle, every other thing a rectangle at its turn, a neighbour its own outline — on the same see-
 * through dark glass, edged in its family's colour, its kind's icon in its middle
 * (`StudioObjectsOverlay`). A found thing not yet added is lighter, its edge sure or dashed to
 * check; the picked one is tinted and edged in the picked blue. A pole is its small base, and its
 * line's wires one line through its poles (`objectLinesOf`).
 */

/** Its fill and its edge lie a hair over the picture, under every mark (ring, band, length). */
const FILL_LIFT_M = 0.03;
const EDGE_LIFT_M = 0.04;
const LINE_LIFT_M = 0.035;
const FILL_ORDER = 2;
const EDGE_ORDER = 3;
/** The shared glass under every thing; a find waiting for an answer lighter still. */
const FILL_OPACITY = 0.5;
const FOUND_OPACITY = 0.3;
const PICKED_OPACITY = 0.3;
const EDGE_PX = 2;
const PICKED_EDGE_PX = 2.5;
const DASH_M = 0.35;
const DASH_GAP_M = 0.25;
/** A power line: its wire, and the soft glow round it. */
const WIRE_PX = 1.8;
const WIRE_GLOW_PX = 6;
const WIRE_GLOW_OPACITY = 0.22;

const familyColour = (palette: ThemePalette, thing: ObjectShown) =>
  palette[`scene-kind-${OBJECT_KIND_FAMILY[thing.kind]}`];

/**
 * Every thing not in hand, merged: their fills in two draws (added, and found waiting) and their
 * edges in one draw per family and look (sure, or dashed to check), worked again only when one
 * of them changes — never on a pointer move that changes only the thing in hand.
 */
const SteadyThings = memo(function SteadyThings({
  things,
  palette,
}: {
  things: readonly ObjectShown[];
  palette: ThemePalette;
}) {
  const key = things.map(drawnKeyOf).join(';');
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key holds what these are made of
  const drawn = useMemo(() => {
    const laid = things.map((thing) => ({ thing, corners: flatFootprintOf(thing) }));
    const of = (keep: (thing: ObjectShown) => boolean) =>
      laid.filter((each) => keep(each.thing)).map((each) => each.corners);
    const edges = OBJECT_FAMILIES.flatMap((family) =>
      [false, true].map((dashed) => ({
        family,
        dashed,
        points: edgeSegments(
          of((t) => OBJECT_KIND_FAMILY[t.kind] === family && (t.ring === 'check') === dashed),
          EDGE_LIFT_M,
        ),
      })),
    ).filter((edge) => edge.points.length > 0);
    return {
      added: mergedFills(of((t) => t.look !== 'glass')),
      found: mergedFills(of((t) => t.look === 'glass')),
      edges,
    };
  }, [key]);
  useEffect(
    () => () => {
      drawn.added.dispose();
      drawn.found.dispose();
    },
    [drawn],
  );
  const fill = (geometry: BufferGeometry, opacity: number) => (
    <mesh
      geometry={geometry}
      position-y={FILL_LIFT_M}
      rotation-x={-Math.PI / 2}
      renderOrder={FILL_ORDER}
    >
      <meshBasicMaterial
        color={palette['scene-sun-glass']}
        transparent
        opacity={opacity}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
  return (
    <group>
      {fill(drawn.added, FILL_OPACITY)}
      {fill(drawn.found, FOUND_OPACITY)}
      {drawn.edges.map((edge) => (
        <Line
          key={`${edge.family}:${edge.dashed}`}
          points={edge.points}
          segments
          color={palette[`scene-kind-${edge.family}`]}
          lineWidth={EDGE_PX}
          dashed={edge.dashed}
          dashSize={DASH_M}
          gapSize={DASH_GAP_M}
          depthTest={false}
          renderOrder={EDGE_ORDER}
        />
      ))}
    </group>
  );
});

const FlatThing = memo(function FlatThing({
  thing,
  palette,
}: {
  thing: ObjectShown;
  palette: ThemePalette;
}) {
  const { at, width, depth, turnDeg, outline, roundInPlan, kind } = thing;
  // biome-ignore lint/correctness/useExhaustiveDependencies: the footprint is what these make
  const corners = useMemo(
    () => flatFootprintOf(thing),
    [at, width, depth, turnDeg, outline, roundInPlan, kind],
  );
  const geometry = useMemo(() => {
    const shape = new Shape();
    corners.forEach((p, i) => {
      if (i === 0) shape.moveTo(p.east, p.north);
      else shape.lineTo(p.east, p.north);
    });
    shape.closePath();
    return new ShapeGeometry(shape);
  }, [corners]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const edge = useMemo(
    () =>
      [...corners, corners[0] as GroundPoint].map(
        (p) => [p.east, EDGE_LIFT_M, -p.north] as [number, number, number],
      ),
    [corners],
  );
  const found = thing.look === 'glass';
  const picked = thing.ring === 'picked';
  return (
    <group>
      {/* The plan's own plane: east along x, north along −z. */}
      <mesh
        geometry={geometry}
        position-y={FILL_LIFT_M}
        rotation-x={-Math.PI / 2}
        renderOrder={FILL_ORDER}
      >
        <meshBasicMaterial
          color={picked ? palette['scene-line'] : palette['scene-sun-glass']}
          transparent
          opacity={picked ? PICKED_OPACITY : found ? FOUND_OPACITY : FILL_OPACITY}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>
      <Line
        points={edge}
        color={picked ? palette['scene-line'] : familyColour(palette, thing)}
        lineWidth={picked ? PICKED_EDGE_PX : EDGE_PX}
        dashed={!picked && thing.ring === 'check'}
        dashSize={DASH_M}
        gapSize={DASH_GAP_M}
        depthTest={false}
        renderOrder={EDGE_ORDER}
      />
    </group>
  );
});

/** The power lines: one wire through each line's poles, with a soft glow, in power's colour. */
const PowerLines = memo(function PowerLines({
  wires,
  palette,
}: {
  wires: readonly (readonly GroundPoint[])[];
  palette: ThemePalette;
}) {
  const lines = useMemo(
    () =>
      wires.map((line) =>
        line.map((p) => [p.east, LINE_LIFT_M, -p.north] as [number, number, number]),
      ),
    [wires],
  );
  const colour = palette['scene-kind-power'];
  return (
    <group>
      {lines.map((points, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a line is its place among the lines; its points move
        <group key={index}>
          <Line
            points={points}
            color={colour}
            lineWidth={WIRE_GLOW_PX}
            transparent
            opacity={WIRE_GLOW_OPACITY}
            depthTest={false}
            renderOrder={EDGE_ORDER}
          />
          <Line
            points={points}
            color={colour}
            lineWidth={WIRE_PX}
            depthTest={false}
            renderOrder={EDGE_ORDER}
          />
        </group>
      ))}
    </group>
  );
});

/** Every thing flat on the plan — the ghost waiting for a tap and the glass copies too. */
export const FlatThings = memo(function FlatThings({
  things,
  wires,
  palette,
}: {
  things: readonly ObjectShown[];
  wires: readonly (readonly GroundPoint[])[];
  palette: ThemePalette;
}) {
  // The thing in hand (picked, or the copy waiting for a tap) moves with the pointer: drawn alone.
  const inHand = things.filter((thing) => thing.ring === 'picked' || thing.id === 'ghost');
  const steady = things.filter((thing) => thing.ring !== 'picked' && thing.id !== 'ghost');
  return (
    <group>
      <PowerLines wires={wires} palette={palette} />
      <SteadyThings things={steady} palette={palette} />
      {inHand.map((thing) => (
        <FlatThing key={thing.id} thing={thing} palette={palette} />
      ))}
    </group>
  );
});

/** The step in the top view: every thing flat, and the marks round the one in hand. */
export const StudioObjectsFlat = memo(function StudioObjectsFlat({
  objects,
  palette,
}: {
  objects: ObjectsInScene;
  palette: ThemePalette;
}) {
  const { shown, sunLabel, lengths, openLength, guides, guidesUpM, nodes, wires } = objects;
  return (
    <group>
      <FlatThings things={shown} wires={wires} palette={palette} />
      <ThingMarks
        {...{ things: shown, palette, sunLabel, lengths, openLength, guides, guidesUpM }}
        knobAt={() => nodes.knobAt}
      />
    </group>
  );
});
