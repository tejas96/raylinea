import { theme } from '@raylinea/theme';
import { Defs, LinearGradient, Stop } from 'react-native-svg';

/**
 * `--gradient-brand` for React Native: the brand's green → teal → blue, left to right, declared
 * once so a hero's top line and a progress fill never carry a second copy. Render inside an
 * `<Svg>`, then fill with `url(#id)`.
 */
export function BrandGradientDefs({ id }: { id: string }) {
  return (
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
        {theme.brand.gradient.map((stop) => (
          <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
        ))}
      </LinearGradient>
    </Defs>
  );
}
