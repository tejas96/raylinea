import { theme } from '@raylinea/theme';
import { useEffect, useRef } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { Animated, StyleSheet, View } from 'react-native';
import type { ThemeColor } from '../../primitives/Color/colors';
import { colors } from '../../primitives/Color/colors';
import { usePalette } from '../../primitives/Color/use-palette.native';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { useReducedMotion } from '../../primitives/use-reduced-motion.native';
import { hasErrorLine } from './Switch.logic';
import type { SwitchProps } from './Switch.types';

interface NativeSwitchProps extends SwitchProps {
  style?: StyleProp<ViewStyle>;
}

const THUMB_TRAVEL = 20;

/**
 * 52x32 switch, spring thumb. The track takes the control fill when off, `--accent` when on; the
 * thumb is the opposite of its track — the ground, white on the accent.
 *
 * Web's hit box is a `<label>` wrapping a visually hidden `<input role="switch">`; RN has no
 * hidden-input construction, so the whole row is one Pressable (which owns the 44dp floor). The
 * track's field-mode `--control-edge` has no RN counterpart — field mode is a web custom-property
 * override — so the native track carries no edge. `aria-invalid`/`aria-describedby` have none
 * either, so an errored switch's sentence is a sibling the screen reader reaches by swipe rather
 * than a description tied to the control.
 *
 * A `description` is drawn inside the Pressable, so a tap on it throws the switch and the row
 * stays ONE accessibility element, named by its title, with the description as its hint — said
 * after the name, never folded into it.
 */
export function Switch({
  checked = false,
  onChange,
  label,
  description,
  toggleAt = 'start',
  ariaLabel,
  error,
  disabled = false,
  style,
}: NativeSwitchProps) {
  const offset = useRef(new Animated.Value(checked ? THUMB_TRAVEL : 0)).current;
  const reduced = useReducedMotion();
  const hasError = hasErrorLine(error);
  const { ground, controlFill, controlFillDisabled } = useGround();
  const dark = usePalette() === theme.palettes.dark;
  const on = checked && !disabled;
  const atEnd = toggleAt === 'end';
  const described = description !== undefined;

  useEffect(() => {
    const to = checked ? THUMB_TRAVEL : 0;
    if (reduced) {
      offset.setValue(to);
      return;
    }
    const move = Animated.spring(offset, {
      toValue: to,
      ...theme.motion.springs.snappy,
      useNativeDriver: true,
    });
    move.start();
    return () => move.stop();
  }, [checked, offset, reduced]);

  const control = (
    <Pressable
      accessibilityLabel={ariaLabel ?? label}
      accessibilityHint={described ? description : undefined}
      /* A SWITCH SAYS IT IS A SWITCH, AND SAYS WHICH WAY IT IS SET. The web half is
         `role="switch" aria-checked={checked}` on the hidden input; on touch the only other
         channel is the track fill and the thumb's position — status by colour alone —
         so the state goes through the primitive rather than being left to the tint. */
      accessibilityRole="switch"
      accessibilityState={{ checked }}
      disabled={disabled}
      onPress={() => onChange?.(!checked)}
      style={[styles.row, atEnd ? styles.rowAtEnd : undefined, hasError ? undefined : style]}
    >
      <View
        style={[
          styles.track,
          { backgroundColor: disabled ? controlFillDisabled : controlFill },
          on ? styles.trackOn : styles.trackOff,
          hasError ? styles.trackError : undefined,
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            { backgroundColor: knobColor(on, disabled, dark ? colors['text-tertiary'] : ground) },
            disabled ? styles.thumbDisabled : undefined,
            { transform: [{ translateX: offset }] },
          ]}
        />
      </View>
      <SwitchWords label={label} description={description} disabled={disabled} atEnd={atEnd} />
    </Pressable>
  );

  if (!hasError) {
    return control;
  }
  /* The sentence sits UNDER the row, never inside the pressable — tapping the reason must not
     toggle the switch. `style` lands on the wrapper, exactly as the web half does. */
  return (
    <View style={[styles.wrap, atEnd ? styles.wrapAtEnd : undefined, style]}>
      {control}
      <Text variant="caption" color="danger">
        {error}
      </Text>
    </View>
  );
}

/** The words beside the track: the label alone, or the title over its description. */
function SwitchWords({
  label,
  description,
  disabled,
  atEnd,
}: Pick<SwitchProps, 'label' | 'description'> & { disabled: boolean; atEnd: boolean }) {
  const ink = disabled ? 'secondary' : 'primary';
  if (description === undefined) {
    if (label === undefined) return null;
    return (
      <Text variant="body" color={ink} style={atEnd ? styles.wordsAtEnd : undefined}>
        {label}
      </Text>
    );
  }
  return (
    <View style={[styles.words, atEnd ? styles.wordsAtEnd : undefined]}>
      {label !== undefined ? (
        <Text variant="body-sm" color={ink} style={medium}>
          {label}
        </Text>
      ) : null}
      <Text variant="caption" color="secondary">
        {description}
      </Text>
    </View>
  );
}

/* The title's weight is --fw-medium, which the body-sm role does not carry; it rides on the Text
   primitive's style slot, as `Chip`'s does. */
const medium: TextStyle = { fontWeight: `${theme.type.weights.medium}` };

/**
 * The knob is the opposite of its track: white on the accent, the ground on the control fill (in
 * the dark a quiet grey, since the dark ground on the dark fill hides the knob), and
 * `--text-disabled` on the disabled fill, where the ground would hide which way it is set.
 */
function knobColor(on: boolean, disabled: boolean, ground: ThemeColor): ThemeColor {
  if (disabled) return colors['text-disabled'];
  // biome-ignore lint/plugin/raw-white: on-accent — a knob or a mark on the accent or the dark fill
  return on ? colors.surface : ground;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    alignSelf: 'flex-start',
    minHeight: 44,
    gap: theme.spacing['sp-3'],
  },
  /* The track at the row's end: the words lead and take the rest of the width. Grow, never a
     flex basis of 0 — in a column whose height follows its content, a zero basis collapses the
     row to its 44 floor. */
  rowAtEnd: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  words: {
    flexDirection: 'column',
    gap: theme.spacing['sp-0-5'],
    flexShrink: 1,
    minWidth: 0,
  },
  wordsAtEnd: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  track: {
    width: 52,
    flexShrink: 0,
    height: 32,
    borderRadius: theme.radius['r-pill'],
  },
  trackOn: {
    backgroundColor: colors.accent,
  },
  /* Off, the control fill on a ground of nearly its own lightness (a white sheet or tile) all but
     vanished: a quiet edge keeps it a control, as on the web. */
  trackOff: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors['line-strong'],
  },
  trackError: {
    borderWidth: 1.5,
    borderColor: colors.danger,
  },
  thumb: {
    position: 'absolute',
    top: theme.spacing['sp-1'],
    left: theme.spacing['sp-1'],
    width: 24,
    height: 24,
    borderRadius: theme.radius['r-pill'],
    ...theme.elevation.e2,
  } /* The track flattens when disabled and the knob must too, or a dead switch keeps a raised
     white knob floating in a sunken groove. */,
  thumbDisabled: { shadowOpacity: 0, elevation: 0 },

  wrap: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: theme.spacing['sp-1'],
  },
  wrapAtEnd: {
    alignItems: 'stretch',
    alignSelf: 'stretch',
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
});
