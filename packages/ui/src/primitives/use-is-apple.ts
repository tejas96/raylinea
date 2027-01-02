import { useSyncExternalStore } from 'react';

const never = () => () => {};
const isApple = () => /mac|iphone|ipad/i.test(navigator.userAgent);

/** Whether the keyboard has a Cmd key where others have Ctrl; `null` on the server, which cannot know. */
export const useIsApple = (): boolean | null => useSyncExternalStore(never, isApple, () => null);
