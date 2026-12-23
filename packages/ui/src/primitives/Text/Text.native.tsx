import { theme } from '@raylinea/theme';
import { Children, isValidElement, type ReactNode } from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import { Platform, Text as RNText, StyleSheet } from 'react-native';
import type { ThemeColor } from '../Color/colors';
import { colors } from '../Color/colors';
import { TONE } from '../Tone/tone.native';
import { isBrandRun, isMono, lineHeightFor, roleOf, runsOfString } from './Text.logic';
import type { TextAlign, TextColor, TextProps, TextVariant } from './Text.types';

const R = theme.type.roles;
const sans = theme.type.families.sans;
const display = theme.type.families.display;

/** The type scale, dp values straight from the theme. A phone's hero is the phone's size. */
const VARIANT: Record<TextVariant, TextStyle> = {
  hero: {
    fontFamily: display,
    fontWeight: '400',
    fontSize: R['hero-phone'].fontSize,
    lineHeight: R['hero-phone'].lineHeight,
    letterSpacing: R['hero-phone'].letterSpacing,
    fontVariant: ['tabular-nums'],
  },
  figure: {
    fontFamily: display,
    fontWeight: '400',
    fontSize: R.figure.fontSize,
    lineHeight: R.figure.lineHeight,
    letterSpacing: R.figure.letterSpacing,
    fontVariant: ['tabular-nums'],
  },
  display: {
    fontFamily: display,
    fontWeight: '400',
    fontSize: R.display.fontSize,
    lineHeight: R.display.lineHeight,
    letterSpacing: R.display.letterSpacing,
  },
  h1: {
    fontFamily: display,
    fontWeight: '400',
    fontSize: R.h1.fontSize,
    lineHeight: R.h1.lineHeight,
    letterSpacing: R.h1.letterSpacing,
  },
  h2: {
    fontFamily: sans,
    fontWeight: '600',
    fontSize: R.h2.fontSize,
    lineHeight: R.h2.lineHeight,
    letterSpacing: R.h2.letterSpacing,
  },
  h3: {
    fontFamily: sans,
    fontWeight: '600',
    fontSize: R.h3.fontSize,
    lineHeight: R.h3.lineHeight,
    letterSpacing: R.h3.letterSpacing,
  },
  h4: {
    fontFamily: sans,
    fontWeight: '600',
    fontSize: R.h4.fontSize,
    lineHeight: R.h4.lineHeight,
    letterSpacing: R.h4.letterSpacing,
  },
  'body-lg': {
    fontFamily: sans,
    fontWeight: '400',
    fontSize: R['body-lg'].fontSize,
    lineHeight: R['body-lg'].lineHeight,
  },
  body: {
    fontFamily: sans,
    fontWeight: '400',
    fontSize: R.body.fontSize,
    lineHeight: R.body.lineHeight,
  },
  'body-sm': {
    fontFamily: sans,
    fontWeight: '400',
    fontSize: R['body-sm'].fontSize,
    lineHeight: R['body-sm'].lineHeight,
  },
  caption: {
    fontFamily: sans,
    fontWeight: '400',
    fontSize: R.caption.fontSize,
    lineHeight: R.caption.lineHeight,
  },
  'field-label': {
    fontFamily: sans,
    fontWeight: '500',
    fontSize: roleOf('field-label').fontSize,
    lineHeight: roleOf('field-label').lineHeight,
    letterSpacing: R.label.letterSpacing,
  },
  'field-value': {
    fontFamily: sans,
    fontWeight: '400',
    fontSize: roleOf('field-value').fontSize,
    lineHeight: roleOf('field-value').lineHeight,
  },
  'field-helper': {
    fontFamily: sans,
    fontWeight: '400',
    fontSize: roleOf('field-helper').fontSize,
    lineHeight: roleOf('field-helper').lineHeight,
  },
  /* The 11px/700/uppercase/0.12em signature — the one sanctioned sub-12px appearance. */
  overline: {
    fontFamily: sans,
    fontWeight: '600',
    fontSize: R.overline.fontSize,
    lineHeight: roleOf('overline').lineHeight,
    letterSpacing: R.overline.letterSpacing,
    textTransform: 'uppercase',
  },
  /* Mono is the FIGURE variant: money columns, kWh readings, invoice numbers. `fontVariant`
     is the half of it that makes a column a column — the same `font-variant-numeric:
     tabular-nums` Text.css:77 gives the web mono variant. Without it every digit takes its own
     width and nothing under it aligns (Law 7: a treatment on one platform only is a defect). */
  mono: {
    fontFamily: theme.type.families.mono,
    fontWeight: '400',
    fontSize: roleOf('mono').fontSize,
    lineHeight: roleOf('mono').lineHeight,
    fontVariant: ['tabular-nums'],
  },
};

