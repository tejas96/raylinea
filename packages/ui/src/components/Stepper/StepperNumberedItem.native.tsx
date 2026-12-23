import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import type { ResolvedStep } from './resolve-steps';
import { spokenStep, stateWord } from './resolve-steps';
import { numberedNote } from './Stepper.logic';
import type { StepperWords } from './Stepper.types';
import { StepperMarker } from './StepperMarker.native';

interface StepperNumberedItemProps {
  active: boolean;
  index: number;
  last: boolean;
  markerSize: number;
  onPress?: () => void;
  step: ResolvedStep;
  tight: boolean;
  total: number;
  words: StepperWords;
}

/** One marker, its name, and the connector line that runs to the next step. */
export function StepperNumberedItem({
  active,
  index,
  last,
  markerSize,
  onPress,
  step,
  tight,
  total,
  words,
}: StepperNumberedItemProps) {
  const word = stateWord(step, words);
  const note = numberedNote(step);
  /* The line is the control fill, the opposite of what holds it. */
  const { controlFill } = useGround();
  return (
    <View style={[styles.item, last ? styles.itemLast : undefined]}>
      {/* 44dp target around the 28dp marker, the extra taken back as negative margin so the rail's
          geometry is unchanged. */}
      <Pressable
        accessibilityLabel={spokenStep(step, index, total, words)}
        disabled={onPress === undefined}
        onPress={onPress}
        style={styles.node}
      >
        <StepperMarker index={index} size={markerSize} step={step} />
      </Pressable>
      <View
        style={[
          styles.body,
          tight ? styles.bodyTight : undefined,
          last ? styles.bodyLast : undefined,
        ]}
      >
        <View style={styles.name}>
          <Text
            variant="body-sm"
            /* A step not yet reached is read, not quiet (`N4`) — the web half's secondary. */
            color={step.state === 'not-started' ? 'secondary' : 'primary'}
            style={active ? styles.nameActive : styles.nameWords}
          >
            {step.label}
          </Text>
          {note === 'errors' ? (
            <Text variant="caption" color="danger">
              {word}
            </Text>
          ) : null}
          {note === 'optional' ? (
            <Text variant="caption" color="tertiary">
              {words.optional}
            </Text>
          ) : null}
        </View>
        {last ? null : (
          <View
            style={[
              styles.line,
              { backgroundColor: controlFill },
              step.state === 'done' ? styles.lineDone : undefined,
            ]}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  itemLast: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  node: {
    flexShrink: 0,
    width: 44,
    height: 44,
    margin: -8,
  },
  body: {
    flex: 1,
    minWidth: 0,
    paddingTop: theme.spacing['sp-1'],
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing['sp-3'],
  },
  bodyTight: {
    paddingTop: theme.spacing['sp-0-5'],
  },
  /* The last step is as wide as its name: a growing body inside an item sized to its content
     takes the whole row in Yoga, and the steps before it shrank to nothing under its marker. */
  bodyLast: {
    flexGrow: 0,
    flexBasis: 'auto',
  },
  name: {
    minWidth: 0,
    flexShrink: 1,
  },
  nameWords: {
    fontSize: theme.type.roles['body-sm'].fontSize,
  },
  nameActive: {
    fontSize: theme.type.roles['body-sm'].fontSize,
    fontWeight: '700',
    letterSpacing: theme.type.roles.button.letterSpacing,
  },
  line: {
    flex: 1,
    minWidth: 16,
    height: 2,
    borderRadius: theme.radius['r-pill'],
    marginRight: theme.spacing['sp-2'],
  },
  lineDone: {
    backgroundColor: colors.success,
    opacity: 0.35,
  },
});
