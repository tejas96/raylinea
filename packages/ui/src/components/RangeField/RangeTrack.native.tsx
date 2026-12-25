import type { TranslatedText } from '@raylinea/contracts';
import { theme } from '@raylinea/theme';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { formatEnd, freerEnd, thumbAt, thumbName } from './RangeField.logic';

export interface RangeTrackProps {
  lo: number;
  hi: number;
  min: number;
  max: number;
  step: number;
  disabled: boolean;
  label?: TranslatedText;
  /** The two ends' own words — the field's box labels — so each thumb is named in the person's language. */
  endLabels: readonly [TranslatedText, TranslatedText];
  unit?: string;
  format?: (value: number) => string;
  /** `live` true while the finger is down, false on release — the same split as the web half. */
  onDrag: (end: 'lo' | 'hi', value: number, live: boolean) => void;
}

const THUMB = 22;
/* The rail is 24px tall on the web; a finger needs 44, so the responder area is 44 and the rail
   stays centred inside it. The drawn control does not change — only what can be grabbed. */
const TRACK_H = 44;

const styles = StyleSheet.create({
  track: { height: TRACK_H, justifyContent: 'center' },
  rail: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 6,
    borderRadius: theme.radius['r-pill'],
    backgroundColor: colors['canvas-sunken'],
  },
  fill: { position: 'absolute', height: 6, borderRadius: theme.radius['r-pill'] },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: theme.radius['r-pill'],
    borderWidth: 1.5,
    borderColor: colors.accent,
    ...theme.elevation.e3,
  },
  thumbDisabled: { borderColor: colors['text-disabled'], shadowOpacity: 0, elevation: 0 },
});

/**
 * The coarse gesture. RN has no `<input type="range">`, so the rail is a PanResponder: the
 * nearer thumb is captured on touch-down and follows the finger until release.
 *
 * A thumb is a drag surface, not a press target, so it cannot go through the `Pressable`
 * primitive — the responder area is 44px tall instead, which is the law Pressable holds.
 */
export function RangeTrack({
  lo,
  hi,
  min,
  max,
  step,
  disabled,
  label,
  endLabels,
  unit,
  format,
  onDrag,
}: RangeTrackProps) {
  /* The thumb's centre is the ground it sits over. */
  const { ground } = useGround();
  const [width, setWidth] = useState(0);
  const geo = useRef({ lo, hi, width: 0, onDrag });
  const held = useRef<{ end: 'lo' | 'hi'; from: number }>({ end: 'lo', from: min });

  useEffect(() => {
    geo.current = { lo, hi, width, onDrag };
  }, [lo, hi, width, onDrag]);

  const span = max - min || 1;

  /* One responder for the whole drag: a new one halfway would measure the finger's way from there. */
  const pan = useMemo(() => {
    const follow = (dx: number, live: boolean) => {
      const { width: w, onDrag: report } = geo.current;
      if (w <= 0) return;
      const at = held.current.from + (dx / w) * span;
      report(held.current.end, thumbAt(at, { min, max }, step), live);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !disabled,
      onMoveShouldSetPanResponder: () => !disabled,
      onPanResponderGrant: (e) => {
        const { lo: l, hi: h, width: w } = geo.current;
        const at = w > 0 ? min + (e.nativeEvent.locationX / w) * span : l;
        const nearer = Math.abs(at - l) < Math.abs(at - h) ? 'lo' : 'hi';
        const end = l === h ? freerEnd([l, h], min, max) : nearer;
        held.current = { end, from: thumbAt(end === 'lo' ? l : h, { min, max }, step) };
      },
      onPanResponderMove: (_e, g) => follow(g.dx, true),
      onPanResponderRelease: (_e, g) => follow(g.dx, false),
      onPanResponderTerminate: (_e, g) => follow(g.dx, false),
    });
  }, [disabled, min, max, span, step]);

  const pos = (v: number) =>
    Math.max(0, Math.min(1, (v - min) / span)) * Math.max(0, width - THUMB);
  const nudge = (end: 'lo' | 'hi', direction: 1 | -1) => {
    const track = { min, max };
    const from = thumbAt(end === 'lo' ? lo : hi, track, step);
    onDrag(end, thumbAt(from + direction * step, track, step), false);
  };

  const thumbs = [
    { key: 'lo' as const, value: lo, name: thumbName(label, endLabels[0]) },
    { key: 'hi' as const, value: hi, name: thumbName(label, endLabels[1]) },
  ];

  return (
    <View
      style={styles.track}
      // A touch on a thumb is the track's own: `locationX` is measured from the view that is touched.
      pointerEvents="box-only"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      {...pan.panHandlers}
    >
      <View style={styles.rail} />
      <View
        style={[
          styles.fill,
          {
            left: pos(lo) + THUMB / 2,
            width: Math.max(0, pos(hi) - pos(lo)),
            backgroundColor: disabled ? colors['text-disabled'] : colors.accent,
          },
        ]}
      />
      {thumbs.map((t) => (
        <View
          key={t.key}
          style={[
            styles.thumb,
            disabled ? styles.thumbDisabled : null,
            { left: pos(t.value), backgroundColor: ground },
          ]}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t.name}
          accessibilityValue={{ min, max, now: t.value, text: formatEnd(t.value, format, unit) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'increment') nudge(t.key, 1);
            else if (e.nativeEvent.actionName === 'decrement') nudge(t.key, -1);
          }}
        />
      ))}
    </View>
  );
}
