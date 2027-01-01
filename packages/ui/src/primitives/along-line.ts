import type { TextDirection } from '@base-ui/react/direction-provider';

/** How far `x` is from where the line starts: the box's left edge, or its right one where words run from the right. */
export function fromStart(box: DOMRect, x: number, direction: TextDirection): number {
  return direction === 'rtl' ? box.right - x : x - box.left;
}

/** Which way the line goes on: a move to the next thing is this many steps to the right. */
export function onward(direction: TextDirection): 1 | -1 {
  return direction === 'rtl' ? -1 : 1;
}

const TURNED: Readonly<Record<string, string>> = {
  ArrowLeft: 'ArrowRight',
  ArrowRight: 'ArrowLeft',
};

/** A side arrow read along the line: where words run from the right, the left arrow goes on. */
export function alongLine(key: string, direction: TextDirection): string {
  return direction === 'rtl' ? (TURNED[key] ?? key) : key;
}
