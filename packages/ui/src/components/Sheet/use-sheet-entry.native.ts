import { theme } from '@raylinea/theme';
import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { useReducedMotion } from '../../primitives/use-reduced-motion';

/** The sheet springing to its place — as it opens, and when a drag lets it go — on the layout spring. */
export function springHome(offset: Animated.Value): Animated.CompositeAnimation {
  return Animated.spring(offset, {
    toValue: 0,
    ...theme.motion.springs.layout,
    useNativeDriver: true,
  });
}

/**
 * The phone sheet's rise as it opens, once per opening, and whether reduced motion is on — read
 * when a sheet opens or is let go, never as a trigger, so a setting changed while a sheet is open
 * does not send it out and back. Under reduced motion the sheet is in place on its first frame.
 */
export function useSheetEntry(
  open: boolean,
  panelHeight: number,
  offset: Animated.Value,
): RefObject<boolean> {
  const reduced = useReducedMotion();
  const reducedMotion = useRef(reduced);
  useLayoutEffect(() => {
    reducedMotion.current = reduced;
  });
  // Rises once per opening: a later change of height — an error line, the keyboard — leaves it be,
  // and the rise is stopped only when the sheet closes, so a height that settles mid-rise never
  // leaves the sheet part-way down.
  const risen = useRef(false);
  const entry = useRef<Animated.CompositeAnimation | null>(null);
  useEffect(() => {
    if (!open) {
      risen.current = false;
      entry.current?.stop();
      entry.current = null;
      return;
    }
    if (panelHeight === 0 || risen.current) {
      return;
    }
    risen.current = true;
    if (reducedMotion.current) {
      offset.setValue(0);
      return;
    }
    offset.setValue(panelHeight);
    entry.current = springHome(offset);
    entry.current.start();
  }, [open, panelHeight, offset]);
  useEffect(() => () => entry.current?.stop(), []);
  return reducedMotion;
}
