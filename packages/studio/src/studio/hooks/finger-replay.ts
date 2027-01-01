/** A finger on the map while drawing: where it came down, and on what. */
export interface Finger {
  readonly id: number;
  readonly target: EventTarget | null;
  readonly x: number;
  readonly y: number;
}

/**
 * The first finger's touch-down, given again to the camera when a second finger lands: the camera
 * held still under the first, so it never saw it, and a pinch needs both.
 */
export function replayDown(finger: Finger): void {
  if (!(finger.target instanceof Element)) return;
  finger.target.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      pointerId: finger.id,
      pointerType: 'touch',
      isPrimary: true,
      clientX: finger.x,
      clientY: finger.y,
    }),
  );
}
