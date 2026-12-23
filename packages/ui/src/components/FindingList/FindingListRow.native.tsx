import type { TranslatedText } from '@raylinea/contracts';
import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import type { ThemeColor } from '../../primitives/Color/colors';
import { colors } from '../../primitives/Color/colors';
import { GroundProvider, tileSurface } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { TONE } from '../../primitives/Tone/tone.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { Button } from '../Button/Button.native';
import { renderPending } from '../PendingAction/PendingAction.native';
import { StatusMark } from '../StatusMark/StatusMark.native';
import type { StatusTone } from '../StatusMark/StatusMark.types';
import type { Finding, FindingListWords, FindingStatus } from './FindingList.types';
import { jumpWords, statusOf } from './FindingList.verdict';
import { FINDING_MARK_GLYPH, findingJump, findingStatusLabel } from './FindingListRow.logic';

/** The three statuses in the StatusMark vocabulary. Ready is a pass, not an absence. */
export const FINDING_TONE: Record<FindingStatus, StatusTone> = {
  blocking: 'danger',
  attention: 'warning',
  ready: 'success',
};

/* The warning MARK takes --warning-text: plain --warning clears no contrast floor. */
const MARK_FILL: Record<FindingStatus, ThemeColor> = {
  blocking: colors.danger,
  attention: TONE.warning.ink,
  ready: colors.success,
};

/** The row's own mark. The status pill beside it therefore needs no second glyph. */
function Mark({ status }: { status: FindingStatus }) {
  return (
    <View style={[styles.mark, { backgroundColor: MARK_FILL[status] }]}>
      <ShellGlyph
        name={FINDING_MARK_GLYPH[status]}
        size="xs"
        // biome-ignore lint/plugin/raw-white: on-accent — a knob or a mark on the accent or the dark fill
        ink={colors['text-inverse']}
      />
    </View>
  );
}

interface FindingListRowProps {
  finding: Finding;
  words: FindingListWords;
  onJump?: (finding: Finding) => void;
  jumpLabel?: TranslatedText;
}

/**
 * One finding: the mark, the check, its meaning in plain language, and the act that fixes it. A
 * finding is one tile — the web half's `.hg-finding-row` on `Ground.css`'s tiles list —
 * so its controls turn white.
 */
export function FindingListRow({ finding, words, onJump, jumpLabel }: FindingListRowProps) {
  const status = statusOf(finding);
  const jump = findingJump(finding, onJump);
  const jumpName = jumpWords(finding, words, jumpLabel);
  const pending = renderPending(finding.pending, { size: 12 });
  return (
    <View style={[tileSurface, styles.row]}>
      <GroundProvider ground="tile">
        <Mark status={status} />
        <View style={styles.body}>
          <View style={styles.head}>
            <Text variant="body" style={styles.title}>
              {finding.title}
            </Text>
            <StatusMark
              tone={FINDING_TONE[status]}
              label={findingStatusLabel(finding, status, words)}
              mark={false}
            />
          </View>
          {/* The meaning in plain language, always — a check name is not a sentence. */}
          {finding.meaning === undefined ? null : (
            <Text variant="body-sm" color="secondary">
              {finding.meaning}
            </Text>
          )}
          {finding.family === undefined ? null : (
            <Text variant="caption" color="tertiary">
              {finding.family}
            </Text>
          )}
          {pending}
          {jump === undefined && finding.fix === undefined ? null : (
            <View style={styles.acts}>
              {jump === undefined ? null : (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={jump}
                  iconRight={
                    <ShellGlyph name="arrow-right" size="dense" ink={colors['text-primary']} />
                  }
                >
                  {jumpName}
                </Button>
              )}
              {/* The second, inline one-tap fix — "Auto-string now". Optional by design: most findings have no such act. */}
              {finding.fix === undefined ? null : (
                <Pressable onPress={finding.fix.onFix} style={styles.fix}>
                  <Text variant="body" style={styles.fixWords}>
                    {finding.fix.label}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </GroundProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: theme.spacing['sp-3'],
    paddingVertical: 14,
    paddingHorizontal: theme.spacing['sp-4'],
    borderRadius: theme.radius['r-card-functional'],
    alignItems: 'flex-start',
  },
  mark: {
    width: 18,
    height: 18,
    flexShrink: 0,
    borderRadius: theme.radius['r-pill'],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  body: {
    flex: 1,
    gap: 6,
  },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing['sp-2'],
  },
  title: {
    fontWeight: '500',
  },
  acts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing['sp-2'],
    marginTop: theme.spacing['sp-0-5'],
  },
  fix: {
    paddingHorizontal: theme.spacing['sp-4'],
    borderRadius: theme.radius['r-pill'],
    backgroundColor: colors['accent-subtle'],
  },
  fixWords: {
    fontWeight: '700',
    color: colors.accent,
  },
});
