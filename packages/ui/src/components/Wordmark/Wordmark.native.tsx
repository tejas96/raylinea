import { theme } from '@raylinea/theme';
import { useId, useState } from 'react';
import type { LayoutChangeEvent, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { Text as RNText, StyleSheet, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import type { ThemeColor } from '../../primitives/Color/colors';
import { colors } from '../../primitives/Color/colors';
/* The primitive's NATIVE half is imported by path: tsc has no `moduleSuffixes` configured, so
   the barrel would hand this file the web signature. Metro resolves the explicit path
   identically, and no web bundler ever reads a .native.tsx. */
import { Text } from '../../primitives/Text/Text.native';
import { BrandGradientDefs } from '../../utils/brand-gradient.native';
import { nearestGlyphSize } from '../AppShell/ShellGlyph.logic';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { LINEA, PRODUCT_NAME, RAY, SUN_SHARE } from './Wordmark.name';
import type { LogoTileProps, ProductMarkProps, WordmarkProps } from './Wordmark.types';

/** −0.03em, the system's own display tracking, expressed against the caller's size. */
const TRACKING = -0.03;
/** Where Geist Bold's baseline sits in a line box as tall as the size — measured on the web half. */
const BASELINE = 0.78;
/** Geist Bold's runs are about this many em wide; the measuring twins correct them on first layout. */
const RAY_WIDTH_EM = 1.7;
const LINEA_WIDTH_EM = 2.3;

interface NativeWordmarkProps extends WordmarkProps {
  style?: StyleProp<ViewStyle>;
}
interface NativeLogoTileProps extends LogoTileProps {
  style?: StyleProp<ViewStyle>;
}

function inkOf(tone: WordmarkProps['tone']): ThemeColor {
  return tone === 'onDark' ? colors['text-inverse'] : colors['text-primary'];
}

function baseType(size: number, tone: WordmarkProps['tone']): TextStyle {
  return {
    fontFamily: theme.type.families.sans,
    fontWeight: '700',
    fontSize: size,
    lineHeight: size,
    letterSpacing: size * TRACKING,
    color: inkOf(tone),
  };
}

/** Laid out, never seen: it measures the run an SVG text must be as wide as. */
function MeasuringTwin({
  run,
  type,
  onWidth,
}: {
  run: string;
  type: TextStyle;
  onWidth: (width: number) => void;
}) {
  return (
    <RNText
      onLayout={(event: LayoutChangeEvent) => onWidth(event.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[type, styles.twin]}
    >
      {run}
    </RNText>
  );
}

/**
 * The identity. "Ray" is type in ink; "linea" is the same type filled with `--gradient-brand`
 * — real gradient TYPE, as the web half clips it, never a colour per letter. RN cannot clip a
 * gradient to text, so BOTH runs are SVG text at one `y`: a native `Text` beside SVG text sits on
 * a different baseline on each platform, which lifted "linea" on Android and dropped it on iOS.
 * Invisible measuring twins make each run exactly as wide as the type it stands for.
 */
export function Wordmark({ size = 22, tone = 'default', style }: NativeWordmarkProps) {
  const base = baseType(size, tone);
  const gradientId = `hg-wordmark-${useId()}`;
  const [rayWidth, setRayWidth] = useState(size * RAY_WIDTH_EM);
  const [lineaWidth, setLineaWidth] = useState(size * LINEA_WIDTH_EM);
  if (tone === 'mono') {
    return <Text style={[base, style]}>{PRODUCT_NAME}</Text>;
  }
  const run = {
    y: size * BASELINE,
    fontFamily: theme.type.families.sans,
    fontSize: size,
    fontWeight: '700' as const,
    letterSpacing: size * TRACKING,
  };
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={PRODUCT_NAME}
      style={[{ width: rayWidth + lineaWidth, height: size }, style]}
    >
      <MeasuringTwin run={RAY} type={base} onWidth={setRayWidth} />
      <MeasuringTwin run={LINEA} type={base} onWidth={setLineaWidth} />
      <Svg width={rayWidth + lineaWidth} height={size}>
        <BrandGradientDefs id={gradientId} />
        <SvgText {...run} x={0} fill={inkOf(tone)}>
          {RAY}
        </SvgText>
        <SvgText {...run} x={rayWidth} fill={`url(#${gradientId})`}>
          {LINEA}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  twin: { position: 'absolute', left: 0, top: 0, opacity: 0 },
});

export function LogoTile({ size = 40, radius, style }: NativeLogoTileProps) {
  const gradientId = `hg-logo-tile-${useId()}`;
  const corner = radius ?? size / 2;
  const frame: ViewStyle = {
    width: size,
    height: size,
    borderRadius: corner,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  };
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={PRODUCT_NAME}
      style={[frame, style]}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <BrandGradientDefs id={gradientId} diagonal />
        <Rect
          x="0"
          y="0"
          width={size}
          height={size}
          rx={corner}
          ry={corner}
          fill={`url(#${gradientId})`}
        />
      </Svg>
      <ShellGlyph
        name="sun"
        size={nearestGlyphSize(size * SUN_SHARE)}
        // biome-ignore lint/plugin/raw-white: brand — the sun on the logo disc reads light on its gradient
        ink={colors['text-inverse']}
      />
    </View>
  );
}

/** The brand where a door or the shell names the product: the wordmark alone, until a new mark is drawn. */
export function ProductMark({ size = 32 }: ProductMarkProps) {
  return <Wordmark size={size === 32 ? 21 : 25} />;
}
