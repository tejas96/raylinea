import type { StateRegionProps } from './StateBody.types';
import { StateRegion } from './StateRegion';

/** The same in place of a whole page: it stands where the eye looks, a little over the middle. */
export function StatePage(props: StateRegionProps) {
  return (
    <div className="grid min-h-[72dvh] place-items-center">
      <StateRegion {...props} />
    </div>
  );
}
