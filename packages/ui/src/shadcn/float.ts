/** A float: a step over the card colour, its hairline and its shadow. `rl-float` is its ground (`primitives/Ground`). */
export const FLOAT =
  'rl-float rounded-xl bg-popover text-popover-foreground shadow-xl ring ring-border outline-none';

/** Where a float stands: over every dialog and panel (in a native one, `FloatHost`). */
export const FLOAT_PLACE = 'z-float outline-none';

/** Its room from the window's edge, in px. */
export const FLOAT_EDGE = 8;

/** A float of rows: it scrolls inside the room it has, never sideways as a row slides in. */
export const FLOAT_LIST =
  'max-h-(--available-height) max-w-(--available-width) overflow-x-hidden overflow-y-auto p-1.5';

/** One row of a float. Its fill is what Animate UI glides to the next row. */
export const FLOAT_ROW =
  'relative flex min-h-touch cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-start text-sm outline-none select-none data-highlighted:bg-accent off:cursor-not-allowed off:text-muted-foreground off:data-highlighted:bg-transparent';

/** A field's own list: as wide as its field, and eight rows tall before it scrolls. */
export const FLOAT_CHOICES =
  'max-h-[min(var(--available-height),calc(var(--touch-min)*8))] min-w-(--anchor-width)';

/** One choice of a field's list, its tick at the end. */
export const FLOAT_CHOICE = 'justify-between gap-3 text-field data-selected:font-medium';
