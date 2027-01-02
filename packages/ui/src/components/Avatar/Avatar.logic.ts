import { tenantInitials } from '../TenantHeader/tenant-initials';
import type { CategoryHue } from './Avatar.types';

/**
 * THE CATEGORY HUES: a person's tint, a rate's basis — who or what a thing is, never
 * its state. Each hue is a token pair, a wash and its words, measured in light and dark, so nothing
 * is mixed at run time.
 */
export const CATEGORY_HUES: readonly CategoryHue[] = ['ocean', 'teal', 'plum'];

export function isCategoryHue(value: string): value is CategoryHue {
  return (CATEGORY_HUES as readonly string[]).includes(value);
}

/** The tint of a person or a thing, by its id: the same wherever it is drawn. */
export function hueOf(id: string): CategoryHue {
  const sum = Array.from(id).reduce((total, letter) => total + (letter.codePointAt(0) ?? 0), 0);
  return CATEGORY_HUES[sum % CATEGORY_HUES.length] ?? 'ocean';
}

/** A person is known by the first and the last of their names: "Priya S. Deshmukh" is PD. */
export function personInitials(name: string): string {
  const names = name.trim().split(/\s+/);
  return tenantInitials([names[0], ...names.slice(1).slice(-1)].join(' '));
}
