/**
 * The one house that every part of the site shows. The messages take its numbers as
 * `{examplePanels}`, `{exampleSize}`, `{exampleBattery}` and `{exampleYear}`.
 */
export const example = {
  panels: 26,
  kw: '15.2',
  batteryKwh: 10,
  yearKwh: 22_220,
  price: 1_240_000,
  /** A month. The two differ by the saving of a year, over twelve. */
  billToday: 18_900,
  billAfter: 2_650,
  /** The power of each month, as a share of the best one. Dry and sunny months are high. */
  months: [
    { letter: 'J', share: 0.72 },
    { letter: 'F', share: 0.8 },
    { letter: 'M', share: 0.97 },
    { letter: 'A', share: 1 },
    { letter: 'M', share: 0.98 },
    { letter: 'J', share: 0.78 },
    { letter: 'J', share: 0.62 },
    { letter: 'A', share: 0.6 },
    { letter: 'S', share: 0.7 },
    { letter: 'O', share: 0.83 },
    { letter: 'N', share: 0.74 },
    { letter: 'D', share: 0.69 },
  ],
} as const;

/** The power of a year. Its grouping stays Indian in every language, as the prices do. */
export const exampleYear = `${new Intl.NumberFormat('en-IN').format(example.yearKwh)} kWh`;
