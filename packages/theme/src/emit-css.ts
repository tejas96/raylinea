/**
 * The web's custom properties, from the typed tokens. Light is the root; dark is a scope the
 * device's setting or `data-theme="dark"` turns on. Nothing here is a value: every value is read
 * from `tokens/`.
 */

import { COLOR_TOKENS, DARK, LIGHT, type ThemePalette } from './tokens/colors';
import {
  ELEVATION_DARK,
  ELEVATION_LIGHT,
  type ElevationLevel,
  LAYER,
  LAYOUT,
  LAYOUT_TOUCH,
  RADIUS,
  type Shadow,
  SPACING,
} from './tokens/layout';
import { MAIN_COLOUR_START, MAIN_COLOURS } from './tokens/main-colour';
import { AMBIENT, cssEasing, DURATION, EASING, REDUCED_DURATION } from './tokens/motion';
import {
  BUNDLED_FACES,
  FIELD_TYPE,
  FIELD_VALUE_TOUCH,
  FONT_STACKS,
  TIGHT_SCRIPTS,
  TYPE_ROLES,
  WEIGHTS,
} from './tokens/typography';

type Declarations = Readonly<Record<string, string | number>>;

const px = (n: number): string => (n === 0 ? '0' : `${n}px`);
const stack = (families: readonly string[]): string =>
  families.map((f) => (/^[a-z-]+$/.test(f) ? f : `"${f}"`)).join(',');
const shadow = (layers: readonly Shadow[]): string =>
  layers
    .map((l) => `${l.x}px ${l.y}px ${l.blur}px ${l.spread}px rgba(${l.rgb.join(',')},${l.opacity})`)
    .join(',');
const block = (selector: string, decls: Declarations): string =>
  `${selector}{\n${Object.entries(decls)
    .map(([k, v]) => `  --${k}:${v};`)
    .join('\n')}\n}\n`;

function palette(p: Partial<ThemePalette>): Declarations {
  return Object.fromEntries(
    COLOR_TOKENS.filter((t) => p[t] !== undefined).map((t) => [t, p[t] as string]),
  );
}

function elevation(levels: Readonly<Record<ElevationLevel, readonly Shadow[]>>): Declarations {
  return Object.fromEntries(
    Object.entries(levels).map(([level, layers]) => [level, shadow(layers)]),
  );
}

function rootDeclarations(): Declarations {
  const type: Record<string, string | number> = {
    'font-display': stack(FONT_STACKS.display),
    'font-sans': stack(FONT_STACKS.sans),
  };
  for (const [name, w] of Object.entries(WEIGHTS)) type[`fw-${name}`] = w;
  for (const [role, r] of Object.entries(TYPE_ROLES)) {
    type[`fs-${role}`] = px(r.size);
    type[`lh-${role}`] = px(r.lineHeight);
    type[`tr-${role}`] = `${r.tracking}em`;
  }
  for (const [part, size] of Object.entries(FIELD_TYPE)) type[`fs-field-${part}`] = px(size);

  const sizes: Record<string, string> = {};
  for (const group of [SPACING, LAYOUT, RADIUS]) {
    for (const [k, v] of Object.entries(group)) sizes[k] = px(v);
  }

  const motion: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(DURATION)) motion[`dur-${k}`] = `${v}ms`;
  for (const [k, v] of Object.entries(AMBIENT)) motion[`amb-${k}`] = `${v}ms`;
  for (const [k, v] of Object.entries(EASING)) motion[`ease-${k}`] = cssEasing(v);

  return {
    ...palette(LIGHT),
    ...type,
    ...sizes,
    ...LAYER,
    ...elevation(ELEVATION_LIGHT),
    ...motion,
  };
}

const DARK_DECLS: Declarations = {
  ...palette(DARK),
  ...elevation(ELEVATION_DARK),
};

/**
 * Paper is always light: printing takes the light palette for the whole page, as a dark scheme's
 * light ink would vanish on white paper.
 */
const PAPER_DECLS: Declarations = {
  ...palette(LIGHT),
  ...elevation(ELEVATION_LIGHT),
};

