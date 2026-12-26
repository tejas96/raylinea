'use client';
import type { RowInScene } from '@raylinea/data/react';
import type { ModelPoint } from '@raylinea/domain';
import { Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { Html, Line } from '@react-three/drei';
import { memo, useMemo, useRef } from 'react';
import { DoubleSide } from 'three';
import { pickedLines } from './picked-lines';
import { handleOut, outPast } from './row-handle-place';
import { inLayer, placed, type RowMarksFacts } from './row-marks-layer';
import { StudioLengthLabel } from './StudioLengthLabel';
import { RowHandles } from './StudioRowHandles';

/**
 * What stands round the row in hand, in the top view and in 3D: its outline,
 * the ends to pull, the knob to turn, its four distances, the lines that pull it, the − and + of its
 * panels, and the ground round what stopped it.
 */

const STOP_PX = 3;
const LENGTH_PX = 2;
const GUIDE_PX = 1.5;
const DASH_M = 0.35;
const DASH_GAP_M = 0.25;
const OUTLINE_ORDER = 9;
const LINE_ORDER = 10;

function Ring({
  corners,
  flat,
  colours,
  dashed = false,
}: {
  corners: readonly ModelPoint[];
  flat: boolean;
  /** One line, or with a second a thin one over the middle of it (`pickedLines`). */
  colours: readonly { readonly colour: string; readonly wide: number }[];
  dashed?: boolean;
}) {
  const [first] = corners;
  if (first === undefined) return null;
  const points = [...corners, first].map((corner) => placed(corner, flat));
  return colours.map(({ colour, wide }) => (
    <Line
      key={colour}
      points={points}
      color={colour}
      lineWidth={wide}
      dashed={dashed}
      dashSize={DASH_M}
      gapSize={DASH_GAP_M}
      depthTest={false}
      transparent
      renderOrder={OUTLINE_ORDER}
    />
  ));
}

/** The panel that could stand there, as pale glass. */
const GHOST_OPACITY = 0.4;
function Ghost({
  corners,
  flat,
  colour,
}: {
  corners: readonly ModelPoint[];
  flat: boolean;
  colour: string;
}) {
  const at = useMemo(() => {
    const [a, b, c, d] = corners.map((corner) => placed(corner, flat));
    return new Float32Array([a, b, c, a, c, d].flatMap((point) => point ?? []));
  }, [corners, flat]);
  return (
    <mesh renderOrder={OUTLINE_ORDER}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[at, AXES]} />
      </bufferGeometry>
      <meshBasicMaterial
        color={colour}
        opacity={GHOST_OPACITY}
        side={DoubleSide}
        depthTest={false}
        transparent
      />
    </mesh>
  );
}
const AXES = 3;

/** A distance's label stands at its line's middle, but never under a handle of the row. */
const LABEL_OUT_PX = 66;
const LABEL_WIDE_PX = 18;

/** The room a label keeps from the map's side, in CSS pixels. */
const SIDE_ROOM_PX = 4;

/** A label the map's side would cut comes in as far as its handle leaves it room. */
function inFromSide(x: number, half: number, wide: number): number {
  const cut = (past: number) => Math.min(Math.max(past, 0), LABEL_WIDE_PX);
  return x - cut(x + half + SIDE_ROOM_PX - wide) + cut(half + SIDE_ROOM_PX - x);
}

