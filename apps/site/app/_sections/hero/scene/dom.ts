import { clamp, type Point } from './maths';

export function setText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text;
}

const edgeRoom = 12;

/** Shows a name at a point. It never goes past `left` or the right side of the screen. */
export function placeTag(
  tag: HTMLElement,
  [x, y]: Point,
  opacity: number,
  width: number,
  left = edgeRoom,
) {
  tag.style.opacity = String(opacity);
  // A name that nobody sees is not read aloud either.
  tag.style.visibility = opacity > 0.01 ? 'visible' : 'hidden';
  if (opacity <= 0.01) return;
  const half = tag.offsetWidth / 2;
  const middle = clamp(x, left + half, width - edgeRoom - half);
  tag.style.transform = `translate(-50%, -50%) translate(${middle}px, ${y}px)`;
}

export function fitCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  density: number,
) {
  canvas.width = Math.floor(width * density);
  canvas.height = Math.floor(height * density);
}

export function drawingOn(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('This browser cannot draw on a canvas');
  return pen;
}

export function traceShape(pen: CanvasPath, points: readonly (readonly [number, number])[]) {
  points.forEach(([x, y], index) => {
    if (index) pen.lineTo(x, y);
    else pen.moveTo(x, y);
  });
  pen.closePath();
}

/** Decimal digits stay 0-9 in every language, as in the app. */
export function numbers(locale: string, decimals = 0) {
  return new Intl.NumberFormat(locale, {
    numberingSystem: 'latn',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
