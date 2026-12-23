import { Pressable as RNPressable, StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Text } from '../../primitives/Text/Text.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
/* Cross-component imports in a native half point at the NATIVE file: a folder barrel re-exports
   `./<Name>`, which tsc's bundler resolution reads as the WEB half even in the native project. */
import { Checkbox } from '../Checkbox/Checkbox.native';
import type { ProvenanceProps } from '../Provenance/Provenance.types';
import type { ColumnSortState } from './DataTable.logic';
import {
  alignOf,
  densitySpecOf,
  QUIET_HEAD,
  selectAllLabelOf,
  sortGlyphOf,
  sortStateOf,
} from './DataTable.logic';
import type { DataTableProps, DataTableSort, DataTableWords } from './DataTable.types';
import { alignStyle, cellBox } from './DataTableCellShell.native';
import { tickPullback } from './DataTableChrome.native';
import type { DataTableColumn } from './DataTableColumn.types';
import { ColumnTier } from './DataTableProvenance.native';

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  headCell: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});

function SortGlyph({ dir, active }: { dir: DataTableSort['dir'] | null; active: boolean }) {
  return (
    <View style={{ opacity: active ? 1 : 0.35 }}>
      <ShellGlyph name={sortGlyphOf(dir)} size="xs" ink={colors['text-tertiary']} />
    </View>
  );
}

/**
 * **How the header announces its sort.** RN has no `aria-sort`, so the fact the web half puts on
 * the `<th>` (`DataTableHead.tsx:28-31`) rides in the button's own accessible name: which column
 * is sorted, and which way. Left to the glyph it would be direction by path and opacity — state by
 * shape and colour alone, which is not allowed.
 */
function sortedName(label: string, state: ColumnSortState, words: DataTableWords) {
  if (!state.active) return words.notSorted(label);
  return state.dir === 'desc' ? words.sortedDescending(label) : words.sortedAscending(label);
}

/** What pressing it does next — the same flip `state.next` carries. */
function sortHint(state: ColumnSortState, words: DataTableWords) {
  return state.next.dir === 'desc' ? words.sortsDescending : words.sortsAscending;
}

/**
 * One column's name, and the glyph saying which way it sorts. A sortable header is a button; a
 * fixed one is the same box without the press, so the header row keeps its rhythm either way.
 */
function HeadCell<Row>({
  column,
  state,
  gutter,
  onSort,
  tableSpec,
  quiet,
  words,
}: {
  column: DataTableColumn<Row>;
  state: ColumnSortState;
  gutter: number;
  quiet: boolean;
  onSort: (next: DataTableSort) => void;
  tableSpec: ProvenanceProps | null;
  words: DataTableWords;
}) {
  const inner = (
    <View style={styles.headCell}>
      <Text variant={quiet ? 'caption' : 'overline'} color={state.active ? 'primary' : 'secondary'}>
        {column.label}
      </Text>
      {state.canSort ? <SortGlyph dir={state.dir} active={state.active} /> : null}
      <ColumnTier column={column} tableSpec={tableSpec} />
    </View>
  );

  return (
    <View
      style={[cellBox(column.width), { paddingHorizontal: gutter }, alignStyle(alignOf(column))]}
    >
      {state.canSort ? (
        <RNPressable
          accessibilityRole="button"
          accessibilityLabel={sortedName(column.label, state, words)}
          accessibilityHint={sortHint(state, words)}
          onPress={() => onSort(state.next)}
        >
          {inner}
        </RNPressable>
      ) : (
        inner
      )}
    </View>
  );
}

/**
 * The wide form's header — the same overline micro-label the web half uses, separating from the
 * rows by luminance and weight rather than by a rule.
 */
export function DataTableHead<Row>({
  columns,
  selectable,
  allSelected,
  onToggleAll,
  sortable,
  sort,
  onSort,
  hasActions,
  density,
  quiet = false,
  tableSpec,
  words,
}: {
  columns: DataTableProps<Row>['columns'];
  selectable: boolean;
  allSelected: boolean;
  onToggleAll: () => void;
  sortable: boolean;
  sort: DataTableSort | null | undefined;
  onSort: (next: DataTableSort) => void;
  hasActions: boolean;
  density: NonNullable<DataTableProps<Row>['density']>;
  /** The quiet head: sentence-case caption labels over a 16px gap (design-system change 20). */
  quiet?: boolean;
  /** The table-wide statement a column's tier is measured against, resolved once by the grid. */
  tableSpec: ProvenanceProps | null;
  words: DataTableWords;
}) {
  const spec = densitySpecOf(density, quiet);
  const gutter = { paddingHorizontal: spec.gutter };
  const { ground } = useGround();

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: ground },
        { minHeight: spec.headH, paddingHorizontal: spec.edge - spec.gutter },
        quiet ? { alignItems: 'flex-start', paddingBottom: QUIET_HEAD.headGap } : null,
      ]}
    >
      {selectable ? (
        <View style={[{ width: spec.selW }, gutter]}>
          <Checkbox
            checked={allSelected}
            ariaLabel={selectAllLabelOf(allSelected, words)}
            onChange={onToggleAll}
            style={tickPullback}
          />
        </View>
      ) : null}
      {columns.map((column) => (
        <HeadCell
          key={column.key}
          column={column}
          state={sortStateOf(column, sortable, sort)}
          gutter={spec.gutter}
          onSort={onSort}
          tableSpec={tableSpec}
          quiet={quiet}
          words={words}
        />
      ))}
      {hasActions ? <View style={[{ width: spec.actW }, gutter]} /> : null}
    </View>
  );
}
