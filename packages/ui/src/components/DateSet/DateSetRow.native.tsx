import { theme } from '@raylinea/theme';
import { Text as RNText, StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useFocusAfter } from '../../primitives/FocusAfter';
import { GroundProvider, tileSurface } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { TONE } from '../../primitives/Tone/tone.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
/* Cross-component imports in a native half point at the NATIVE file: a folder barrel re-exports
   `./<Name>`, which tsc's bundler resolution reads as the WEB half even in the native project. */
import { ComplianceFloor } from '../ComplianceFloor/ComplianceFloor.native';
import { ValueSource } from '../ValueSource/ValueSource.native';
import { dateRowReading } from './DateSet.logic';
import type { DateSetRowProps } from './DateSet.types';
import { floorFor } from './date-set-floor';

/* A row is one tile: `tileSurface` draws its grey and its flat rest — the web half's
   `.hg-date-set-row` on `Ground.css`'s tiles list — and the refusal's tint replaces the grey. */
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing['sp-2'],
    padding: theme.spacing['sp-3'],
    borderRadius: theme.radius['r-lg'],
  },
  rowFunctional: { borderRadius: theme.radius['r-card-functional'] },
  rowBlocked: { backgroundColor: TONE.warning.tint },
  body: { flex: 1, minWidth: 0, gap: theme.spacing['sp-1'] },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: theme.spacing['sp-2'],
  },
  date: {
    fontFamily: theme.type.families.mono,
    fontSize: theme.type.roles['body-sm'].fontSize,
    color: colors['text-primary'],
  },
  name: {
    fontFamily: theme.type.families.sans,
    fontSize: theme.type.roles['body-sm'].fontSize,
    fontWeight: '500',
    color: colors['text-primary'],
  },
  delete: { width: 44, height: 44, borderRadius: theme.radius['r-pill'] },
});

/** One date. Deletability follows origin: a tenant row has a 44dp delete, a pack row has the floor. */
export function DateSetRow({
  entry,
  mkt,
  packName,
  floor,
  words,
  floorWords,
  blocked,
  density,
  onRemove,
  focusAfter,
}: DateSetRowProps) {
  const row = dateRowReading({ entry, mkt, packName, words, onRemove });
  const leaving = useFocusAfter(focusAfter);
  return (
    <View
      role="listitem"
      style={[
        tileSurface,
        styles.row,
        density === 'functional' ? styles.rowFunctional : null,
        blocked ? styles.rowBlocked : null,
      ]}
    >
      <GroundProvider ground="tile">
        <View style={styles.body}>
          <View style={styles.head}>
            <RNText style={styles.date}>{row.date}</RNText>
            <Text variant="caption" color="tertiary">
              {row.weekday}
            </Text>
          </View>
          {entry.name === undefined ? null : <RNText style={styles.name}>{entry.name}</RNText>}
          {/* Origin as persistent content — the same which-layer-supplied-this the rates panel
              renders, so it is the same component. Never a tone and never a tooltip. */}
          <ValueSource {...row.origin} />
          {/* Deletability follows origin: the floor takes the delete's place. */}
          {row.pack ? (
            <ComplianceFloor {...floorFor(entry, packName, floor, words, floorWords)} />
          ) : null}
        </View>
        {row.remove === null ? null : (
          <Pressable
            accessibilityLabel={words.remove(row.spoken)}
            onPress={leaving(row.remove)}
            style={styles.delete}
          >
            <ShellGlyph name="trash" size="sm" ink={colors['text-secondary']} />
          </Pressable>
        )}
      </GroundProvider>
    </View>
  );
}
