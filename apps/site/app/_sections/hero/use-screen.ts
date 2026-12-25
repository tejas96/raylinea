import { useSyncExternalStore } from 'react';
import { calmMotion, type Form, tallScreen } from './scene/files';

/** The same limit as in the styles of the header. */
const smallHeader = '(max-width: 920px), (max-height: 500px)';

function useMedia(query: string) {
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

/** Not known on the server and in the first render. */
export function useScreen(): { form: Form | undefined; calm: boolean } {
  const tall = useMedia(tallScreen);
  const calm = useMedia(calmMotion);
  return { form: tall === undefined ? undefined : tall ? 'tall' : 'wide', calm: calm ?? false };
}

export function useSmallHeader() {
  return useMedia(smallHeader) ?? false;
}
