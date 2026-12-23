import type { TranslatedText } from '@raylinea/contracts';
import { theme } from '@raylinea/theme';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import type { FocusAfter } from '../../primitives/FocusAfter';
import { useGround } from '../../primitives/Ground/Ground.native';
import { MIN_TOUCH_TARGET } from '../../primitives/Pressable';
import { Text } from '../../primitives/Text/Text.native';
import { TONE } from '../../primitives/Tone/tone.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { RetryButton } from '../Button/RetryButton.native';
import type { EmptySceneName } from '../EmptyScene/EmptyScene.types';
import { StateRegion } from '../StateBody/StateRegion.native';
import { rowNoteOf, TABLE_SKELETON_ROWS, tableMessageMarkOf } from './DataTableChrome.logic';

/* DataTable — the loading skeleton, the blocked-state message and the row's own line. Split out
   of DataTableChrome.native.tsx so no file runs past 300 lines. */

const styles = StyleSheet.create({
  note: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  noteText: { flexShrink: 1 },
  noteAction: { marginLeft: 'auto' },
  skeletonStack: { padding: theme.spacing['sp-2'] },
  skeletonHead: { height: MIN_TOUCH_TARGET, backgroundColor: colors.canvas },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing['sp-5'] },
  /* The phone's loading shape: one 76px card per record, matching the cards it becomes. */
  skeletonCard: {
    height: 76,
    padding: theme.spacing['sp-4'],
    marginBottom: theme.spacing['sp-2'],
    borderRadius: theme.radius['r-md'],
    backgroundColor: colors['surface-alt'],
  },
  skeletonZebra: { backgroundColor: colors['surface-alt'] },
  bar: {
    height: theme.spacing['sp-3'],
    borderRadius: theme.radius['rf-md'],
    backgroundColor: colors['canvas-sunken'],
  },
});

/**
 * **The table loads in the shape it will take.** The wide form draws a header bar over `rowH`-tall
 * zebra rows; the stacked form draws the 76px cards it becomes. A single card skeleton under a
 * table that resolves wide is a reflow the reader has to re-read — the rule reaching the
 * loading state, and the same branch the web half takes.
 */
export function TableSkeleton({
  stacked,
  rowH = 64,
  edge = theme.spacing['sp-6'],
  label,
}: {
  stacked: boolean;
  /** The loading table's name, spoken. */
  label: TranslatedText;
  /** The density's row height — the wide form's rows are the height the real ones will be. */
  rowH?: number;
  edge?: number;
}) {
  const { ground } = useGround();
  const wideRow = { height: rowH, paddingHorizontal: edge };
  return (
    /* Web's skeleton is `role="status"`. RN has no `status`, and `progressbar` would report a
       position five blank rows have none of — the table does not know how many records are coming.
       `accessible` is safe here and only here in this file: the skeleton has no row tick, no live
       cell and no row action, so folding it puts no 44dp control out of reach. */
    <View
      accessible
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={stacked ? styles.skeletonStack : null}
    >
      {stacked ? null : <View style={styles.skeletonHead} />}
      {TABLE_SKELETON_ROWS.map((row, index) => (
        <View
          key={row}
          style={[
            styles.skeletonRow,
            stacked ? styles.skeletonCard : wideRow,
            stacked || index % 2 === 1 ? styles.skeletonZebra : { backgroundColor: ground },
          ]}
        >
          <View style={[styles.bar, { width: '28%' }]} />
          <View style={[styles.bar, { width: '18%' }]} />
          <View style={{ flex: 1 }} />
          <View style={[styles.bar, { width: '14%' }]} />
        </View>
      ))}
    </View>
  );
}

/** The centred body of a blocked surface. `warning` is the error form and carries the retry. */
export function TableMessage({
  tone,
  title,
  message,
  onRetry,
  retryLabel,
  action,
  scene,
  focusAfter,
}: {
  tone?: 'warning';
  title: ReactNode;
  message?: ReactNode;
  onRetry?: () => void;
  retryLabel?: TranslatedText;
  action?: ReactNode;
  /** A calm line drawing in place of the mark (`EmptyScene`): the empty list's own art. */
  scene?: EmptySceneName;
  /** Where the reader lands once *Try again* has gone with this message. */
  focusAfter: FocusAfter;
}) {
  return (
    <StateRegion
      tone={tone}
      glyph={tableMessageMarkOf(tone)}
      scene={scene}
      title={title}
      message={message}
      action={
        <>
          <RetryButton onRetry={onRetry} label={retryLabel} focusAfter={focusAfter} />
          {action}
        </>
      }
    />
  );
}

/** The row's own line: what is wrong, in words, under the cells it is about. */
export function RowNote({
  issue,
  fixed,
  action,
  fixedLine,
}: {
  issue: TranslatedText | null;
  fixed: boolean | TranslatedText | null;
  action: ReactNode;
  /** A fixed row's line when the caller gave none of its own. */
  fixedLine: TranslatedText;
}) {
  const { warn, text, glyph } = rowNoteOf(issue, fixed, fixedLine);
  const stroke = warn ? TONE.warning.ink : TONE.success.ink;
  return (
    <View style={styles.note}>
      <ShellGlyph name={glyph} size="sm" ink={stroke} />
      <Text variant="body-sm" color={warn ? 'warning' : 'success'} style={styles.noteText}>
        {text}
      </Text>
      {action === undefined || action === null ? null : (
        <View style={styles.noteAction}>{action}</View>
      )}
    </View>
  );
}
