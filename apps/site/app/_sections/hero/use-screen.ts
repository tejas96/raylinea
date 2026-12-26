import { useCalm, useMedia } from '../../_ui/use-media';
import { type Form, tallScreen } from './scene/files';

/** Not known on the server and in the first render. */
export function useScreen(): { form: Form | undefined; calm: boolean } {
  const tall = useMedia(tallScreen);
  const calm = useCalm();
  return { form: tall === undefined ? undefined : tall ? 'tall' : 'wide', calm };
}
