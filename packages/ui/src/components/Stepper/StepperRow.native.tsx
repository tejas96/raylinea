import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import type { ResolvedStep } from './resolve-steps';
import { rowStateWord, spokenStep } from './resolve-steps';
import { isLastStep, isStepClickable } from './Stepper.logic';
import type { StepperWords } from './Stepper.types';
import { StepperMarker } from './StepperMarker.native';

interface NativeStepperRowProps {
  connector?: boolean;
  current: number;
  index: number;
  onStepClick?: (index: number) => void;
  step: ResolvedStep;
  total: number;
  words: StepperWords;
}

/** One row per step — the body of the mobile step-list sheet, and the desktop rail's row. */
export function StepperRow({
  connector = false,
  current,
  index,
  onStepClick,
  step,
  total,
  words,
}: NativeStepperRowProps) {
  const clickable = isStepClickable(step, onStepClick !== undefined);
  const word = rowStateWord(step, words);
  const active = index === current;
  /* The connector is the control fill, the opposite of what holds it. */
  const { controlFill } = useGround();
  return (
    <View style={styles.item}>
      {connector && !isLastStep(index, total) ? (
        <View
          style={[
            styles.connector,
            { backgroundColor: controlFill },
            step.state === 'done' ? styles.connectorDone : undefined,
          ]}
        />
      ) : null}
      <Pressable
        accessibilityLabel={spokenStep(step, index, total, words)}
        disabled={!clickable}
        onPress={clickable ? () => onStepClick?.(index) : undefined}
        style={[styles.row, active ? { backgroundColor: controlFill } : undefined]}
      >
        <StepperMarker index={index} step={step} />
        <View style={styles.body}>
          <Text
            variant="body-sm"
            /* A step not yet reached is read, not quiet (`N4`) — the web half's secondary. */
            color={step.state === 'not-started' ? 'secondary' : 'primary'}
            style={active ? styles.nameActive : styles.name}
          >
            {step.label}
          </Text>
          <Text variant="caption" color={wordColor(step)}>
            {word}
          </Text>
        </View>
        {clickable && !active ? (
          <ShellGlyph name="chevron-right" size="sm" ink={colors['text-tertiary']} />
        ) : null}
      </Pressable>
    </View>
  );
}

function wordColor(step: ResolvedStep): 'danger' | 'success' | 'tertiary' {
  if (step.state === 'errors') {
    return 'danger';
  }
  return step.state === 'done' ? 'success' : 'tertiary';
}

const styles = StyleSheet.create({
  item: {
    position: 'relative',
  },
  connector: {
    position: 'absolute',
    left: 21,
    top: 42,
    bottom: -6,
    width: 2,
    borderRadius: theme.radius['r-pill'],
  },
  connectorDone: {
    backgroundColor: colors.success,
    opacity: 0.35,
  },
  /* The step in view is a chosen row: the control fill, as OneOhm's quiet choice. */
  row: {
    width: '100%',
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: theme.spacing['sp-3'],
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: theme.radius['r-md'],
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: theme.type.roles['body-sm'].fontSize,
  },
  nameActive: {
    fontSize: theme.type.roles['body-sm'].fontSize,
    fontWeight: '700',
    letterSpacing: theme.type.roles.button.letterSpacing,
  },
});