function fontFaces(): string {
  return BUNDLED_FACES.flatMap((face) =>
    face.web.map((w) => {
      const range = 'unicodeRange' in w ? `unicode-range:${w.unicodeRange};` : '';
      return `@font-face{font-family:"${face.family}";src:url("./fonts/${w.file}") format("woff2");font-weight:${WEIGHTS.regular} ${WEIGHTS.medium};font-style:normal;font-display:swap;${range}}`;
    }),
  ).join('\n');
}

const reducedMotion = Object.fromEntries(
  Object.entries(REDUCED_DURATION).map(([k, v]) => [`dur-${k}`, `${v}ms`]),
);

/** No letter spacing in a script whose letters join. */
const untracked = block(
  `:root[data-script]${TIGHT_SCRIPTS.map((script) => `:not([data-script="${script}"])`).join('')}`,
  Object.fromEntries(Object.keys(TYPE_ROLES).map((role) => [`tr-${role}`, 0])),
);

/** Under a finger: 44 px controls and presses, and field words a phone browser does not zoom into. */
const touch: Declarations = {
  ...Object.fromEntries(Object.entries(LAYOUT_TOUCH).map(([k, v]) => [k, px(v)])),
  'fs-field-value': px(FIELD_VALUE_TOUCH),
};

/** A main colour that a person chose for their device. Each dark place it can stand in names it again. */
function mainColours(): string {
  return Object.entries(MAIN_COLOURS)
    .filter(([name]) => name !== MAIN_COLOUR_START)
    .map(([name, { light, dark }]) => {
      const root = `:root[data-colour="${name}"]`;
      const device = `${root}:not([data-theme="light"])`;
      return [
        block(root, light),
        `@media (prefers-color-scheme:dark){\n${block(device, dark)}}\n`,
        block(`${root}[data-theme="dark"],${root} [data-scheme="dark"]`, dark),
        `@media print{\n${block(`${root}[data-theme="dark"],${device}`, light)}}\n`,
      ].join('');
    })
    .join('');
}

/** `dist/tokens.css`: the faces, every token in light and dark, and reduced motion. */
export function renderTokensCss(keyframes: string): string {
  const dark = (selector: string) =>
    block(selector, DARK_DECLS).replace('{\n', '{\n  color-scheme:dark;\n');
  return [
    fontFaces(),
    block(':root', rootDeclarations()).replace('{\n', '{\n  color-scheme:light;\n'),
    untracked,
    `@media (prefers-color-scheme:dark){\n${dark(':root:not([data-theme="light"])')}}\n`,
    dark(':root[data-theme="dark"]'),
    mainColours(),
    // One part that is paper on a dark page: a letterhead, a page of a proposal.
    block('[data-paper]', PAPER_DECLS).replace('{\n', '{\n  color-scheme:light;\n'),
    // One part that is dark beside a light page: the side menu, for who wants it so.
    `@media screen{\n${dark('[data-scheme="dark"]')}}\n`,
    `@media print{\n${block(':root,:root[data-theme="dark"],:root:not([data-theme="light"])', PAPER_DECLS).replace('{\n', '{\n  color-scheme:light;\n')}}\n`,
    `@media (prefers-reduced-motion:reduce){\n${block(':root', reducedMotion)}}\n`,
    `@media (pointer:coarse){\n${block(':root', touch)}}\n`,
    keyframes,
  ].join('\n');
}

/** `dist/breakpoints.css`: a media query cannot read a custom property, so Tailwind gets the numbers. */
export function renderBreakpointsCss(): string {
  const steps = {
    md: LAYOUT['bp-tablet'],
    lg: LAYOUT['bp-desktop'],
    xl: LAYOUT['bp-wide'],
  };
  const lines = Object.entries(steps).map(
    ([step, width]) => `  --breakpoint-${step}:${px(width)};`,
  );
  return `@theme{\n  --breakpoint-*:initial;\n${lines.join('\n')}\n}\n`;
}

/** The flat `--name` → light value map the `ui-colour-pairs` invariant reads. */
export function lightTokenMap(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(rootDeclarations()).map(([k, v]) => [`--${k}`, String(v)]),
  );
}
