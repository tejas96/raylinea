import { theme } from '@raylinea/theme';
import { useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

const STOPS = (['scene-sun-1', 'scene-sun-2', 'scene-sun-3', 'scene-sun-4'] as const).map(
  (name, i, all) => ({ at: i / (all.length - 1), colour: theme.palettes.light[name] }),
);

const HEIGHT = 12;

/**
 * The colours the panels of the pictures have, from the least sun to the most. Drawn at its measured width: a
 * drawing of 100 % keeps its first width when a page that is fitted lays its body out wider.
 */
export function SunKey({ paper }: { paper: boolean }) {
  const id = useId();
  const [width, setWidth] = useState(0);
  return (
    <View
      style={[styles.key, paper ? styles.paper : styles.link]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Svg width={width} height={HEIGHT}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            {STOPS.map(({ at, colour }) => (
              <Stop key={at} offset={at} stopColor={colour} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width={width} height={HEIGHT} rx={HEIGHT / 2} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  key: { height: HEIGHT },
  link: { marginTop: theme.spacing['sp-4'] },
  paper: { marginTop: 14 },
});
