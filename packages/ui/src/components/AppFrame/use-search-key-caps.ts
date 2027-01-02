import { useIsApple } from '../../primitives/use-is-apple';

/** The keys that open the search, as this person's keyboard prints them. The server cannot know: none. */
export function useSearchKeyCaps(): readonly string[] {
  const isApple = useIsApple();
  if (isApple === null) return [];
  return isApple ? ['⌘', 'K'] : ['Ctrl', 'K'];
}
