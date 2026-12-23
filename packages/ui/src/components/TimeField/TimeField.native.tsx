import { theme } from '@raylinea/theme';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, TextInput, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import {
  FIELD_BOX_EDGE,
  fieldBox,
  fieldBoxPlaceholder,
  fieldBoxText,
} from '../../primitives/FieldBox/FieldBox.native';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { useFormat } from '../MarketProvider/market-context';
import { isInDanger } from './TimeField.logic';
import type { TimeFieldProps } from './TimeField.types';
import { TimeFieldMessage } from './TimeFieldMessage.native';
import { isSameTime, resolvePreset, timeShape } from './time-parse';
import { useTimeEntry } from './use-time-entry';

interface NativeTimeFieldProps extends TimeFieldProps {
  style?: StyleProp<ViewStyle>;
}

/**
 * Time of day, 24-hour. Commit-once — blur or submit, never per keystroke. A time outside
 * `min`/`max` is REFUSED and the refusal names the window; it is never clamped.
 *
 * The box is a well (`FieldBox`) whose ring sits on its own edge: RN has no `box-shadow`, so the
 * one edge is the focus colour while the caret is in and the danger colour otherwise, and the
 * refusal's words under the field carry the error either way.
 * `aria-describedby` has no RN counterpart, so `describedBy` is accepted and unused here — a
 * ringed half in a `TimeRangeField` relies on the pair's own sentence being read in order.
 * There is no Escape key on a phone, so the draft reverts when focus leaves without a legal time.
 *
 * THE VALUE IS 24-HOUR; THE DISPLAY IS THE MARKET'S, read from `useFormat()` exactly
 * as the web half reads it — same clock, same placeholder shape, same refusal wording.
 */
export function TimeField({
  words,
  value = '',
  onCommit,
  label,
  presets = [],
  helper,
  disabled = false,
  min,
  max,
  windowName,
  density = 'expressive',
  placeholder,
  refusalMessage,
  error,
  invalid = false,
  style,
}: NativeTimeFieldProps) {
  const format = useFormat();
  /* A preset is the opposite of what holds it; sunk below the fill when disabled. */
  const { controlFill, controlFillDisabled } = useGround();
  const presetFill = disabled ? controlFillDisabled : controlFill;
  const shape = timeShape(placeholder, words, format);
  const entry = useTimeEntry({
    format,
    max,
    min,
    onCommit,
    shape,
    refusalMessage,
    value,
    windowName,
    words,
  });
  const danger = isInDanger(entry.refused, error, invalid);

  return (
    <View style={[styles.root, style]}>
      {label !== undefined ? (
        <Text variant="field-label" color="secondary" style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.box,
          density === 'functional' ? styles.boxFunctional : undefined,
          fieldBox({
            focused: entry.focus,
            tone: danger ? 'error' : 'none',
            disabled,
            density,
          }),
        ]}
      >
        <ShellGlyph name="clock" size="sm" ink={colors['text-tertiary']} />
        <TextInput
          style={[styles.input, fieldBoxText(disabled)]}
          value={entry.draft}
          editable={!disabled}
          placeholder={shape}
          placeholderTextColor={fieldBoxPlaceholder(disabled)}
          accessibilityLabel={label}
          autoCorrect={false}
          autoCapitalize="none"
          onChangeText={entry.setDraft}
          onFocus={entry.focusOn}
          onBlur={entry.blur}
          onSubmitEditing={entry.submit}
        />
      </View>
      {presets.length > 0 ? (
        <View style={styles.presets}>
          {presets.map((candidate) => {
            const preset = resolvePreset(candidate, format);
            const active = isSameTime(preset.value, value);
            return (
              <Pressable
                key={preset.value}
                accessibilityLabel={preset.shown}
                disabled={disabled}
                onPress={() => entry.pick(preset.value)}
                style={[
                  styles.preset,
                  { backgroundColor: presetFill },
                  active ? styles.presetActive : undefined,
                ]}
              >
                <Text
                  variant="body-sm"
                  color={active ? 'inverse' : 'secondary'}
                  style={styles.presetWords}
                >
                  {preset.shown}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <TimeFieldMessage error={error} helper={helper} refused={entry.refused} />
    </View>
  );
}

const PAD_X = 14;

const styles = StyleSheet.create({
  root: {
    flexDirection: 'column',
    gap: theme.spacing['sp-2'],
  },
  label: {
    fontWeight: '500',
  },
  // The well and its edge are FieldBox's; the padding gives up the edge's width.
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing['sp-2'],
    height: theme.layout['field-h'],
    minHeight: 44,
    paddingHorizontal: PAD_X - FIELD_BOX_EDGE,
  },
  boxFunctional: {
    height: 40,
  },
  input: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    padding: 0,
    fontFamily: theme.type.families.mono,
    fontSize: theme.type.field.value,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: colors['text-primary'],
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing['sp-2'],
  },
  preset: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: PAD_X,
    borderRadius: theme.radius['r-pill'],
  },
  presetActive: {
    backgroundColor: colors.accent,
  },
  presetWords: {
    fontWeight: '500',
  },
});
