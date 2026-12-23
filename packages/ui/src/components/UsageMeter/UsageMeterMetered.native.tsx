import { theme } from '@raylinea/theme';
import type { ReactNode, RefObject } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../primitives/Text/Text.native';
import { TONE } from '../../primitives/Tone/tone.native';
import type { UsageMeterProps } from './UsageMeter.types';
import { UsageMeterHead } from './UsageMeterHead.native';
import { UsageMeterTrack } from './UsageMeterTrack.native';
import { meteredReading, type UsageMeterMeteredFacts } from './usage-meter-model';

export interface UsageMeterMeteredProps
  extends UsageMeterMeteredFacts,
    Pick<UsageMeterProps, 'form' | 'glyph'> {
  /** Whether the meter says its status sentence; off where the screen says it already. */
  statusLine: boolean;
  frame: RefObject<View | null>;
  trackHeight: number;
  provenance: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * The reporting meter: figure over denominator, the re-scaling track, the persistent
 * provenance line, and one status sentence carrying the whole billing situation in words.
 */
export function UsageMeterMetered({
  frame,
  words,
  label,
  value,
  limit,
  unit,
  period,
  bundleName,
  billing,
  thresholdPercent,
  graceDaysLeft,
  statusLine: saysStatus,
  note,
  trackHeight,
  format,
  provenance,
  style,
  form,
  glyph,
}: UsageMeterMeteredProps) {
  const { scale, line, trackName, valueText } = meteredReading({
    words,
    label,
    value,
    limit,
    unit,
    period,
    bundleName,
    billing,
    thresholdPercent,
    graceDaysLeft,
    format,
  });

  return (
    <View ref={frame} style={[styles.shell, form === 'tile' ? styles.tile : undefined, style]}>
      <UsageMeterHead
        label={label}
        form={form}
        glyph={glyph}
        figure={format(value)}
        after={words.ofLimit(format(limit), unit)}
      />

      <UsageMeterTrack
        scale={scale}
        height={trackHeight}
        accessibilityLabel={trackName}
        valueText={valueText}
        value={value}
      />

      {/* Period, tier and bundle are the three things the rule requires beside the number. */}
      {provenance}

      {saysStatus && line !== null ? (
        <Text variant="caption" style={[statusLine, { color: TONE[line.tone].ink }]}>
          {line.words}
        </Text>
      ) : null}
      {note !== undefined ? (
        <Text variant="caption" color="tertiary">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const statusLine: TextStyle = { fontWeight: '500' };

const styles = StyleSheet.create({
  shell: { flexDirection: 'column', gap: theme.spacing['sp-2'] },
  tile: { gap: theme.spacing['sp-3'] },
});
