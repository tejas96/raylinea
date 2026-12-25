import { theme } from '@raylinea/theme';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../primitives/Text/Text.native';
import { RangeEndBox } from './RangeEndBox.native';
import { boxWindows, rangeIsAny, rangeReadout } from './RangeField.logic';
import type { RangeFieldProps } from './RangeField.types';
import { RangeTrack } from './RangeTrack.native';
import { useRangePair } from './use-range-pair';

interface NativeRangeFieldProps extends RangeFieldProps {
  style?: StyleProp<ViewStyle>;
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: theme.spacing['sp-3'],
    marginBottom: theme.spacing['sp-2'],
  },
  readout: {
    fontSize: theme.type.roles['body-sm'].fontSize,
    fontWeight: '700',
    letterSpacing: -0.14,
  },
  boxes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
  dash: { height: 44, alignItems: 'center', justifyContent: 'center' },
  hint: { marginTop: theme.spacing['sp-2'], marginHorizontal: 2 },
});

/**
 * Two ways in, one value out, on touch: the rail is the coarse gesture and the two boxes are the
 * exact one. `onInput` fires live during a drag, `onCommit` once on release or when a box commits.
 *
 * The ends cannot cross — a thumb dragged past its partner PINS rather than swapping, because a
 * swap loses which handle the finger is holding.
 */
export function RangeField({
  value = null,
  onInput,
  onCommit,
  min = 0,
  max = 100,
  step = 1,
  label,
  unit,
  hint,
  error,
  format,
  boxes = true,
  ends = 'pinned',
  boxLabels,
  disabled = false,
  anyLabel,
  style,
}: NativeRangeFieldProps) {
  const { pair, set, drag } = useRangePair({ value, min, max, step, ends, onInput, onCommit });
  const [lo, hi] = pair;
  const isAny = rangeIsAny(pair, min, max);
  const shown = rangeReadout({ lo, hi, min, max, anyLabel, unit, format });
  const windows = boxWindows(pair, { min, max }, ends);

  return (
    <View style={style}>
      {label !== undefined || !boxes ? (
        <View style={styles.head}>
          {label !== undefined ? (
            <Text variant="body-sm" color="secondary">
              {label}
            </Text>
          ) : null}
          <Text variant="body-sm" color={isAny ? 'tertiary' : 'primary'} style={styles.readout}>
            {shown}
          </Text>
        </View>
      ) : null}
      <RangeTrack
        lo={lo}
        hi={hi}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        label={label}
        endLabels={boxLabels}
        unit={unit}
        format={format}
        onDrag={drag}
      />
      {boxes ? (
        <View style={styles.boxes}>
          <RangeEndBox
            label={boxLabels[0]}
            value={lo}
            {...windows.lo}
            step={step}
            unit={unit}
            disabled={disabled}
            onCommit={(v) => set([v, hi], false)}
          />
          <View style={styles.dash}>
            <Text variant="body-sm" color="tertiary">
              {'–'}
            </Text>
          </View>
          <RangeEndBox
            label={boxLabels[1]}
            value={hi}
            {...windows.hi}
            step={step}
            unit={unit}
            disabled={disabled}
            onCommit={(v) => set([lo, v], false)}
          />
        </View>
      ) : null}
      {error !== undefined ? (
        <View
          style={styles.hint}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          accessible
        >
          <Text variant="caption" color="danger">
            {error}
          </Text>
        </View>
      ) : hint !== undefined ? (
        <Text variant="caption" color="tertiary" style={styles.hint}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** True when a pair still covers its whole span, so a filter count never counts it. */
RangeField.isAny = rangeIsAny;
