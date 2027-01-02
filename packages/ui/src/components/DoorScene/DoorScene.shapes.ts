/** The house in its own units, one for a px on a wide window. Its ground is at `GROUND`. */
export const HOUSE_BOX = { width: 620, height: 400 } as const;
export const GROUND = 388;
const MIDDLE = HOUSE_BOX.width / 2;
/** Far past any window: the ground runs over all of it. */
const FAR = 6_000;

/** The ground comes to the wall, goes up it, and on the other side down and away. The roof lies over both. */
export const HOUSE_LINE = [
  `M${-FAR} ${GROUND}H148Q160 ${GROUND} 160 ${GROUND - 12}V268`,
  `M460 268V${GROUND - 12}Q460 ${GROUND} 472 ${GROUND}H${FAR}`,
  'M134 294L302 126Q310 118 318 126L486 294',
].join('');

export const PANEL_LINE = ['M158 248', 'L270 136'].join('');

export const SUN_RADIUS = 30;
const DAWN = 6;
const DAY_HOURS = 12;
const REACH = { across: 300, up: 340 } as const;

export interface DoorSun {
  readonly isUp: boolean;
  readonly x: number;
  readonly y: number;
}

/**
 * Where the sun stands over the house at this hour (9.5 is half past nine): up in the east at six, over
 * the ridge at noon, down in the west at six. At night it waits behind the ground where it will rise.
 */
export function sunAt(hour: number): DoorSun {
  const share = (hour - DAWN) / DAY_HOURS;
  if (share <= 0 || share >= 1) return { isUp: false, x: MIDDLE - REACH.across, y: GROUND };
  const turn = Math.PI * share;
  return {
    isUp: true,
    x: MIDDLE - REACH.across * Math.cos(turn),
    y: GROUND - SUN_RADIUS / 2 - REACH.up * Math.sin(turn),
  };
}

/** What shows of a sun that waits behind the ground. */
export function nightArc({ x }: DoorSun): string {
  return `M${x - SUN_RADIUS} ${GROUND}A${SUN_RADIUS} ${SUN_RADIUS} 0 0 1 ${x + SUN_RADIUS} ${GROUND}`;
}
