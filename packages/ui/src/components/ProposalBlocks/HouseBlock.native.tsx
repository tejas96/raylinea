import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../primitives/Text/Text.native';
import { ProposalPicture } from '../ProposalPicture/ProposalPicture.native';
import { useBlockInk } from './block-ink.native';
import type { ProposalHouseBlockProps } from './ProposalBlocks.types';

/** The customer's house, with its panels: the whole of it, then two small ones with what they show. */
export function ProposalHouseBlock({ mode, house, small = true, words }: ProposalHouseBlockProps) {
  const ink = useBlockInk(mode);
  const paper = mode === 'paper';
  const pair = [
    { src: house.top, caption: words.top },
    { src: house.close, caption: words.close },
  ];
  return (
    <View style={paper ? styles.paper : styles.block}>
      <ProposalPicture
        src={house.whole}
        style={[styles.picture, paper ? styles.wholePaper : styles.whole]}
      />
      {small ? (
        <View style={[styles.pair, paper ? styles.paper : styles.block]}>
          {pair.map(({ src, caption }) => (
            <View key={caption} style={styles.one}>
              <ProposalPicture
                src={src}
                style={[styles.picture, paper ? styles.smallPaper : styles.small]}
              />
              <Text
                variant="caption"
                style={[{ color: ink.secondary }, paper ? styles.captionPaper : undefined]}
              >
                {caption}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: theme.spacing['sp-3'] },
  paper: { gap: 16 },
  picture: { borderRadius: theme.radius['r-sm'] },
  whole: { aspectRatio: 2 },
  wholePaper: { aspectRatio: 3 },
  pair: { flexDirection: 'row' },
  one: { flex: 1, gap: 7 },
  small: { aspectRatio: 1.5 },
  smallPaper: { height: 164 },
  captionPaper: { fontSize: theme.type.document['doc-fs-small'], lineHeight: 18 },
});
