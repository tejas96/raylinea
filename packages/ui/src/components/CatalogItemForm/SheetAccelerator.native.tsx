import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { HueTile } from '../HueTile/HueTile.native';
import { raisedCard } from '../Import/Import.surfaces.native';
import type { SheetAcceleratorProps } from './CatalogItemForm.parts.types';

/**
 * *Add many at once from a spreadsheet* (the 375 frames): the add sheet's one
 * accelerator, a raised tile on its own full-width row that hands the person to the import sheet.
 */
export function SheetAccelerator({ title, sub, disabled, onPress }: SheetAcceleratorProps) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={styles.tile}>
      <HueTile glyph="spreadsheet" hue="teal" size={40} />
      <View style={styles.words}>
        <Text variant="body-sm" bold>
          {title}
        </Text>
        <Text variant="caption" color="secondary">
          {sub}
        </Text>
      </View>
      <ShellGlyph name="chevron-right" size="md" tone="secondary" />
    </Pressable>
  );
}

/* The board's tile: white at e2, its corner 18, 12 by 14 inside, 12 between its parts. */
const styles = StyleSheet.create({
  tile: {
    ...raisedCard,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: theme.spacing['sp-3'],
    paddingVertical: theme.spacing['sp-3'],
    paddingHorizontal: 14,
    borderRadius: theme.radius['r-tile'],
  },
  words: { flex: 1, minWidth: 0, gap: theme.spacing['sp-0-5'] },
});
