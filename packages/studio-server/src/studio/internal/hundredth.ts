const HUNDREDTHS = 100;

/** A figure to its hundredth: as fine as the sources answer, and as a pin's place is kept. */
export const toHundredth = (value: number): number => Math.round(value * HUNDREDTHS) / HUNDREDTHS;
