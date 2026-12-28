import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors.native';
import { Text } from '../../primitives/Text/Text.native';
import { Wordmark } from '../Wordmark/Wordmark.native';
import { MARK_SIZE, madeWithParts } from './MadeWith.logic';
import type { MadeWithProps } from './MadeWith.types';

/** Whose tool made what the customer reads: small, at its foot, and never in the company's own place. */
export function MadeWith({ line, ground }: MadeWithProps) {
  const { before, after, heard } = madeWithParts(line);
  const ink =
    ground === undefined
      ? colors['text-tertiary']
      : theme.palettes[ground === 'paper' ? 'light' : 'dark']['text-tertiary'];
  const word = (part: string) =>
    part === '' ? null : <Text style={[styles.word, { color: ink }]}>{part}</Text>;
  return (
    <View accessible accessibilityLabel={heard} style={styles.line}>
      {word(before)}
      <Wordmark size={MARK_SIZE} {...(ground === undefined ? {} : { ground })} />
      {word(after)}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing['sp-2'], flexShrink: 0 },
  word: { fontSize: theme.type.document['doc-fs-small'], lineHeight: 16 },
});
