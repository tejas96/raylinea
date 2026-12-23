import type { TranslatedText } from '@raylinea/contracts';
import { theme } from '@raylinea/theme';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import type { ResolvedStep } from './resolve-steps';
import { indicatorFacts } from './Stepper.logic';
import type { StepperWords } from './Stepper.types';

interface NavButtonProps {
  direction: number;
  disabled: boolean;
  name: TranslatedText;
  onPress: () => void;
}

function NavButton({ direction, disabled, name, onPress }: NavButtonProps) {
  return (
    <Pressable accessibilityLabel={name} disabled={disabled} onPress={onPress} style={styles.nav}>
      <ShellGlyph
        name={direction < 0 ? 'chevron-left' : 'chevron-right'}
        size="sm"
        ink={disabled ? colors['text-disabled'] : colors['text-primary']}
      />
    </Pressable>
  );
}

interface NativeStepperIndicatorProps {
  index: number;
  onOpenStepList?: () => void;
  onStepClick?: (index: number) => void;
  resolved: readonly ResolvedStep[];
  style?: StyleProp<ViewStyle>;
  words: StepperWords;
}

/**
 * The compact mobile bar: `‹ 3 / 9 · Panel layout ›`, with a total error count when any step has
 * one. Back is always available, and under the default `free` mode so is Next.
 */
export function StepperIndicator({
  index,
  onOpenStepList,
  onStepClick,
  resolved,
  style,
  words,
}: NativeStepperIndicatorProps) {
  const { total, name, errors, backOff, nextOff } = indicatorFacts(
    resolved,
    index,
    onStepClick !== undefined,
  );
  /* The opposite of what holds it: the well on the page, white inside a tile; flat. */
  const { controlFill } = useGround();
  return (
    <View style={[styles.bar, { backgroundColor: controlFill }, style]}>
      <NavButton
        direction={-1}
        disabled={backOff}
        name={words.previousStep}
        onPress={() => onStepClick?.(index - 1)}
      />
      {/* Web's button has no aria-label, so its name is its contents — including the "2 to fix"
          span. An explicit label here overrides the children, so the count has to be spelled into
          it or the one urgent word on this bar is announced nowhere. */}
      <Pressable
        accessibilityLabel={words.spokenIndicator({
          current: index + 1,
          total,
          name,
          errors,
        })}
        disabled={onOpenStepList === undefined}
        onPress={onOpenStepList}
        style={styles.open}
      >
        <Text variant="body-sm" style={styles.count}>
          {`${index + 1} / ${total}`}
        </Text>
        <View style={styles.dotSep} />
        <Text variant="body-sm" style={styles.current}>
          {name}
        </Text>
        {errors > 0 ? (
          <Text variant="caption" color="danger" style={styles.errors}>
            {words.toFix(errors)}
          </Text>
        ) : null}
        <ShellGlyph name="chevron" size="dense" ink={colors['text-tertiary']} />
      </Pressable>
      <NavButton
        direction={1}
        disabled={nextOff}
        name={words.nextStep}
        onPress={() => onStepClick?.(index + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing['sp-1'],
    borderRadius: theme.radius['r-pill'],
    padding: theme.spacing['sp-1'],
  },
  nav: {
    width: 44,
    height: 44,
    minWidth: 44,
    borderRadius: theme.radius['r-pill'],
  },
  open: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing['sp-2'],
    paddingHorizontal: theme.spacing['sp-2'],
    borderRadius: theme.radius['r-pill'],
  },
  count: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  dotSep: {
    width: 3,
    height: 3,
    borderRadius: theme.radius['r-pill'],
    backgroundColor: colors['mark-subtle'],
    flexShrink: 0,
  },
  current: {
    flexShrink: 1,
    fontSize: theme.type.roles['body-sm'].fontSize,
  },
  errors: {
    flexShrink: 0,
    fontWeight: '700',
  },
});
