import { theme } from '@raylinea/theme';
import { type ColorValue, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../../primitives/Color/colors';
import { LOGO, LOGO_VIEW_BOX, logoBox, PRODUCT_NAME, TILE, TILE_VIEW_BOX } from './Wordmark.shapes';
import type { LogoTileProps, WordmarkProps } from './Wordmark.types';

const GROUND_INK = {
  paper: theme.palettes.light['logo-ink'],
  dark: theme.palettes.dark['logo-ink'],
} as const;

function Sign({
  ink,
  lineWidth,
  sunRadius,
}: {
  ink: ColorValue;
  lineWidth: number;
  sunRadius: number;
}) {
  return (
    <>
      <Path
        d={LOGO.line}
        fill="none"
        stroke={ink}
        strokeWidth={lineWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle {...LOGO.sun} r={sunRadius} fill={colors['logo-sun']} />
    </>
  );
}

/** The Raylinea logo: the sign and the name. */
export function Wordmark({ size = 22, ground }: WordmarkProps) {
  const ink = ground === undefined ? colors['logo-ink'] : GROUND_INK[ground];
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={PRODUCT_NAME}
      style={logoBox(size)}
    >
      {/* The box holds the size: the Svg would cut its own width and height to whole points. */}
      <Svg width="100%" height="100%" viewBox={LOGO_VIEW_BOX}>
        <Sign ink={ink} lineWidth={LOGO.lineWidth} sunRadius={LOGO.sunRadius} />
        <Path d={LOGO.name} fill={ink} fillRule="evenodd" />
      </Svg>
    </View>
  );
}

/** The app icon: the sign on its navy square. */
export function LogoTile({ size }: LogoTileProps) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={PRODUCT_NAME}>
      <Svg width={size} height={size} viewBox={TILE_VIEW_BOX}>
        <Rect
          x={TILE.x}
          y={TILE.y}
          width={TILE.side}
          height={TILE.side}
          rx={TILE.corner}
          fill={colors['logo-tile']}
        />
        <Sign ink={colors['on-logo-tile']} lineWidth={TILE.lineWidth} sunRadius={TILE.sunRadius} />
      </Svg>
    </View>
  );
}
