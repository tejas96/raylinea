import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import type { ThemeColor } from '../../primitives/Color/colors';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { TONE } from '../../primitives/Tone/tone.native';
import type { UsageFill, UsageScale } from './usage-meter-model';
import { usageTrackMarks } from './usage-meter-model';

const FILL: Record<UsageFill, ThemeColor> = {
  accent: colors.accent,
  info: colors.info,
  /* --warning-text, not --warning: the plain token measures 2.17:1 as a mark, under the 3:1 floor. */
  warning: TONE.warning.ink,
  neutral: colors.neutral,
};

interface NativeUsageMeterTrackProps {
  scale: UsageScale;
  height: number;
  accessibilityLabel: string;
  valueText: string;
  value: number;
}

/**
 * The track. The rule — overage accrues VISIBLY, so 100% is not the end of the scale: the track
 * re-scales, the beyond-bundle portion is its own lighter segment, and the bundle line is marked.
 * The 80% warning is a TICK, not a colour change alone.
 */
export function UsageMeterTrack({
  scale,
  height,
  accessibilityLabel,
  valueText,
  value,
}: NativeUsageMeterTrackProps) {
  /* The tick and the overage edge are cut-outs: the ground showing through the track. */
  const { ground } = useGround();
  const marks = usageTrackMarks(scale);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ now: value, min: 0, max: scale.scaleMax, text: valueText }}
      style={[styles.track, { height }]}
    >
      <View style={{ width: `${scale.usedPct}%`, backgroundColor: FILL[scale.fill] }} />
      {marks.drawsOver ? (
        <View style={[styles.over, { width: `${scale.overPct}%`, borderLeftColor: ground }]} />
      ) : null}
      {marks.drawsTick ? (
        <View style={[styles.tick, { left: `${scale.threshold}%`, backgroundColor: ground }]} />
      ) : null}
      {marks.drawsBundleMark ? (
        <View style={[styles.bundleMark, { left: `${scale.limitMark}%` }]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: 'relative',
    borderRadius: theme.radius['r-pill'],
    backgroundColor: colors['canvas-sunken'],
    flexDirection: 'row',
    overflow: 'hidden',
  },
  /* The overage segment is a separate, lighter-weight fill: visible, not shouted. */
  over: {
    backgroundColor: colors.info,
    opacity: 0.55,
    borderLeftWidth: 2,
  },
  tick: {
    position: 'absolute',
    top: -1,
    bottom: -1,
    width: 2,
    opacity: 0.9,
  },
  bundleMark: {
    position: 'absolute',
    top: -1,
    bottom: -1,
    width: 2,
    backgroundColor: colors['text-primary'],
    opacity: 0.35,
  },
});
