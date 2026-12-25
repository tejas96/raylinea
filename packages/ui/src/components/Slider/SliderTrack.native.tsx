import { theme } from '@raylinea/theme';
import { type Ref, useState } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { valueAtPoint } from './slider-math';

const THUMB = 22;

interface SliderTrackProps {
  /** The track itself, where a focus asked of the slider lands. */
  trackRef: Ref<View>;
  disabled: boolean;
  label?: string;
  max: number;
  min: number;
  /** The finger let go: the slide ends where it holds, committed only when it moved. */
  onLift: () => void;
  /** Live signal — fires on every frame of the drag. */
  onLive: (value: number) => void;
  /** A touch another view took (a scroll): what was held is let go, and nothing is saved. */
  onLet: () => void;
  /** One step either way, for the assistive increment/decrement actions. */
  onNudge: (direction: number) => void;
  percent: number;
  /** The system's mark on the track, in percent; `null` with none. */
  mark: number | null;
  /** Named points on the track, in percent: a short tick each. */
  ticks: readonly number[];
  shown: string;
  step: number;
  value: number;
}

/**
 * The 44dp band. Web's `<input type="range">` has no RN counterpart, so this is a responder
 * surface — a continuous drag is not a press, which is why this one interactive surface does not
 * go through the Pressable primitive; it keeps the 44dp floor itself. `accessibilityRole
 * "adjustable"` plus the increment/decrement actions are the keyboard contract's stand-in.
 *
 * `--track-edge` is a web field-mode custom property with no RN counterpart, so the rail carries
 * no edge here.
 */
export function SliderTrack({
  trackRef,
  disabled,
  label,
  max,
  min,
  onLift,
  onLive,
  onLet,
  onNudge,
  percent,
  mark,
  ticks,
  shown,
  step,
  value,
}: SliderTrackProps) {
  const [width, setWidth] = useState(0);
  /* The rail is the control fill; the knob, the opposite of the rail, is the ground. */
  const { ground, controlFill } = useGround();

  const touch = (event: GestureResponderEvent) => {
    if (width <= 0) {
      return;
    }
    onLive(valueAtPoint(event.nativeEvent.locationX, 0, width, 0, { min, max, step }));
  };

  return (
    <View
      ref={trackRef}
      style={styles.track}
      // A touch on the thumb is the track's own: `locationX` is measured from the view that is touched.
      pointerEvents="box-only"
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: shown }}
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) =>
        onNudge(event.nativeEvent.actionName === 'decrement' ? -1 : 1)
      }
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => !disabled}
      onMoveShouldSetResponder={() => !disabled}
      onResponderGrant={touch}
      onResponderMove={touch}
      onResponderRelease={onLift}
      onResponderTerminate={onLet}
    >
      <View style={[styles.rail, { backgroundColor: controlFill }]} />
      <View
        style={[styles.fill, { width: `${percent}%` }, disabled ? styles.fillDisabled : undefined]}
      />
      {mark === null ? null : <View style={[styles.mark, { left: `${mark}%` }]} />}
      {ticks.map((at) => (
        <View key={at} style={[styles.tick, { left: `${at}%` }]} />
      ))}
      <View
        style={[
          styles.thumb,
          { left: `${percent}%`, backgroundColor: ground },
          disabled ? styles.thumbDisabled : undefined,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  /* The band is 44 tall and the rail is 6 inside it, so a thumb on a roof is grabbable anywhere. */
  track: {
    flex: 1,
    minWidth: 0,
    height: 44,
    justifyContent: 'center',
  },
  rail: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 19,
    height: 6,
    borderRadius: theme.radius['r-pill'],
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 19,
    height: 6,
    borderRadius: theme.radius['r-pill'],
    backgroundColor: colors.accent,
  },
  fillDisabled: {
    backgroundColor: colors['text-disabled'],
  },
  /* The system's own value: a thin upright tick the thumb passes over. */
  mark: {
    position: 'absolute',
    top: 14,
    width: 2,
    height: 16,
    marginLeft: -1,
    borderRadius: theme.radius['r-pill'],
    backgroundColor: colors['text-secondary'],
  },
  /* A named point (a roof's floor): a short tick the thumb passes over. */
  tick: {
    position: 'absolute',
    top: 18,
    width: 1,
    height: 8,
    backgroundColor: colors['text-tertiary'],
  },
  thumb: {
    position: 'absolute',
    top: 11,
    width: THUMB,
    height: THUMB,
    marginLeft: -THUMB / 2,
    borderRadius: theme.radius['r-pill'],
    borderWidth: 1.5,
    borderColor: colors.accent,
    ...theme.elevation.e3,
  },
  thumbDisabled: {
    borderColor: colors['text-disabled'],
    ...theme.elevation.e1,
  },
});
