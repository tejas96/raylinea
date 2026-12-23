/* QRCode (native) — same encoder, same failure law: if the payload can't be encoded it SAYS so and
   still shows the link, never an empty square that reads as a QR which merely won't scan.

   One difference from the web half, and it is a rendering detail only: the web draws one <rect> per
   dark module, which at version 10 is ~1,600 nodes. react-native-svg pays a real per-node cost on
   the mid-range Android phones these screens are read on, so the native half emits the same modules
   as one <Path> of 1×1 squares. Identical geometry, identical output, one node. */

import { theme } from '@raylinea/theme';
import { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from '../../primitives/Color/colors';
import { Text } from '../../primitives/Text/Text.native';
import { TONE } from '../../primitives/Tone/tone.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { darkModules, drawableCode, quietZonedSide, wordsWidth } from './QRCode.logic';
import type { QRCodeProps } from './QRCode.types';

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: theme.spacing['sp-2'] },
  // biome-ignore lint/plugin/raw-white: paper — a document, a drawing sheet, a QR code's quiet zone, a brand specimen
  code: { backgroundColor: colors.surface, borderRadius: theme.radius['r-sm'] },
  failed: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing['sp-2'],
    padding: theme.spacing['sp-4'],
    backgroundColor: TONE.warning.tint,
    borderRadius: theme.radius['r-md'],
  },
  failedTitle: { fontWeight: '700' },
  centred: { textAlign: 'center' },
  link: { fontFamily: theme.type.families.mono, textAlign: 'center' },
});

interface NativeQRCodeProps extends QRCodeProps {
  style?: StyleProp<ViewStyle>;
}

/** The dark modules as one path: `M x y h1 v1 h-1 z` per module. */
function modulePath(matrix: boolean[][], quietZone: number): string {
  return darkModules(matrix, quietZone)
    .map(({ x, y }) => `M${x} ${y}h1v1h-1z`)
    .join('');
}

/** The link text — the fallback path, and what a customer reads out over a phone call. */
function LinkText({ value, width }: { value: string; width: number }) {
  return (
    <View style={{ maxWidth: width }}>
      <Text variant="caption" color="secondary" style={styles.link}>
        {value}
      </Text>
    </View>
  );
}

export function QRCode({
  value,
  size = 160,
  label,
  caption,
  quietZone = 4,
  showValue = true,
  errorTitle,
  errorMessage,
  style,
}: NativeQRCodeProps) {
  const result = useMemo(() => drawableCode(value), [value]);

  if (result === null) {
    return (
      /* THE PANEL IS NOT ONE ELEMENT. The web half names this wrapper `role="group"`, which groups
         WITHOUT hiding anything inside it. React Native has no `group` role, and `accessible` is not
         a substitute: it folds the subtree into a single element, so the sentence below ("This link
         is too long to encode…") and the link that is the whole point of failing visibly
         would be swallowed into one concatenated label. The wrapper therefore carries no name — the
         title, the sentence and the link are each read in order, exactly as on the web. */
      <View style={[styles.root, style]}>
        {/* `size` is caller data, not a design value — the only reason a dimension is inline. */}
        <View style={[styles.failed, { width: size, height: size }]}>
          <ShellGlyph name="alert-circle" size="lg" ink={TONE.warning.ink} />
          <Text variant="body-sm" style={styles.failedTitle}>
            {errorTitle}
          </Text>
        </View>
        <View style={{ maxWidth: wordsWidth(size) }}>
          <Text variant="caption" color="secondary" style={styles.centred}>
            {errorMessage}
          </Text>
        </View>
        {value && showValue ? <LinkText value={value} width={wordsWidth(size)} /> : null}
      </View>
    );
  }

  const { matrix, size: n } = result;
  const total = quietZonedSide(n, quietZone);

  return (
    <View style={[styles.root, style]}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${total} ${total}`}
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        style={styles.code}
      >
        {/* biome-ignore lint/plugin/raw-white: paper — a document, a drawing sheet, a QR code's quiet zone, a brand specimen */}
        <Rect width={total} height={total} fill={colors.surface} />
        <Path d={modulePath(matrix, quietZone)} fill={colors['text-primary']} />
      </Svg>
      {caption ? (
        <Text variant="caption" color="tertiary" style={styles.centred}>
          {caption}
        </Text>
      ) : null}
      {showValue ? <LinkText value={value} width={wordsWidth(size)} /> : null}
    </View>
  );
}
