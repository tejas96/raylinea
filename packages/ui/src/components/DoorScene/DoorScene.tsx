import { type CSSProperties, useSyncExternalStore } from 'react';
import {
  GROUND,
  HOUSE_BOX,
  HOUSE_LINE,
  nightArc,
  PANEL_LINE,
  SUN_RADIUS,
  sunAt,
} from './DoorScene.shapes';
import type { DoorSceneProps } from './DoorScene.types';

const MINUTES = 60;
const never = () => () => {};

/** The hour on the clock of whoever looks, as it was when the page opened. */
let opened: number | null = null;
function hourNow(): number {
  if (opened === null) {
    const now = new Date();
    opened = now.getHours() + now.getMinutes() / MINUTES;
  }
  return opened;
}

/**
 * **The door's drawing.** One line runs over the whole window and is a house on its way, and the sun
 * stands over it where it stands outside at this hour. It rises once, as the page opens. Its holder
 * gives the room and hides what runs over.
 */
export function DoorScene({ hasPanel = true }: DoorSceneProps) {
  const hour = useSyncExternalStore(never, hourNow, () => null);
  const sun = hour === null ? null : sunAt(hour);
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${HOUSE_BOX.width} ${HOUSE_BOX.height}`}
      className="rl-door-scene"
    >
      {sun === null ? null : sun.isUp ? (
        <circle
          className="rl-door-sun"
          cx={sun.x}
          cy={sun.y}
          r={SUN_RADIUS}
          style={{ '--rl-door-sun-from': `${GROUND - sun.y}px` } as CSSProperties}
        />
      ) : (
        <path className="rl-door-night" d={nightArc(sun)} />
      )}
      <path className="rl-door-line" d={HOUSE_LINE} />
      <path className="rl-door-panel" data-laid={hasPanel} d={PANEL_LINE} />
    </svg>
  );
}
