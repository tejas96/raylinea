import { useSyncExternalStore } from 'react';

export const calmMotion = '(prefers-reduced-motion: reduce)';

/** Not known on the server and in the first render. */
export function useMedia(query: string) {
  return useSyncExternalStore(
    (changed) => {
      const media = matchMedia(query);
      media.addEventListener('change', changed);
      return () => media.removeEventListener('change', changed);
    },
    () => matchMedia(query).matches,
    () => undefined,
  );
}

/** True when the visitor asks for less motion. */
export function useCalm() {
  return useMedia(calmMotion) ?? false;
}
