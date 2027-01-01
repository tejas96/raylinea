import type { Signature, SignatureStroke } from './SignaturePad.types';

/** The box a signature's points are written in, whatever size it is drawn at. */
export const SIGNATURE_BOX = { width: 600, height: 300 } as const;
/** The ink's width, in the same box. */
export const SIGNATURE_INK = 4;

/** Closer than this to the last point, a new one only adds the hand's shake. */
const SHAKE = 2;

type Point = SignatureStroke[number];

const short = (value: number) => Math.round(value * 10) / 10;

/** Where a pointer is, in the signature's box, kept inside it. */
export function pointIn(box: DOMRect, { clientX, clientY }: { clientX: number; clientY: number }) {
  const { width, height } = SIGNATURE_BOX;
  const within = (value: number, most: number) => short(Math.min(Math.max(value, 0), most));
  return [
    within(((clientX - box.left) / box.width) * width, width),
    within(((clientY - box.top) / box.height) * height, height),
  ] as const;
}

/** The line with the new points on its end. */
export function drawOn(stroke: SignatureStroke, points: readonly Point[]): SignatureStroke {
  const line = [...stroke];
  for (const point of points) {
    const last = line.at(-1);
    if (last === undefined || Math.hypot(point[0] - last[0], point[1] - last[1]) >= SHAKE)
      line.push(point);
  }
  return line;
}

/**
 * A line of ink as an SVG path: it bends at each point and passes the middle between two, so no
 * corner of the hand's steps is seen. One point is a dot.
 */
export function strokePath(stroke: SignatureStroke): string {
  const [first, ...rest] = stroke;
  if (first === undefined) return '';
  const start = `M${first[0]} ${first[1]}`;
  const last = rest.at(-1);
  if (last === undefined) return `${start}h0.1`;
  const bends = rest.slice(0, -1).map((point, index) => {
    const next = rest[index + 1] ?? point;
    return `Q${point[0]} ${point[1]} ${short((point[0] + next[0]) / 2)} ${short((point[1] + next[1]) / 2)}`;
  });
  return `${start}${bends.join('')}L${last[0]} ${last[1]}`;
}

export const drawn = (strokes: readonly SignatureStroke[]): Signature | null =>
  strokes.length === 0 ? null : { kind: 'drawn', strokes };

export const typed = (name: string): Signature | null =>
  name.trim() === '' ? null : { kind: 'typed', name };
