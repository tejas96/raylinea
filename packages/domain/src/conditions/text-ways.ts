/** How a column of words is asked in a list. */
export const TEXT_WAYS = ['contains', 'equals', 'startsWith'] as const;
export type TextWay = (typeof TEXT_WAYS)[number];
