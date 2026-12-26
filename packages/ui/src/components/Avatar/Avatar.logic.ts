import type { CategoryHue } from './Avatar.types';

/**
 * THE CATEGORY HUES: a person's tint, a role's kind, a rate's basis — who or what a thing is, never
 * its state. Each hue is a token pair, a wash and its words, measured in light and dark, so nothing
 * is mixed at run time.
 */
export const CATEGORY_HUES: readonly CategoryHue[] = ['ocean', 'teal', 'plum'];

export function isCategoryHue(value: string): value is CategoryHue {
  return (CATEGORY_HUES as readonly string[]).includes(value);
}
