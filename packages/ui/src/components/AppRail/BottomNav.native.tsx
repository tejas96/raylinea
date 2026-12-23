import { theme } from '@raylinea/theme';
import type { RefObject } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { showsBadge } from '../AppShell/AppShell.types';
import { CountBadge } from '../AppShell/CountBadge.native';
import type { CoachMarkAnchor } from '../CoachMark/CoachMark.types';
import { isRefAnchor, navItemIcon, spokenItemName } from './AppRail.logic';
import type { BottomNavItem, BottomNavProps } from './AppRail.types';
import { isInView, PILL_NAV_SLOT_HEIGHT, PILL_NAV_SLOT_WIDTH, pressItem } from './AppRail.types';

interface NativeBottomNavProps extends BottomNavProps {
  style?: StyleProp<ViewStyle>;
}

/**
 * The phone shell's footer: one white pill that floats, so it separates by its shadow
 * and its lit hairline edge, never a dividing line. Floating, it sits at the design system's inset and gap from the
 * bottom of the frame it floats in. The device's bottom inset is the app's: its frame
 * ends there, so `safeBottom` is met by the caller on the phone and not read here.
 *
 * Slots sit space-between at a fixed width, so More stays at the right end whatever the count and
 * no slot narrows under 44 when a long label is in view.
 */
export function BottomNav({
  label,
  items,
  value,
  onChange,
  floating = true,
  style,
}: NativeBottomNavProps) {
  return (
    <View aria-label={label} style={[styles.pill, floating ? styles.floating : undefined, style]}>
      {items.map((item) => (
        <NavItem
          key={item.key}
          item={item}
          inView={isInView(item, value)}
          onPress={() => pressItem(item, onChange)}
        />
      ))}
    </View>
  );
}

interface NavItemProps {
  item: BottomNavItem;
  inView: boolean;
  onPress: () => void;
}

/**
 * In view: the near-black pill with its icon in the pill's ink and its label. The role's action: a lit accent
 * circle, the one thing on the pill that acts rather than goes. Otherwise the icon alone.
 */
function NavItem({ item, inView, onPress }: NavItemProps) {
  return (
    <View ref={viewRef(item.anchor)} collapsable={false}>
      {/* A destination, not a tab: the web half says so with `aria-current="page"`, which React
          Native has no partner for — the same answer `AppRail` gives. */}
      <Pressable
        accessibilityLabel={spokenItemName(item)}
        onPress={onPress}
        style={[
          styles.item,
          inView ? styles.inView : undefined,
          item.verb ? styles.verb : undefined,
        ]}
      >
        <View style={styles.icon}>
          {navItemIcon(item, inView)}
          {showsBadge(item.badge) ? (
            <View style={styles.badge}>
              <CountBadge count={item.badge} />
            </View>
          ) : null}
        </View>
        {inView ? (
          <Text variant="body" color="inverse" fixedSize style={styles.label}>
            {item.label}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
}

/** A coach mark measures the View this ref holds; any other anchor has no meaning on the phone. */
function viewRef(anchor: CoachMarkAnchor | undefined): RefObject<View | null> | undefined {
  if (!isRefAnchor(anchor)) return undefined;
  return anchor as RefObject<View | null>;
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: theme.layout['bottomnav-pill-h'],
    paddingHorizontal: theme.spacing['sp-2'],
    borderRadius: theme.radius['r-pill'],
    // biome-ignore lint/plugin/raw-white: float — a menu, a list, a calendar, a toast, a bubble: white with its shadow
    backgroundColor: colors.surface,
    /* The glass pill's lit edge: the phone draws no blur, so the edge and the deep ocean shadow
       carry the float (redesign direction A). */
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    ...theme.elevation.e4,
  },
  floating: {
    position: 'absolute',
    left: theme.layout['bottomnav-inset'],
    right: theme.layout['bottomnav-inset'],
    bottom: theme.layout['bottomnav-gap'],
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing['sp-2'],
    minWidth: PILL_NAV_SLOT_WIDTH,
    height: PILL_NAV_SLOT_HEIGHT,
    borderRadius: theme.radius['r-pill'],
  },
  inView: {
    paddingHorizontal: theme.spacing['sp-4'],
    /* The ink pill: the words' own ink as the fill, so the inverse words read on it in both schemes. */
    backgroundColor: colors['text-primary'],
  },
  verb: {
    width: PILL_NAV_SLOT_HEIGHT,
    backgroundColor: colors['action-primary'],
    ...theme.elevation.e2,
  },
  icon: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -14,
  },
  label: {
    fontSize: theme.type.roles.button.fontSize,
    letterSpacing: theme.type.roles.button.letterSpacing,
    fontWeight: '500',
  },
});
