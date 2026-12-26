import type { TagRoom } from '@raylinea/domain';

/**
 * A round side's length sits on its spot's middle, nudged to stand whole
 * inside the room the other tags keep to: across, and down from the top. One whose spot is off the
 * map stays away: nudged in, it would name whatever lies at the map's edge.
 */
export function keepCurveTagsIn(
  layer: HTMLElement,
  room: TagRoom,
  laidAt: (node: HTMLElement) => { x: number; y: number } | undefined,
): void {
  for (const tag of layer.querySelectorAll<HTMLElement>('.hg-roof-at > .hg-roof-curve-len')) {
    const spot = tag.parentElement === null ? undefined : laidAt(tag.parentElement);
    if (spot === undefined) continue;
    const half = tag.offsetWidth / 2;
    const tall = tag.offsetHeight / 2;
    const seen =
      spot.x > -half &&
      spot.x < layer.clientWidth + half &&
      spot.y > -tall &&
      spot.y < layer.clientHeight + tall;
    // Away, not hidden: it keeps its size, so the next frame measures it.
    tag.dataset.unseen = String(!seen);
    if (!seen) continue;
    const x = Math.min(Math.max(spot.x, room.left + half), room.right - half);
    const down = Math.max(0, room.top + tall - spot.y);
    tag.style.setProperty('--hg-tag-nudge', `${x - spot.x}px`);
    tag.style.setProperty('--hg-tag-nudge-y', `${down}px`);
  }
}
