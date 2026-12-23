'use client';
import type { ModelLine, RowInScene } from '@raylinea/data/react';
import { ShellGlyph, useFormat } from '@raylinea/ui';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { type ReactNode, useEffect, useRef } from 'react';
import { handleOut } from './row-handle-place';
import { inLayer, placed, type RowMarksFacts } from './row-marks-layer';

/**
 * What a hand pulls the row in hand by: its two ends and the knob that turns it.
 * A press on one is found by what it carries (`data-row-grip`): the map's own press drags it (`rows-press.ts`).
 */

/** The handles stand at least this far out from the row's edge, clear of it under a finger. */
const END_OUT_PX = 28;
const KNOB_OUT_PX = 40;
/** Half of the knob; and the word beside it, from the knob's middle to its own, and half its sides. */
const KNOB_HALF_PX = 16;
const WORD_PX = { out: 50, halfX: 34, halfY: 12 } as const;

/** A handle out from the row, turned the way out on the screen where it points. */
function Handle({
  line,
  flat,
  leastPx,
  points = false,
  layer,
  onPlaced,
  children,
}: {
  line: ModelLine;
  flat: boolean;
  leastPx: number;
  /** It is an arrow: it points the way out. */
  points?: boolean;
  layer: RowMarksFacts['layer'];
  onPlaced?: (at: { readonly x: number; readonly y: number }) => void;
  children: ReactNode;
}) {
  const turned = useRef<HTMLSpanElement | null>(null);
  // The way is known before the mark is in the page: it is turned as it comes, and as the map moves.
  const turnedTo = useRef('');
  const [edge, stand] = [placed(line[0], flat), placed(line[1], flat)];
  return (
    <Html
      position={stand}
      center
      {...inLayer(layer)}
      calculatePosition={(el, camera, size) => {
        const { x, y, way } = handleOut(el, [edge, stand], camera, size, leastPx);
        if (points) turnedTo.current = `${way}rad`;
        if (turned.current !== null) turned.current.style.rotate = turnedTo.current;
        onPlaced?.({ x, y });
        return [x, y];
      }}
    >
      <span
        ref={(mark) => {
          turned.current = mark;
          if (mark !== null) mark.style.rotate = turnedTo.current;
        }}
        className="hg-row-handle"
      >
        {children}
      </span>
    </Html>
  );
}

/** The knob to turn, with the way the row looks beside it: the other marks keep clear of both. */
function Knob({
  knob,
  flat,
  words,
  layer,
  wordsAt,
}: Omit<RowMarksFacts, 'hand'> & { knob: NonNullable<RowInScene['knob']> }) {
  const format = useFormat();
  const invalidate = useThree((three) => three.invalidate);
  useEffect(
    () => () => {
      wordsAt.current = [];
    },
    [wordsAt],
  );
  return (
    <Handle
      line={knob.line}
      flat={flat}
      leastPx={KNOB_OUT_PX}
      layer={layer}
      onPlaced={({ x, y }) => {
        const [was] = wordsAt.current;
        if (was?.x === x && was.y === y) return;
        const { out, halfX, halfY } = WORD_PX;
        wordsAt.current = [
          { x, y, halfX: KNOB_HALF_PX, halfY: KNOB_HALF_PX },
          { x: x + out, y, halfX, halfY },
        ];
        // What was placed before it in this frame steps clear of it in the next.
        invalidate();
      }}
    >
      <span className="hg-row-knob" aria-hidden="true">
        <span className="hg-studio-object-knob" data-row-grip="turn" data-object-mark>
          <ShellGlyph name="turn" size="sm" tone="current" />
        </span>
        <span className="hg-row-facing">
          {words.rowFacing(format.number(knob.turnDeg), knob.way)}
        </span>
      </span>
    </Handle>
  );
}

/** The two ends to pull, and the knob. */
export function RowHandles({ hand, ...facts }: RowMarksFacts) {
  const { flat, layer } = facts;
  const { ends, knob } = hand;
  return (
    <>
      {ends === null
        ? null
        : (['first', 'last'] as const).map((end) => (
            <Handle
              key={end}
              line={ends[end]}
              flat={flat}
              leastPx={END_OUT_PX}
              layer={layer}
              points
            >
              <span className="hg-row-end" data-row-grip={end} data-object-mark aria-hidden="true">
                <ShellGlyph name="chevron-right" size="sm" tone="current" />
              </span>
            </Handle>
          ))}
      {knob === null ? null : <Knob knob={knob} {...facts} />}
    </>
  );
}
