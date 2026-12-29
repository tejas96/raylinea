import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Text } from '../../primitives/Text/Text.native';
import { ProposalPicture } from '../ProposalPicture/ProposalPicture.native';
import type { DesignCoverProps } from './DesignCover.types';

/** A design's cover, on the phone. */
export function DesignCover({ picture, words, mark }: DesignCoverProps) {
  const { ground } = useGround();
  const marked = mark !== undefined;
  return (
    <View
      style={[
        styles.cover,
        picture !== null ? styles.pictured : marked ? styles.marked : undefined,
      ]}
    >
      {picture === null ? (
        <Text variant="body-sm" color="secondary" align="center">
          {words.none}
        </Text>
      ) : (
        <ProposalPicture src={picture.url} style={styles.picture} />
      )}
      {marked ? (
        /* The mark is backed by the card colour, so it reads over whatever the cover shows. */
        <View style={[styles.mark, { backgroundColor: ground }]}>{mark}</View>
      ) : null}
      {picture?.googleMap ? (
        <View style={[styles.credit, { backgroundColor: ground }]}>
          <Text variant="caption" color="secondary">
            {words.imagery}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: theme.spacing['sp-16'],
    padding: theme.spacing['sp-2'],
    borderRadius: theme.radius['r-sm'],
    borderWidth: 1,
    borderColor: colors['line-soft'],
    backgroundColor: colors['canvas-sunken'],
    overflow: 'hidden',
  },
  /* Lower than the file, which holds more ground round the house than a card has room for. */
  pictured: { aspectRatio: 2.4, padding: 0 },
  picture: { ...StyleSheet.absoluteFill },
  /* The mark lies on the cover's corner, so the words under it start below it. */
  marked: {
    paddingTop: theme.spacing['sp-2'] + theme.layout['badge-h'] + theme.spacing['sp-1'],
  },
  mark: {
    position: 'absolute',
    top: theme.spacing['sp-2'],
    start: theme.spacing['sp-2'],
    borderRadius: theme.radius['r-badge'],
    ...theme.elevation.e1,
  },
  credit: {
    position: 'absolute',
    bottom: 0,
    end: 0,
    paddingHorizontal: theme.spacing['sp-2'],
    borderTopStartRadius: theme.radius['r-sm'],
  },
});
