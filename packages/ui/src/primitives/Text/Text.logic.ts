import {
  lineBoxRaisedTo,
  type ScriptRun,
  type ScriptStack,
  splitScriptRuns,
} from '@raylinea/domain';
import { theme } from '@raylinea/theme';
import { Children, isValidElement, type ReactNode } from 'react';
import type { TextVariant } from './Text.types';

/**
 * The type scale's script half.
 *
 * A browser resolves a font stack per character; this says which face draws each run of a mixed
 * line, and so the line box it needs. Every fact is the theme's, read from the bundled faces at build time — this file decides nothing and states no
 * number of its own.
 */

const SANS: ScriptStack = theme.type.scriptStack;
const DISPLAY: ScriptStack = theme.type.displayScriptStack;

/* A face's floor is its own share of a line. It belongs to the stack: the first face of each defines
   that stack's scale and needs none, and the same face can stand further back in the other. */
const floorsOf = (stack: readonly { readonly family: string; readonly lineFloorEm: number }[]) =>
  new Map<string, number>(stack.map((face) => [face.family, face.lineFloorEm]));
const SANS_FLOOR_EM = floorsOf(theme.type.scriptStack);
const DISPLAY_FLOOR_EM = floorsOf(theme.type.displayScriptStack);

const DISPLAY_VARIANTS: ReadonlySet<TextVariant> = new Set([
  'hero',
  'figure',
  'display',
  'h1',
  'h2',
  'h3',
  'h4',
]);

/** A title or a hero figure: set in the display face, Geist, whose stack has its own runs. */
export function isDisplay(variant: TextVariant): boolean {
  return DISPLAY_VARIANTS.has(variant);
}

/** The runs of one string: which bundled family draws each stretch of it in this variant. */
export function runsOfString(text: string, variant: TextVariant = 'body'): readonly ScriptRun[] {
  return splitScriptRuns(text, isDisplay(variant) ? DISPLAY : SANS);
}

/** The words a node carries directly; an element child renders its own text and its own box. */
function stringsIn(children: ReactNode): string[] {
  return Children.toArray(children)
    .filter((child) => !isValidElement(child))
    .map((child) => (typeof child === 'string' || typeof child === 'number' ? String(child) : ''));
}

/**
 * The size a caller draws the role at, where its own style sets one — a cover's 84px name. The
 * floor is measured at that size against that line box: measured at the role's, it would shrink a
 * larger line and clip its letters.
 */
export interface DrawnAt {
  readonly fontSize?: number;
  readonly lineHeight?: number;
}

/**
 * The role's line box, raised to fit the tallest face this text is drawn in.
 *
 * The scale keeps its sizes, and a script whose marks sit above and below the baseline
 * takes the room its face asks for. `undefined` means the scale already fits: the brand face
 * imposes no floor, so a Latin line keeps the scale's own box and nothing is set. Only a line the scale would clip is raised.
 */
export function lineHeightFor(
  variant: TextVariant,
  children: ReactNode,
  drawnAt: DrawnAt = {},
): number | undefined {
  const floor = scriptFloorFor(variant, children, drawnAt.fontSize);
  const drawn = drawnAt.lineHeight ?? roleOf(variant).lineHeight ?? 0;
  return lineBoxRaisedTo(floor, drawn);
}

/**
 * The least line box this text's tallest face needs at the variant's size, in px; 0 for Latin. A
 * caller that draws a tighter line than the role's own takes the larger of the two, so a Hindi or
 * Marathi mark is never clipped.
 */
export function scriptFloorFor(
  variant: TextVariant,
  children: ReactNode,
  fontSize: number = roleOf(variant).fontSize,
): number {
  const floors = isDisplay(variant) ? DISPLAY_FLOOR_EM : SANS_FLOOR_EM;
  const floorEm = stringsIn(children)
    .flatMap((text) => runsOfString(text, variant))
    .reduce((tallest, run) => Math.max(tallest, floors.get(run.family) ?? 0), 0);
  return Math.ceil(floorEm * fontSize);
}

/**
 * A field's three parts take the design system's field sizes (`--fs-field-*`) on the line box of
 * the role each stands in for — the label OneOhm's label line, the value a body line, the helper a caption.
 */
const FIELD_ROLES = {
  'field-label': {
    fontSize: theme.type.field.label,
    lineHeight: theme.type.roles.label.lineHeight,
  },
  'field-value': { fontSize: theme.type.field.value, lineHeight: theme.type.roles.body.lineHeight },
  'field-helper': {
    fontSize: theme.type.field.helper,
    lineHeight: theme.type.roles.caption.lineHeight,
  },
} as const;

/**
 * The overline names no line height of its own in the design system, so it is drawn at the body's,
 * which `body` sets for the whole page (`--lh-body`): the same ratio, on its own size.
 */
const BODY = theme.type.roles.body;
const onBodyLeading = (fontSize: number) =>
  Math.round(((fontSize * BODY.lineHeight) / BODY.fontSize) * 10) / 10;

/** The size and line box a variant draws at. */
export function roleOf(variant: TextVariant): { fontSize: number; lineHeight?: number } {
  if (variant === 'field-label' || variant === 'field-value' || variant === 'field-helper') {
    return FIELD_ROLES[variant];
  }
  if (variant === 'hero') return theme.type.roles['hero-phone'];
  if (variant === 'overline') {
    const { fontSize } = theme.type.roles.overline;
    return { fontSize, lineHeight: onBodyLeading(fontSize) };
  }
  return theme.type.roles[variant];
}
