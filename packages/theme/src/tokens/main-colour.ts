/**
 * The main colour: every colour that would change with another one, and nothing else. Status, links,
 * focus and charts keep their own colours beside it. Graphite is the product's own and the start, joined
 * to the palettes in `colors.ts`; a person may choose another for their device.
 */
export const MAIN_TOKENS = [
  // Words and marks of what is chosen, and its tint.
  'accent',
  'accent-subtle',
  // The fill of the main act and of a switch, a box or a day that is on, and the words on that fill.
  'action-primary',
  'action-primary-hover',
  'action-primary-pressed',
  'on-action',
  // The side menu's line in view.
  'nav-active',
  'on-nav-active',
] as const;

type MainColour = Readonly<Record<(typeof MAIN_TOKENS)[number], string>>;
/** Both are chosen by eye: in the dark a light fill carries dark words. */
interface MainColours {
  readonly light: MainColour;
  readonly dark: MainColour;
}

/** One line of a table: the values in the order of `MAIN_TOKENS`. */
function colour(
  ...values: readonly [string, string, string, string, string, string, string, string]
) {
  return Object.fromEntries(MAIN_TOKENS.map((name, at) => [name, values[at]])) as MainColour;
}

/** No orange and no red: orange says that a plant makes power, and red that something is late. */
export const MAIN_COLOURS = {
  graphite: {
    light: colour(
      '#1F1F1F',
      '#EDEDED',
      '#1D1D1D',
      '#353535',
      '#424242',
      '#FFFFFF',
      '#E3E3E3',
      '#171717',
    ),
    dark: colour(
      '#E1E1E1',
      '#272727',
      '#E8E8E8',
      '#D1D1D1',
      '#BEBEBE',
      '#141414',
      '#232324',
      '#EBEBEB',
    ),
  },
  harbour: {
    light: colour(
      '#1F4468',
      '#E4ECF4',
      '#1F4468',
      '#2C557E',
      '#376290',
      '#FFFFFF',
      '#DCE6F0',
      '#12304C',
    ),
    dark: colour(
      '#A9CBEC',
      '#1B2733',
      '#A9CBEC',
      '#93B9DF',
      '#7FA8D1',
      '#0C1A27',
      '#1F2C39',
      '#D5E6F7',
    ),
  },
  fir: {
    light: colour(
      '#1E4D3A',
      '#E2EEE8',
      '#1E4D3A',
      '#2A5F49',
      '#356E56',
      '#FFFFFF',
      '#DAE8E1',
      '#11372A',
    ),
    dark: colour(
      '#A3D6BD',
      '#1A2922',
      '#A3D6BD',
      '#8DC5AA',
      '#79B398',
      '#0B1C14',
      '#1E2F27',
      '#D0EDDF',
    ),
  },
  lagoon: {
    light: colour(
      '#0F5561',
      '#DEEEF0',
      '#0F5561',
      '#1B6774',
      '#277684',
      '#FFFFFF',
      '#D5E8EB',
      '#073D46',
    ),
    dark: colour(
      '#99D4DE',
      '#17292C',
      '#99D4DE',
      '#83C2CD',
      '#70B0BB',
      '#081B1E',
      '#1B3034',
      '#CBECF1',
    ),
  },
  plum: {
    light: colour(
      '#553060',
      '#F0E7F3',
      '#553060',
      '#673F73',
      '#764D83',
      '#FFFFFF',
      '#EADFEE',
      '#3D1F46',
    ),
    dark: colour(
      '#DDB9E7',
      '#2B2030',
      '#DDB9E7',
      '#CDA5D9',
      '#BB92C8',
      '#1F1224',
      '#322538',
      '#F0DCF6',
    ),
  },
  walnut: {
    light: colour(
      '#5A4030',
      '#F2EBE6',
      '#5A4030',
      '#6D5040',
      '#7C5E4D',
      '#FFFFFF',
      '#ECE2DB',
      '#402B1E',
    ),
    dark: colour(
      '#E2C7B4',
      '#2D2520',
      '#E2C7B4',
      '#D2B5A1',
      '#C0A28D',
      '#21160E',
      '#352B25',
      '#F3E3D8',
    ),
  },
} as const satisfies Readonly<Record<string, MainColours>>;

export type MainColourName = keyof typeof MAIN_COLOURS;
export const MAIN_COLOUR_START: MainColourName = 'graphite';
