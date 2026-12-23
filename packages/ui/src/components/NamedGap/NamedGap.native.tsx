import { theme } from '@raylinea/theme';
import type { ReactNode } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
/* The native half of a primitive is imported by file: the folder barrel re-exports `./Text`,
   which tsc's bundler resolution reads as the WEB half even in the native project. */
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import type { TextVariant } from '../../primitives/Text/Text.types';
import { fillActOf, namedGapFor } from './NamedGap.logic';
import type { NamedGapInput, NamedGapScale, NamedGapSpec } from './NamedGap.types';

interface NativeNamedGapProps extends NamedGapSpec {
  style?: StyleProp<ViewStyle>;
}

/* The 6/7/9dp ring and gap values have no step on the 4dp spacing scale — they are the design
   system's own sub-step sizing for a mark that must not outweigh the sentence beside it. */
const RING: Record<NamedGapScale, number> = { headline: 9, field: theme.spacing['sp-2'], cell: 7 };
const GAP: Record<NamedGapScale, number> = { headline: 7, field: 6, cell: 6 };
const WORDS: Record<NamedGapScale, TextVariant> = {
  headline: 'body',
  field: 'body-sm',
  cell: 'body-sm',
};
const JUSTIFY: Record<NonNullable<NamedGapSpec['align']>, ViewStyle['justifyContent']> = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
};

/**
 * **An absent value, rendered honestly, at the scale of the value it replaces.** The
 * missing fields are shown as NAMED GAPS — "no city yet" — and NOTHING IS INVENTED TO FILL A GAP.
 *
 * THE WORDS ARE READ, so they take `text-secondary` and never `text-disabled`. The hollow ring is
 * the second, non-colour channel — the web half draws it as an inset shadow, which on native is
 * the same circle drawn as a 1.5dp border.
 */
export function NamedGap({
  gap,
  scale = 'field',
  align = 'left',
  onFill,
  fillLabel,
  fieldName,
  style,
}: NativeNamedGapProps) {
  if (!gap) return null;
  const act = fillActOf({ onFill, fillLabel, fieldName });
  const ring = RING[scale];
  return (
    <View
      style={[styles.row, { gap: GAP[scale], justifyContent: JUSTIFY[align] }, style]}
      accessible={false}
    >
      <View style={[styles.mark, { gap: GAP[scale] }]}>
        <View
          style={[styles.ring, { width: ring, height: ring, borderRadius: ring / 2 }]}
          importantForAccessibility="no"
        />
        <Text variant={WORDS[scale]} color="secondary" style={styles.words}>
          {gap}
        </Text>
      </View>
      {act === null ? null : (
        <Pressable onPress={act.onFill} accessibilityLabel={act.spokenName} style={styles.fill}>
          <Text variant="body-sm" color="accent" style={styles.fillWords}>
            {act.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export function renderGap(
  spec?: NamedGapInput | null,
  extra: Partial<NamedGapSpec> = {},
): ReactNode {
  return namedGapFor(spec, (plain) => <NamedGap {...plain} {...extra} />);
}

NamedGap.render = renderGap;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  /* The ring and its words never split: the words wrap inside, beside the ring. Only the fill act
     moves down a line. */
  mark: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  ring: {
    flexShrink: 0,
    borderWidth: 1.5,
    borderColor: colors['mark-subtle'],
  },
  words: {
    flexShrink: 1,
  },
  /* The negative margin pulls the 44dp target back flush with the sentence. */
  fill: {
    paddingHorizontal: 10,
    marginHorizontal: -10,
  },
  fillWords: {
    fontWeight: '500',
  } as TextStyle,
});