const COLOR: Record<TextColor, ThemeColor> = {
  primary: colors['text-primary'],
  secondary: colors['text-secondary'],
  tertiary: colors['text-tertiary'],
  disabled: colors['text-disabled'],
  inverse: colors['text-inverse'],
  accent: colors.accent,
  success: TONE.success.ink,
  warning: TONE.warning.ink,
  danger: TONE.danger.ink,
  info: TONE.info.ink,
};

const BOLD: TextStyle = { fontWeight: '700' };
/* A run outside the brand face is set untracked: Devanagari loses its shaping under spacing. */
const UNTRACKED: TextStyle = { letterSpacing: 0 };

const ALIGN: Record<TextAlign, TextStyle['textAlign']> = {
  start: 'left',
  center: 'center',
  end: 'right',
};

/**
 * Android measures a line twice — once to size the box, once to break it — and the two measurers
 * trim letter spacing at run edges differently, so a tracked line of more than one run comes out a
 * fraction of a pixel wider the second time and wraps inside its own box. A tracked line of one
 * run, and every line on iOS, keeps its tracking, whether the role's or a consumer's.
 */
function runTracking(tracked: boolean, runCount: number): TextStyle | undefined {
  return Platform.OS === 'android' && tracked && runCount > 1 ? { letterSpacing: 0 } : undefined;
}

/**
 * A native `Text` carries ONE family, and the brand face has no Devanagari — so the runs are
 * resolved explicitly here and each is drawn by the family the theme read from the
 * bundled files. A nested `Text` inherits size, weight and colour, so a run changes the face
 * and nothing else, and the line reads as one typeface decision.
 *
 * An element child draws its own text and keeps its own box; only words this `Text` holds
 * directly are split.
 */
function drawRuns(
  children: ReactNode,
  variant: TextVariant,
  tracked: boolean,
  ownMono: boolean,
): ReactNode {
  /* A run sets its own face, which would override a mono face the caller named (a figure at a
     heading's size). Mono carries numbers and codes, never a script that needs its own face, so it
     is kept whole; any other face a caller names still splits into runs for Devanagari. */
  if (isMono(variant) || ownMono) return children;
  return Children.map(children, (child) => {
    if (isValidElement(child) || (typeof child !== 'string' && typeof child !== 'number')) {
      return child;
    }
    const runs = runsOfString(String(child), variant);
    const tracking = runTracking(tracked, runs.length);
    return runs.map((run, index) => (
      <RNText
        // biome-ignore lint/suspicious/noArrayIndexKey: runs are positional slices of one string
        key={`${run.family}-${index}`}
        style={{
          fontFamily: run.family,
          ...tracking,
          ...(tracked && !isBrandRun(run, variant) ? UNTRACKED : undefined),
        }}
      >
        {run.text}
      </RNText>
    ));
  });
}

interface NativeTextProps extends TextProps {
  style?: StyleProp<TextStyle>;
}

/** The DS type scale — same vocabulary as the web half, dp values from the theme. */
export function Text({
  children,
  variant = 'body',
  color = 'primary',
  align,
  lang,
  live,
  oneLine,
  twoLines,
  bold,
  fixedSize,
  style,
}: NativeTextProps) {
  /* Appended only when the scale would clip, and appended LAST so it also outranks a consumer's
     own line height — a shorter box is what loses the marks. `flattenStyle` copies every key of
     every object it is given, `undefined` values included, so an entry written unconditionally
     would erase the variant's line height on every line that needs no raise. */
  const own = StyleSheet.flatten(style);
  const raised = lineHeightFor(variant, children, {
    fontSize: own?.fontSize,
    lineHeight: own?.lineHeight,
  });
  const letterSpacing = own?.letterSpacing ?? VARIANT[variant].letterSpacing;
  const tracked = letterSpacing !== undefined && letterSpacing !== 0;
  return (
    <RNText
      style={[
        VARIANT[variant],
        { color: COLOR[color] },
        align !== undefined ? { textAlign: ALIGN[align] } : undefined,
        bold === true ? BOLD : undefined,
        style,
        raised === undefined ? undefined : { lineHeight: raised },
      ]}
      accessibilityLanguage={lang}
      accessibilityLiveRegion={live === true ? 'assertive' : 'none'}
      allowFontScaling={fixedSize !== true}
      numberOfLines={oneLine === true ? 1 : twoLines === true ? 2 : undefined}
      ellipsizeMode={oneLine === true || twoLines === true ? 'tail' : undefined}
    >
      {drawRuns(children, variant, tracked, own?.fontFamily === theme.type.families.mono)}
    </RNText>
  );
}
