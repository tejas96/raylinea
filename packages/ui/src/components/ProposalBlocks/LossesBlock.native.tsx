import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../primitives/Text/Text.native';
import { useFormat } from '../MarketProvider/market-context';
import { type BlockInk, useBlockInk } from './block-ink.native';
import { Growing } from './Growing.native';
import { type LossRowView, lossesView } from './ProposalBlocks.losses';
import type { ProposalLossesBlockProps } from './ProposalBlocks.types';

interface Drawn {
  readonly ink: BlockInk;
  readonly paper: boolean;
}

/** How strong the bar of what is left is drawn: the two ends of the list stand out. */
const KEPT_OPACITY = { start: 0.48, left: 0.24, get: 1 } as const;

function LossRow({ row, order, ink, paper }: Drawn & { row: LossRowView; order: number }) {
  const { tone, kept, lost, percent } = row;
  const words = [
    { color: ink.text },
    tone === 'left' ? undefined : styles.strong,
    paper ? styles.smallPaper : undefined,
  ];
  return (
    <View accessible style={[styles.row, paper ? styles.rowPaper : undefined]}>
      <Text variant="body-sm" style={[styles.name, ...words]}>
        {row.name}
      </Text>
      <View style={[styles.bar, paper ? styles.barPaper : undefined]}>
        <Growing
          axis="x"
          order={order}
          style={[
            styles.piece,
            { width: `${kept}%`, backgroundColor: ink.chart1, opacity: KEPT_OPACITY[tone] },
          ]}
        />
        {lost > 0 ? (
          <Growing
            axis="x"
            order={order}
            style={[styles.piece, styles.lost, { width: `${lost}%`, backgroundColor: ink.chart4 }]}
          />
        ) : null}
      </View>
      <Text variant="body-sm" style={[percent === null ? styles.kwhEnd : styles.kwh, ...words]}>
        {row.kwh}
      </Text>
      {percent === null ? null : (
        <Text
          variant="caption"
          style={[styles.share, { color: ink.secondary }, paper ? styles.smallPaper : undefined]}
        >
          {percent}
        </Text>
      )}
    </View>
  );
}

/**
 * Where the sun's energy goes: from the sun on the panels, one loss after the other, to the year the customer
 * gets. The lines add up.
 *
 * WEB → RN MAPPING: the web's four columns are a grid; here the two of figures have a width of their own, so that
 * the name and the bar share out the same rest in each row.
 */
export function ProposalLossesBlock({ mode, ...facts }: ProposalLossesBlockProps) {
  const paper = mode === 'paper';
  const ink = useBlockInk(mode);
  const { rows, note } = lossesView(facts, useFormat());
  return (
    <View style={paper ? undefined : [styles.under, { borderTopColor: ink.lineSoft }]}>
      <Text
        variant="body"
        style={[styles.title, { color: ink.text }, paper ? styles.titlePaper : undefined]}
      >
        {facts.words.title}
      </Text>
      {rows.map((row, at) => (
        <LossRow key={row.key} row={row} order={at} ink={ink} paper={paper} />
      ))}
      <Text
        variant="body-sm"
        style={[
          styles.note,
          { color: ink.secondary },
          paper ? [styles.smallPaper, styles.notePaper] : undefined,
        ]}
      >
        {note}
      </Text>
    </View>
  );
}

const KWH = 72;
const SHARE = 48;
const GAP = theme.spacing['sp-3'];

const styles = StyleSheet.create({
  under: { paddingTop: theme.spacing['sp-4'], borderTopWidth: 1 },
  title: { marginBottom: theme.spacing['sp-2'], fontWeight: '600' },
  titlePaper: { marginBottom: 6, fontSize: theme.type.document['doc-fs'], lineHeight: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: GAP,
    paddingVertical: theme.spacing['sp-1'],
  },
  rowPaper: { paddingVertical: 0 },
  strong: { fontWeight: '600' },
  smallPaper: { fontSize: theme.type.document['doc-fs-small'], lineHeight: 19 },
  name: { flex: 11 },
  bar: { flex: 7, flexDirection: 'row', gap: 1, height: 12 },
  barPaper: { flex: 13 },
  piece: { flexShrink: 1, borderRadius: theme.radius['rf-xs'] },
  lost: { flexShrink: 0, minWidth: 2 },
  kwh: { width: KWH, textAlign: 'right' },
  // The figure of either end stands over the shares too.
  kwhEnd: { width: KWH + GAP + SHARE, textAlign: 'right' },
  share: { width: SHARE, textAlign: 'right' },
  note: { marginTop: GAP },
  notePaper: { marginTop: 8 },
});
