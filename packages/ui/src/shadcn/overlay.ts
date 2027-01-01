/** Where a dialog and a panel stand: over the page, under the floats they open (`float.ts`). */
export const OVERLAY_PLACE = 'fixed inset-0 z-over';

/** What dims the page behind. No blur: it would be drawn again over every frame of a moving page. */
export const SCRIM = 'fixed inset-0 z-over bg-scrim';

/** No focus ring: the surface takes the focus only so that its title is heard. `!` beats the page's ring. */
export const OVERLAY_FOCUS = 'outline-none!';

/** The surface: a step over the card colour, its hairline and its shadow. `rl-float` is its ground (`primitives/Ground`). */
export const OVERLAY = `rl-float bg-popover text-popover-foreground shadow-2xl ring ring-border ${OVERLAY_FOCUS}`;

export const OVERLAY_TITLE = 'm-0 font-heading text-base font-medium text-pretty';
