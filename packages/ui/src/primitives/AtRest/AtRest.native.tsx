import { View } from 'react-native';
import type { AtRestProps } from './AtRest.types';

/** See `AtRestProps`. */
export function AtRest({ resting, children }: AtRestProps) {
  return resting ? <View pointerEvents="none">{children}</View> : children;
}
