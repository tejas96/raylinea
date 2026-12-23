import { theme } from '@raylinea/theme';
import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable as RNPressable, StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Text } from '../../primitives/Text/Text.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { FacetChips } from './FacetChips.native';
import { filtersButtonName } from './FilterBar.logic';
import type { FiltersButtonProps, ScopeToggleProps, SortPillsProps } from './FilterBar.types';
import { optionLabel, optionValue, PILL_HEIGHT } from './FilterBar.types';
import { FilterChips } from './FilterChips.native';
import { FilterPill, filterStyles, PillLabel } from './FilterPill.native';

/* The circle's 50dp side and the badge's 20dp size, 5dp inset, 2dp ring and edge offset are the
   design system's own and sit off the 4dp scale, so no token carries them. The ring is a border,
   so the badge's box grows by it on each side and its offset grows with it: the drawn badge lands
   where the web's outer ring puts it. */
const BADGE = 20;
const BADGE_RING = 2;
const TRACK_INSET = theme.spacing['sp-0-5'];
const TRACK_EDGE = 1;
const BADGE_OFFSET = -3;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing['sp-1'] },
  sortLabel: { marginRight: theme.spacing['sp-1'] },
  /* `SegmentedControl`'s track: its hairline a real border, the inset the rest of its 2dp. */
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    padding: TRACK_INSET - TRACK_EDGE,
    borderWidth: TRACK_EDGE,
    borderColor: colors['line-soft'],
    borderRadius: theme.radius['r-control'],
    backgroundColor: colors['canvas-sunken'],
  },
  segment: { marginVertical: -TRACK_INSET, borderRadius: theme.radius['rf-sm'] },
  circle: {
    width: PILL_HEIGHT.filters,
    height: PILL_HEIGHT.filters,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius['r-pill'],
    backgroundColor: colors['action-primary'],
  },
  circlePressed: { backgroundColor: colors['action-primary-pressed'] },
  badge: {
    position: 'absolute',
    top: BADGE_OFFSET - BADGE_RING,
    right: BADGE_OFFSET - BADGE_RING,
    minWidth: BADGE + 2 * BADGE_RING,
    height: BADGE + 2 * BADGE_RING,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BADGE_RING,
    borderRadius: theme.radius['r-pill'],
    backgroundColor: colors.accent,
  },
  badgeWords: { fontVariant: ['tabular-nums'] },
});

interface NativeScopeToggleProps extends ScopeToggleProps {
  style?: StyleProp<ViewStyle>;
}

interface NativeSortPillsProps extends SortPillsProps {
  style?: StyleProp<ViewStyle>;
}

interface NativeFiltersButtonProps extends FiltersButtonProps {
  style?: StyleProp<ViewStyle>;
}

/**
 * Two-or-three-way scope switch, in `SegmentedControl`'s look: a sunken track with a hairline, the
 * choice in view a white raised thumb; each target takes the track's inset back as negative margin.
 */
export function ScopeToggle({ options, value, onChange, style }: NativeScopeToggleProps) {
  return (
    <View accessibilityRole="tablist" style={[styles.track, style]}>
      {options.map((option) => {
        const optValue = optionValue(option);
        const active = optValue === value;
        return (
          <RNPressable
            key={optValue}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange?.(optValue)}
            style={[filterStyles.target, styles.segment]}
          >
            <FilterPill kind="scope" active={active}>
              <PillLabel active={active}>{optionLabel(option)}</PillLabel>
            </FilterPill>
          </RNPressable>
        );
      })}
    </View>
  );
}

/** "Sort" label + inline pills. Active = the raised white control. */
export function SortPills({ options, value, onChange, label, style }: NativeSortPillsProps) {
  return (
    <View style={[styles.row, style]}>
      <Text variant="caption" color="tertiary" style={styles.sortLabel}>
        {label}
      </Text>
      {options.map((option) => {
        const optValue = optionValue(option);
        const active = optValue === value;
        return (
          <RNPressable
            key={optValue}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange?.(optValue)}
            style={filterStyles.target}
          >
            <FilterPill kind="sort" active={active}>
              <PillLabel active={active}>{optionLabel(option)}</PillLabel>
            </FilterPill>
          </RNPressable>
        );
      })}
    </View>
  );
}

/** The sliders' ink: white on the filled circle. */
const SQUARE_INK = colors['text-inverse'];

/**
 * The filter circle that opens the filter body — `FilterPanel`, **at every width**, beside the
 * search pill (`SearchField`'s `onFilterClick` draws it). 50 across, the primary fill,
 * darker while pressed, radius `r-field`, white sliders; the active count rides its top-right
 * corner, ringed in what holds the circle. Not a phone affordance: on a wide screen the same body
 * opens as a side panel.
 */
export function FiltersButton({
  onClick,
  count = 0,
  label,
  activeLabel,
  style,
}: NativeFiltersButtonProps) {
  const { ground } = useGround();
  return (
    <RNPressable
      accessibilityRole="button"
      accessibilityLabel={filtersButtonName({ count, label, activeLabel })}
      onPress={onClick}
      style={({ pressed }) => [styles.circle, pressed ? styles.circlePressed : undefined, style]}
    >
      <ShellGlyph name="sliders" size="md" ink={SQUARE_INK} />
      {count > 0 ? (
        <View style={[styles.badge, { borderColor: ground }]}>
          <Text variant="caption" color="inverse" bold style={styles.badgeWords}>
            {String(count)}
          </Text>
        </View>
      ) : null}
    </RNPressable>
  );
}

export { FacetChips, FilterChips };

/** All filter controls as one namespace object — the whole filtering vocabulary as one unit. */
export const FilterBar = {
  ScopeToggle,
  FilterChips,
  FacetChips,
  SortPills,
  FiltersButton,
};
