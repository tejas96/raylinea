import type { Task } from '@raylinea/contracts';

/** For how long a list is looked at until the new row is in it. */
const LOOK_MS = 1200;

const nextFrame = () => new Promise<number>((done) => requestAnimationFrame(done));

/**
 * Whether the row of a to-do that was just written came into the window. The list is read again after each
 * write, and a long one may put the row where nobody sees it.
 */
export async function isRowInView({ id }: Task): Promise<boolean> {
  const from = await nextFrame();
  for (let now = from; now - from < LOOK_MS; now = await nextFrame()) {
    const row = document.querySelector(`a[href^="/tasks/${id}"]`);
    if (row === null) continue;
    const { top, bottom } = row.getBoundingClientRect();
    return top >= 0 && bottom <= window.innerHeight;
  }
  return false;
}
