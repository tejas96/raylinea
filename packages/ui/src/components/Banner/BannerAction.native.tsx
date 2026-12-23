import { theme } from '@raylinea/theme';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { useFocusAfter } from '../../primitives/FocusAfter';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import type { BannerActionProps } from './Banner.types';

interface NativeBannerActionProps extends BannerActionProps {
  /** Lands on the PILL — the thing a caller can see, not the invisible 44px target. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Inline text action for a banner — "Take the new value", "Pay now". Never a filled button.
 *
 * THE TARGET AND THE VISIBLE PILL ARE TWO DIFFERENT RECTANGLES. The Pressable primitive carries
 * the 44px floor; the pill inside it stays 32, which keeps a banner's density unchanged. The
 * negative margin is the 6px per side the target borrows back.
 */
export function BannerAction({ children, onClick, focusAfter, style }: NativeBannerActionProps) {
  /* The opposite of what holds it: the banner's tint is a tile ground, so white. */
  const { controlFill } = useGround();
  const leaving = useFocusAfter(focusAfter);
  return (
    <Pressable onPress={onClick === undefined ? undefined : leaving(onClick)} style={styles.target}>
      <View style={[styles.pill, { backgroundColor: controlFill }, style]}>
        <Text variant="body-sm" style={styles.words}>
          {children}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: {
    marginVertical: -6,
    paddingHorizontal: theme.spacing['sp-0-5'],
    flexShrink: 0,
    // On its own line a long label (Hindi, or an amount in it) wraps inside the banner.
    maxWidth: '100%',
    backgroundColor: 'transparent',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
    paddingHorizontal: theme.spacing['sp-3'],
    paddingVertical: theme.spacing['sp-1'],
    flexShrink: 1,
    borderRadius: theme.radius['r-pill'],
  },
  words: {
    fontWeight: '500',
  },
});