/** One distance: its line, and its label, a press to type it. */
function Distance({
  distance: {
    side,
    metres,
    line: [from, to],
  },
  hand,
  flat,
  palette,
  units,
  words,
  moves,
  layer,
  wordsAt,
}: RowMarksFacts & { distance: RowInScene['distances'][number] }) {
  const format = useFormat();
  const label = useRef<HTMLSpanElement>(null);
  const text = format.roofLength(metres, units, false);
  const middle: ModelPoint = {
    east: (from.east + to.east) / 2,
    north: (from.north + to.north) / 2,
    up: (from.up + to.up) / 2,
  };
  return (
    <group>
      <Line
        points={[placed(from, flat), placed(to, flat)]}
        color={palette['scene-mark']}
        lineWidth={LENGTH_PX}
        depthTest={false}
        transparent
        renderOrder={LINE_ORDER}
      />
      <Html
        position={placed(middle, flat)}
        center
        {...inLayer(layer)}
        calculatePosition={(el, camera, size) => {
          const line = [placed(from, flat), placed(middle, flat)] as const;
          const [least, wide] = hand.ends === null ? [0, 0] : [LABEL_OUT_PX, LABEL_WIDE_PX];
          const { x, y, way } = handleOut(el, line, camera, size, least, wide);
          const { offsetWidth = 0, offsetHeight = 0 } = label.current ?? {};
          const own = { x, y, way, halfX: offsetWidth / 2, halfY: offsetHeight / 2 };
          const out = outPast(own, wordsAt.current);
          return [
            inFromSide(x + out * Math.cos(way), own.halfX, size.width),
            y + out * Math.sin(way),
          ];
        }}
      >
        <span ref={label} data-object-mark className="hg-row-distance">
          <StudioLengthLabel
            text={text}
            kind="traced"
            live
            label={words.rowType(text)}
            onOpen={() => moves.openSide(side)}
          />
        </span>
      </Html>
    </group>
  );
}

/** Its four distances, and the lines that pulled it where it is. */
function Distances(facts: RowMarksFacts) {
  const { hand, flat, palette } = facts;
  return (
    <>
      {hand.guides.map(([from, to]) => (
        <Line
          key={`${from.east},${from.north},${to.east}`}
          points={[placed(from, flat), placed(to, flat)]}
          color={palette['scene-line']}
          lineWidth={GUIDE_PX}
          dashed
          dashSize={DASH_M}
          gapSize={DASH_GAP_M}
          depthTest={false}
          transparent
          renderOrder={LINE_ORDER}
        />
      ))}
      {hand.distances.map((distance) => (
        <Distance key={distance.side} distance={distance} {...facts} />
      ))}
    </>
  );
}

/** − on each panel, + on each empty place and past each end where one more fits. */
function Spots({ hand, flat, palette, words, moves, layer }: RowMarksFacts) {
  return hand.spots.map(({ cell, at, filled, corners }) => (
    <group key={cell}>
      {filled ? null : (
        <>
          <Ghost corners={corners} flat={flat} colour={palette['scene-mark']} />
          <Ring
            corners={corners}
            flat={flat}
            colours={[{ colour: palette['scene-mark'], wide: GUIDE_PX }]}
            dashed
          />
        </>
      )}
      <Html position={placed(at, flat)} center {...inLayer(layer)}>
        <span data-object-mark>
          <Pressable
            className="hg-row-spot"
            accessibilityLabel={words.rowSpot(cell, filled)}
            ripple="none"
            onPress={() => moves.toggleSpot(cell)}
          >
            <span className="hg-row-spot-disc" data-filled={filled}>
              <ShellGlyph name={filled ? 'minus' : 'plus'} size="xs" tone="current" />
            </span>
          </Pressable>
        </span>
      </Html>
    </group>
  ));
}

export const StudioRowMarks = memo(function StudioRowMarks(facts: RowMarksFacts) {
  const { hand, flat, palette } = facts;
  return (
    <group name="row-in-hand">
      {hand.outline.map((corners) => (
        <Ring
          key={`${corners[0]?.east}:${corners[0]?.north}`}
          corners={corners}
          flat={flat}
          colours={pickedLines(palette)}
        />
      ))}
      {hand.stopAt === null ? null : (
        <Ring
          corners={hand.stopAt}
          flat={flat}
          colours={[{ colour: palette['scene-bad'], wide: STOP_PX }]}
        />
      )}
      <RowHandles {...facts} />
      <Distances {...facts} />
      <Spots {...facts} />
    </group>
  );
});
