/**
 * What Line up the picture keeps in the top view (RFC "Line up the true-position picture in 2D",
 * board v7); the rest of the parts are the looking ones (`focus.ts`).
 */
export const LINE_UP_JOBS = {
  // Line up the picture (board v7, frames 4–10): the chip, the compass, Undo and zoom stay; the
  // roofs' handles and the stairs mark step aside, so a drag always moves the photo; the roofs' lines
  // stay, to line it up to.
  lining_up: {
    pencil: 'hidden',
    roofs: 'hidden',
    magnet: 'hidden',
    layers: 'hidden',
    roofHandles: 'hidden',
    lengthLabels: 'hidden',
    bottomBar: 'hidden',
  },
  // Match a corner (frames 6, 7): two big targets and the foot's note; the tools step aside.
  matching: {
    pencil: 'hidden',
    roofs: 'hidden',
    magnet: 'hidden',
    undo: 'hidden',
    redo: 'hidden',
    layers: 'hidden',
    zoom: 'hidden',
    roofHandles: 'hidden',
    lengthLabels: 'hidden',
  },
} as const;
