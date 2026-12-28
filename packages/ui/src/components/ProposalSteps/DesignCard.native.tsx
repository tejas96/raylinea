import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors.native';
import { Text } from '../../primitives/Text/Text.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { DesignCover } from '../DesignCover/DesignCover.native';
import type { StepSaid } from './ProposalSteps.shared.types';
import { LinkAct, StepTile } from './StepParts.native';
import type { HeldControl } from './step-controls';

/** The design behind a proposal: which one, the way to it, and what the proposal has from it. */
export function DesignCard({ card }: Pick<HeldControl<'design'>, 'card'>) {
  return (
    <StepTile>
      <View style={styles.cover}>
        <DesignCover {...card.cover} />
      </View>
      <View style={styles.head}>
        <Text variant="body" bold style={styles.title}>
          {card.title}
        </Text>
        <View style={styles.act}>
          <LinkAct glyph="arrow-right" {...card.open} />
        </View>
      </View>
      {card.changed === undefined ? null : (
        <View style={styles.changed} accessibilityLiveRegion="polite">
          <ShellGlyph name="alert-triangle" size="sm" tone="warning" />
          <Text variant="body-sm" color="warning" style={styles.changedWords}>
            {card.changed}
          </Text>
        </View>
      )}
      {card.rows.map(({ key, label, line, value }) => (
        <View key={key} style={styles.row} accessible>
          <View style={styles.words}>
            <Text variant="body">{label}</Text>
            {line === undefined ? null : (
              <Text variant="caption" color="secondary">
                {line}
              </Text>
            )}
          </View>
          <Text variant="body" style={styles.value}>
            {value}
          </Text>
        </View>
      ))}
    </StepTile>
  );
}

/** A line under a field, and what can be done about it. */
export function SaidLine({ said }: { said: StepSaid }) {
  return (
    <View style={styles.said} accessibilityLiveRegion="polite">
      <Text variant="body-sm" color="secondary">
        {said.line}
      </Text>
      {said.act === undefined ? null : (
        <View style={styles.act}>
          <LinkAct glyph="arrow-right" {...said.act} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { padding: theme.spacing['sp-2'], paddingBottom: 0 },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: theme.spacing['sp-3'],
    paddingVertical: theme.spacing['sp-2'],
    paddingLeft: theme.spacing['sp-4'],
    paddingRight: theme.spacing['sp-1'],
  },
  title: { flexShrink: 1 },
  changed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing['sp-2'],
    paddingHorizontal: theme.spacing['sp-4'],
    paddingBottom: theme.spacing['sp-3'],
  },
  changedWords: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: theme.spacing['sp-4'],
    paddingVertical: theme.spacing['sp-3'],
    paddingHorizontal: theme.spacing['sp-4'],
    borderTopWidth: 1,
    borderTopColor: colors['line-soft'],
  },
  words: { flex: 1, minWidth: 0 },
  value: { fontWeight: `${theme.type.weights.medium}`, textAlign: 'right', maxWidth: '60%' },
  said: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: theme.spacing['sp-3'],
  },
  /* On a line of its own the act starts where the words over it do. */
  act: { marginLeft: -theme.spacing['sp-3'] },
});
