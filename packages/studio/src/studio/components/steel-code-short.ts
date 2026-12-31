/** A code by its first word, where its whole name has no room: "MNRE" of "MNRE 318/17/2024". */
export const codeShort = (code: string): string => code.split(' ')[0] ?? code;
