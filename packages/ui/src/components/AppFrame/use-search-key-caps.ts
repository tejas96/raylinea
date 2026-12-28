import { useSyncExternalStore } from 'react';

const never = () => () => {};
const isApple = () => /mac|iphone|ipad/i.test(navigator.userAgent);

/** The keys that open the search, as this person's keyboard prints them. The server cannot know: none. */
export function useSearchKeyCaps(): readonly string[] {
  const apple = useSyncExternalStore(never, isApple, () => null);
  if (apple === null) return [];
  return apple ? ['⌘', 'K'] : ['Ctrl', 'K'];
}
