import type { MessageRef } from '../runtime';

/**
 * What every structure-bearing output says it is and is not: a material estimate and a
 * visual model, not a structural check, and an engineer verifies. A translation keeps every one of
 * those parts. It names no standard: a market's standard is its pack's engineering-standards label,
 * printed beside this line by the sheet that carries both.
 */
export const STRUCTURE_DISCLAIMER: MessageRef = /*i18n*/ {
  id: 'This is a material estimate and a visual model, not a structural check. An engineer must verify the structure.',
};

/**
 * The same, short, where it stands on a screen under the counts it qualifies (Parts): an estimate, not a
 * check of strength, and an engineer signs before anything is built. A paper prints the whole line.
 */
export const STRUCTURE_DISCLAIMER_SHORT: MessageRef = /*i18n*/ {
  id: 'An estimate, not a check of strength. An engineer signs before you build.',
};
