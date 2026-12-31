'use client';
import type { ModelLine, RowInScene } from '@raylinea/data/react';
import { ShellGlyph, useFormat } from '@raylinea/ui';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { type ReactNode, type RefObject, useCallback, useEffect, useRef } from 'react';
import { handleOut, type MarkBox } from './row-handle-place';
import { inLayer, placed, type RowMarksFacts } from './row-marks-layer';

/**
 * What a hand pulls the row in hand by: its two ends and the knob that turns it.
 * A press on one is found by what it carries (`data-row-grip`): the map's own press drags it (`rows-press.ts`).
 */

/** The handles stand at least this far out from the row's edge, clear of it under a finger. */
const END_OUT_PX = 28;
const KNOB_OUT_PX = 40;
/** Half of an end's disc. */
const END_HALF_PX = 12;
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

/**
 * Where a handle stands on the screen, told to the other marks, which keep clear of it: what was placed
 * before it in this frame steps clear in the next. Its boxes go with it.
 */
function useStandsAt(wordsAt: RefObject<readonly MarkBox[]>) {
  const invalidate = useThree((three) => three.invalidate);
  const mine = useRef<readonly MarkBox[]>([]);
  const others = useCallback(
    () => wordsAt.current.filter((box) => !mine.current.includes(box)),
    [wordsAt],
  );
  useEffect(
    () => () => {
      wordsAt.current = others();
      mine.current = [];
    },
    [wordsAt, others],
  );
  return (boxes: readonly [MarkBox, ...MarkBox[]]) => {
    const [was] = mine.current;
    if (was?.x === boxes[0].x && was.y === boxes[0].y) return;
    wordsAt.current = [...others(), ...boxes];
    mine.current = boxes;
    invalidate();
  };
}

/** An end of the row to pull. */
function End({
  end,
  line,
  flat,
  layer,
  wordsAt,
}: Pick<RowMarksFacts, 'flat' | 'layer' | 'wordsAt'> & {
  end: 'first' | 'last';
  line: ModelLine;
}) {
  const stands = useStandsAt(wordsAt);
  return (
    <Handle
      {...{ line, flat, layer }}
      leastPx={END_OUT_PX}
      points
      onPlaced={(at) => stands([{ ...at, halfX: END_HALF_PX, halfY: END_HALF_PX }])}
    >
      <span className="hg-row-end" data-row-grip={end} data-object-mark aria-hidden="true">
        <ShellGlyph name="chevron-right" size="sm" tone="current" />
      </span>
    </Handle>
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
  const stands = useStandsAt(wordsAt);
  return (
    <Handle
      line={knob.line}
      flat={flat}
      leastPx={KNOB_OUT_PX}
      layer={layer}
      onPlaced={({ x, y }) => {
        const { out, halfX, halfY } = WORD_PX;
        stands([
          { x, y, halfX: KNOB_HALF_PX, halfY: KNOB_HALF_PX },
          { x: x + out, y, halfX, halfY },
        ]);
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
  const { flat, layer, wordsAt } = facts;
  const { ends, knob } = hand;
  return (
    <>
      {ends === null
        ? null
        : (['first', 'last'] as const).map((end) => (
            <End key={end} {...{ end, flat, layer, wordsAt }} line={ends[end]} />
          ))}
      {knob === null ? null : <Knob knob={knob} {...facts} />}
    </>
  );
}
