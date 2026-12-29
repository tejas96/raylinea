import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../primitives/Text/Text.native';
import { QRCode } from '../QRCode/QRCode.native';
import { useBlockInk } from './block-ink.native';
import { SCAN_SIDE } from './ProposalBlocks.facts';
import type { ProposalScanBlockProps } from './ProposalBlocks.types';

/** On paper, the code that opens the customer's own house in 3D; on a draft, the place it will have. */
export function ProposalScanBlock({ link, words }: ProposalScanBlockProps) {
  const ink = useBlockInk('paper');
  return (
    <View style={styles.block}>
      {link === null ? (
        <View style={[styles.place, { borderColor: ink.tertiary }]} />
      ) : (
        <QRCode value={link} size={SCAN_SIDE} showValue={false} {...words.code} />
      )}
      <View style={styles.words}>
        <Text variant="body" style={[styles.title, { color: ink.text }]}>
          {words.title}
        </Text>
        <Text variant="body" style={[styles.line, { color: ink.secondary }]}>
          {link === null ? words.draft : words.line}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  place: {
    width: SCAN_SIDE,
    height: SCAN_SIDE,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: theme.radius['r-sm'],
  },
  words: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontWeight: '600', fontSize: theme.type.document['doc-fs'], lineHeight: 24 },
  line: { fontSize: theme.type.document['doc-fs-small'], lineHeight: 20 },
});
