import { theme } from '@raylinea/theme';
import { type ReactNode, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  Animated,
  Dimensions,
  Pressable as RNPressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { colors } from '../../primitives/Color/colors';
import {
  Portal,
  useMeasureForLayer,
  usePortalBottomInset,
} from '../../primitives/Portal/Portal.native';
import { useCloseOnBack } from '../../primitives/use-close-on-back.native';
import { usePopIn } from '../../primitives/use-pop-in.native';
import { actOnChoice, MENU_GAP, menuInSafeOrder } from './Menu.logic';
import type { MenuItem, MenuProps } from './Menu.types';
import { MenuItemRow } from './MenuItemRow.native';
import { MenuTrigger } from './MenuTrigger.native';
import { menuRowKey } from './menu-walk';

// web-only part: Sheet — the web takes only its Escape stacking; the phone closes on Back instead.

interface NativeMenuProps extends MenuProps {
  style?: StyleProp<ViewStyle>;
}

/** Where the list stands: under its trigger by its top edge, or risen over it by its bottom. */
interface Anchor {
  left: number;
  max: number;
  edge: { top: number } | { bottom: number };
}

const MIN_BELOW = 160;

/**
 * Actions / overflow menu. A destructive item never relies on colour alone — it carries its own
 * trash glyph. `selection="single"` turns the list into a SWITCHER with a tick as the
 * non-colour channel and a reserved tick column, so labels stay put whichever entry is current.
 *
 * THREE WEB BEHAVIOURS MAPPED FOR TOUCH:
 * · The whole keyboard contract — arrow walk with wrap, Home/End, type-ahead, Escape, focus
 *   returned to the trigger — has no touch equivalent. The two acts are tap-to-open and
 *   tap-to-select, with a full-bleed scrim as the cancel that the outside-click listener was, and
 *   Android's Back as the Escape.
 * · There is no hover, so the web half's `data-active` row tint is carried by the Pressable
 *   primitive's own pressed state instead.
 * · `position: absolute` under the trigger becomes the trigger measured where it rests
 *   (`useMeasureForLayer`) plus the Portal primitive, so
 *   nothing above the menu can clip it; the list rises instead of dropping when it would not fit.
 */
export function Menu({
  items: given = [],
  trigger,
  triggerLook = 'plain',
  label,
  align = 'end',
  width = 220,
  selection = 'none',
  onSelect,
  disabled = false,
  style,
}: NativeMenuProps) {
  const items = menuInSafeOrder(given);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const wrapRef = useRef<View>(null);
  const open = anchor !== null;
  useCloseOnBack(open, () => setAnchor(null));
  /* The window's foot a list never opens into: the home indicator and, over it, the app's floating
     pill — opened over the pill, the menu's last rows sat under the nav. As the toasts, it clears
     the pill's band whether or not the page shows the pill. */
  const foot = usePortalBottomInset() + theme.layout['bottomnav-h'];
  const measure = useMeasureForLayer();

  const openMenu = () => {
    measure(wrapRef.current, ({ x, y, w: triggerWidth, h: height }) => {
      const windowSize = Dimensions.get('window');
      const below = windowSize.height - foot - (y + height) - MENU_GAP;
      const above = y - MENU_GAP;
      const up = below < MIN_BELOW && above > below;
      const left = align === 'end' ? x + triggerWidth - width : x;
      setAnchor({
        left: Math.max(MENU_GAP, Math.min(left, windowSize.width - width - MENU_GAP)),
        max: Math.max(120, up ? above : below),
        /* A risen list hangs from its bottom edge: placed by its top less its ceiling, a list
           shorter than the room above stood at the window's top, under the status bar. */
        edge: up ? { bottom: windowSize.height - (y - MENU_GAP) } : { top: y + height + MENU_GAP },
      });
    });
  };

  const choose = (item: MenuItem) => {
    if (item.disabled === true) {
      return;
    }
    setAnchor(null);
    actOnChoice(item, onSelect);
  };

  const toggle = () => (open ? setAnchor(null) : openMenu());

  return (
    <View ref={wrapRef} collapsable={false} style={[styles.wrap, style]}>
      <MenuTrigger
        disabled={disabled}
        label={label}
        onToggle={toggle}
        open={open}
        trigger={trigger}
        look={triggerLook}
      />

      {anchor === null ? null : (
        <Portal>
          <RNPressable
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onPress={() => setAnchor(null)}
            style={styles.scrim}
          />
          {/* Modal while open: a sheet's modal panel hides every other layer from a screen
              reader, this menu's own portal layer included. */}
          <PoppedList
            label={label}
            style={[
              styles.list,
              { width, left: anchor.left, maxHeight: anchor.max, ...anchor.edge },
            ]}
          >
            <ScrollView>
              {items.map((item, index) =>
                item.separator === true ? (
                  <View key={`separator-${menuRowKey(item, index)}`} style={styles.separator} />
                ) : (
                  <MenuItemRow
                    item={item}
                    key={menuRowKey(item, index)}
                    onSelect={() => choose(item)}
                    radio={selection === 'single'}
                  />
                ),
              )}
            </ScrollView>
          </PoppedList>
        </Portal>
      )}
    </View>
  );
}

/** The open list: it pops in each time it opens (`usePopIn`), its rows pressable at once. */
function PoppedList({
  label,
  style,
  children,
}: {
  label: MenuProps['label'];
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <Animated.View
      accessibilityRole="menu"
      accessibilityLabel={label}
      accessibilityViewIsModal
      style={[style, usePopIn()]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start' },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  list: {
    position: 'absolute',
    zIndex: 60,
    padding: 6,
    // biome-ignore lint/plugin/raw-white: float — a menu, a list, a calendar, a toast, a bubble: white with its shadow
    backgroundColor: colors.surface,
    borderRadius: theme.radius['r-md'],
    /* A shadow is lost on a dark ground, so the hairline keeps the menu's edge in every mode. */
    borderWidth: 1,
    borderColor: colors['line-soft'],
    ...theme.elevation.e4,
  },
  /* A gap, never a rule: this system separates by luminance and space, not by lines. */
  separator: {
    height: 6,
    marginVertical: theme.spacing['sp-1'],
    marginHorizontal: 6,
  },
});
