import type { TranslatedText } from '@raylinea/contracts';
import type { ThemeColor } from '../../primitives/Color/colors';
import type { ShellGlyphName } from './ShellGlyph.icons';

export type { ShellGlyphName };

/** The size ladder, after OneOhm's web: 12 · 14 · 16 · 18 · 20 · 24 · 32 (`GLYPH_SIZE`). */
export type ShellGlyphSize = 'xs' | 'dense' | 'sm' | 'nav' | 'md' | 'lg' | 'xl';

export interface ShellGlyphProps {
  name: ShellGlyphName;
  /**
   * `lg` (24) on a state's mark, `md` (20) in a menu or a field, `nav` (18) on a sidebar row, `sm` (16) in a row act's `Button`,
   * `dense` (14) beside small words (a chip, a badge, a meta line, a checkbox's tick), `xs` (12) in
   * a dot or a tiny mark, `xl` (32) on a full-screen state. The stroke is the same at every size.
   */
  size?: ShellGlyphSize;
  /**
   * `secondary` at rest, `inverse` on an ink ground, `primary` on a state's mark and in a
   * round shell button, `accent` in a settings row's icon tile (*More*), `danger`
   * on a `Button` whose `tone` is `danger`, so the glyph matches its words, `info` in an info icon
   * circle, `success` on a granted line,
   * `warning` on the billing strip's `Paused` mark. `current` takes the colour of
   * what holds it — the words beside it.
   */
  tone?:
    | 'primary'
    | 'secondary'
    | 'inverse'
    | 'accent'
    | 'info'
    | 'danger'
    | 'success'
    | 'warning'
    | 'current';
  /** A colour its holder already chose (a chip's words, a state's tint); wins over `tone`. */
  ink?: ThemeColor;
  /** The inside of a closed shape: `ink`, its own colour (a preferred star); a colour (a map pin over the tiles). */
  fill?: 'ink' | ThemeColor;
  /** What holds it moves it already, as the checkbox draws its own tick. */
  still?: boolean;
  /**
   * Its spoken name, only when the glyph alone carries a meaning the words around it do not (a
   * chosen chip's tick). Omitted, it is decoration and hidden from assistive tech.
   */
  label?: TranslatedText;
}
