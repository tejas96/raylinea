import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Text } from '../../primitives/Text/Text.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import type { ResolvedStep } from './resolve-steps';

interface NativeStepperMarkerProps {
  index: number;
  size?: number;
  step: ResolvedStep;
}

/**
 * The step's glyph. Each state has its own — a tick, an exclamation, a number in an accent ring,
 * a plain number — so a step's state is never carried by colour alone. A step not yet done
 * is a disc in the control fill, the opposite of what holds it, never an outline ring.
 *
 * The in-progress ring is web's `box-shadow: 0 0 0 5px`; RN's `outline*` props are the one
 * equivalent that adds no layout, which the rail's connector geometry depends on.
 */
export function StepperMarker({ index, size = 28, step }: NativeStepperMarkerProps) {
  const { controlFill } = useGround();
  const shape = { width: size, height: size, minWidth: size, borderRadius: size / 2 };
  if (step.state === 'done' || step.state === 'errors') {
    const done = step.state === 'done';
    return (
      <View style={[styles.marker, shape, done ? styles.done : styles.errors]}>
        <ShellGlyph
          name={done ? 'check' : 'alert'}
          size="dense"
          // biome-ignore lint/plugin/raw-white: on-accent — a knob or a mark on the accent or the dark fill
          ink={colors['text-inverse']}
        />
      </View>
    );
  }
  const running = step.state === 'in-progress';
  return (
    <View
      style={[
        styles.marker,
        shape,
        { backgroundColor: controlFill },
        running ? styles.running : null,
      ]}
    >
      {/* Text inside a well is secondary or stronger. */}
      <Text variant="caption" color={running ? 'accent' : 'secondary'} style={styles.number}>
        {String(index + 1)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  marker: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  done: {
    backgroundColor: colors.success,
  },
  errors: {
    backgroundColor: colors.danger,
  },
  running: {
    outlineWidth: 5,
    outlineColor: colors['accent-subtle'],
    outlineStyle: 'solid',
  },
  number: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
