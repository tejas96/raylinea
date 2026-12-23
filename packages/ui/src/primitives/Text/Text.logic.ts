import {
  isBrandFaceRun,
  lineBoxRaisedTo,
  type ScriptRun,
  type ScriptStack,
  splitScriptRuns,
} from '@raylinea/domain';
import { theme } from '@raylinea/theme';
import { Children, isValidElement, type ReactNode } from 'react';
import type { TextVariant } from './Text.types';

/**
 * The type scale's script half, shared by both halves of `Text`.
 *
 * A browser resolves a font stack per character; React Native gives one family to a whole
 * `Text`. Both halves resolve from the ONE answer here, so a mixed line is broken into the same
 * runs and given the same line box on the phone and in the browser (Law 7). Every fact is the
 * theme's, read from the bundled faces at build time — this file decides nothing and states no
 * number of its own.
 */

const SANS: ScriptStack = theme.type.scriptStack;
const DISPLAY: ScriptStack = theme.type.displayScriptStack;

/* A face's floor is its own share of a line: the first face of each stack defines the scale. */
const LINE_FLOOR_EM = new Map<string, number>(
  [...theme.type.scriptStack, ...theme.type.displayScriptStack].map((face) => [
    face.family,
    face.lineFloorEm,
  ]),
);

const DISPLAY_VARIANTS: ReadonlySet<TextVariant> = new Set(['hero', 'figure', 'display', 'h1']);

/** A title or a hero figure: set in the display face, Newsreader, whose stack has its own runs. */
export function isDisplay(variant: TextVariant): boolean {
  return DISPLAY_VARIANTS.has(variant);
}

/** Mono is set in the mono family, which the sans stack does not name, so no run splits. */
export function isMono(variant: TextVariant): boolean {
  return variant === 'mono';
}

/** Whether a run is in its variant's brand face, so it takes the role's tracking (`isBrandFaceRun`). */
export function isBrandRun(run: ScriptRun, variant: TextVariant): boolean {
  return isBrandFaceRun(run, isDisplay(variant) ? DISPLAY : SANS);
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
 * imposes no floor, so a Latin line is drawn exactly as it was before and neither half sets
 * anything. Only a line the scale would clip is raised.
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
  /* Mono sets the never-translated set — figures, identifiers and units, Latin in
     every language — in a family the stack does not name, so no script floor reaches it. */
  const floorEm = isMono(variant)
    ? 0
    : stringsIn(children)
        .flatMap((text) => runsOfString(text, variant))
        .reduce((tallest, run) => Math.max(tallest, LINE_FLOOR_EM.get(run.family) ?? 0), 0);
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
 * The overline and mono name no line height of their own in the design system, so a board draws
 * them at the body's, which `body` sets for the whole page (`--lh-body`): the same ratio, on their
 * own size.
 */
const BODY = theme.type.roles.body;
const onBodyLeading = (fontSize: number) =>
  Math.round(((fontSize * BODY.lineHeight) / BODY.fontSize) * 10) / 10;

/** The size and line box a variant draws at; `mono` is body-sm in the mono face. */
export function roleOf(variant: TextVariant): { fontSize: number; lineHeight?: number } {
  if (variant === 'field-label' || variant === 'field-value' || variant === 'field-helper') {
    return FIELD_ROLES[variant];
  }
  if (variant === 'hero') return theme.type.roles['hero-phone'];
  if (variant === 'overline' || variant === 'mono') {
    const { fontSize } = theme.type.roles[variant === 'mono' ? 'body-sm' : 'overline'];
    return { fontSize, lineHeight: onBodyLeading(fontSize) };
  }
  return theme.type.roles[variant];
}
