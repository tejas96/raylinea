/**
 * The studio's daylight scene and the marks drawn on its picture: the sky's light,
 * the ground's light and the walls' plaster; a corner's white, a tag's shade, a refusal's red and
 * the setback line's orange and the stairs' clear strip's green; the height view's and sunlight's
 * keys (part g).
 * Daylight and a photograph are the same whatever the page's mode, so each holds one value in every
 * palette; only the roof's line (`scene-line`) steps brighter in dark, beside the dark glass.
 */
/**
 * The colours a roof's material is sold in, as daylight shows them (part e, roof
 * looks): a sheet's paint, a tile's clay, a slab's stone. Each lies under its material's pattern in
 * 3D; which material comes in which is domain's (`roof-look.ts`).
 */
export const ROOF_COLOURS = {
  'scene-roof-white': '#E9E9E4',
  'scene-roof-light_grey': '#C4C7C8',
  'scene-roof-galvanised': '#B8BFC3',
  'scene-roof-blue': '#3F6F9F',
  'scene-roof-green': '#4F7A57',
  'scene-roof-red': '#9A3A2C',
  'scene-roof-brown': '#6E4B36',
  'scene-roof-charcoal': '#4A5058',
  'scene-roof-terracotta': '#B9572F',
  'scene-roof-deep_red': '#8C3A28',
  'scene-roof-grey': '#7B7D80',
  'scene-roof-slate': '#4C535C',
  'scene-roof-natural_wood': '#8C6B4B',
  'scene-roof-weathered_wood': '#8A8478',
  'scene-roof-cement_grey': '#AEACA5',
  'scene-roof-concrete': '#CFCAC1',
  'scene-roof-brick_red': '#B7704F',
  'scene-roof-stone_grey': '#9FA29A',
  'scene-roof-sandstone': '#C9B48F',
  'scene-roof-gravel': '#B0AAA0',
  'scene-roof-grass': '#6F8F45',
  'scene-roof-straw': '#A68B5A',
  'scene-roof-glass': '#BCD6E2',
  'scene-roof-clear': '#E3EEF2',
} as const;

export const DAYLIGHT = {
  ...ROOF_COLOURS,
  'scene-sky': '#DDE8F2',
  'scene-ground': '#8C8574',
  'scene-wall': '#E9E3D8',
  'scene-mark': '#FFFFFF',
  'scene-shade': '#14181D',
  'scene-bad': '#C4432C',
  'scene-setback': '#FF8A2A',
  'scene-clear': '#2EB86E',
  // The height view's key: low to high. Art over the picture, never
  // words; each band is also named in metres on the key.
  'scene-height-1': '#2B5FD9',
  'scene-height-2': '#21A8A8',
  'scene-height-3': '#E8C547',
  'scene-height-4': '#E3572E',
  'scene-height-5': '#BF2652',
  // Sunlight's key (board G24): much shade to none, also named in per cent on the key.
  'scene-sun-1': '#2E1A6B',
  'scene-sun-2': '#C7387A',
  'scene-sun-3': '#FA8C26',
  'scene-sun-4': '#FFED73',
  // The sun bar (board G8): dark glass over the real sky with white words, the same in every mode
  // as the sky is; the picked day's gold with its dark ink; the day line's dawn-to-noon fill, the
  // sun's disc, sunset's dot.
  'scene-sun-glass': '#0C1016',
  'scene-sun-gold': '#FFB02E',
  'scene-sun-ink': '#1B1203',
  'scene-sun-dawn': '#FF8A3D',
  'scene-sun-noon': '#FFD36B',
  'scene-sun-disc': '#FFF3C4',
  'scene-sun-dusk': '#FF6A3D',
  // The sky behind the sun (S2.3, the sun board): its horizon and its zenith at dawn and dusk (warm,
  // the sun low), by day, and at night; the scene mixes between them by the sun's height. Art, never
  // words: a glass panel over any of them must keep its words readable; `build.ts` does not measure it.
  'scene-sky-dawn-horizon': '#F1CDB0',
  'scene-sky-dawn-zenith': '#476CA6',
  'scene-sky-day-horizon': '#CFE2F3',
  'scene-sky-day-zenith': '#5C99D6',
  'scene-sky-dusk-horizon': '#CDB8B4',
  'scene-sky-dusk-zenith': '#4A689E',
  'scene-sky-night-horizon': '#2F3A5C',
  'scene-sky-night-zenith': '#141B33',
  // The sun chart's three days (board G10): lines, never words; each is named beside its line.
  'scene-day-june': '#F59E0B',
  'scene-day-march': '#10B5A5',
  'scene-day-december': '#6D7CFF',
  // Each roof's own soft glow on the picture, so many roofs are told apart at a glance: art, never
  // words. None is the picked roof's blue, a check's amber, a refusal's red, the setback's orange
  // or the clear strip's green.
  'scene-tint-1': '#6FD6B8',
  'scene-tint-2': '#B39DF5',
  'scene-tint-3': '#F49AC1',
  'scene-tint-4': '#C8E06B',
  'scene-tint-5': '#8FA8FF',
  'scene-tint-6': '#E9C79A',
  // What a thing is, on its edge in the top view: trees, water, power, buildings, roof fixtures.
  // Art over the picture, never words; each sits on the same dark glass (`scene-sun-glass`).
  'scene-kind-nature': '#4ADE80',
  'scene-kind-water': '#38BDF8',
  'scene-kind-power': '#FACC15',
  'scene-kind-building': '#E2E8F0',
  'scene-kind-fixture': '#FDBA74',
  // Solar panels: their frame, their glass and its cell lines; the same seen from
  // straight above, where the matte picture needs a lighter glass; and a panel offered, not placed.
  'scene-panel-frame': '#E5E7E9',
  'scene-panel-glass': '#172A50',
  'scene-panel-cell': '#5D74A6',
  'scene-panel-top': '#2A3D69',
  'scene-panel-top-cell': '#566B9B',
  'scene-panel-offer': '#2F8FE6',
  // A panel on its card, by how it is made: near black, blue black, blue.
  'scene-cell-dark': '#0A1428',
  'scene-cell-mono': '#0F2140',
  'scene-cell-bifacial': '#14294D',
  'scene-cell-poly': '#1F3F86',
  'scene-cell-line': '#3F5378',
  'scene-cell-line-poly': '#6F8FD0',
  'scene-cell-frame': '#AEB4BB',
  // Walkways, each in the colour of what it is made of: FRP grating's grey, aluminium,
  // rubber pads. GI is the steel's own zinc; pavers the roof's concrete. Never a colour that says safe.
  'scene-walk-frp': '#9A9C96',
  'scene-walk-aluminium': '#C9CED2',
  'scene-walk-rubber': '#3D4247',
  // The strings of panels, each its own colour on the panels and on its cable: art, never
  // words; a dark number stands on it. None is an offer's blue, a warning's amber, a refusal's red, or
  // the earth wire's green, so a colour never says more than which string it is.
  'scene-string-1': '#1FC0AE',
  'scene-string-2': '#B07CFF',
  'scene-string-3': '#FF86C3',
  'scene-string-4': '#B9D23C',
  'scene-string-5': '#D3AB7A',
  'scene-string-6': '#8FE6D2',
  'scene-string-7': '#C56FD8',
  'scene-string-8': '#A9AD4C',
  'scene-string-9': '#CDC2FF',
  'scene-string-ink': '#10182A',
  // The strings on a sheet of paper: dark enough for a thin cable and for the string's number. The third is a green
  // near the earth's.
  'scene-paper-string-1': '#1D5FB8',
  'scene-paper-string-2': '#C2410C',
  'scene-paper-string-3': '#15803D',
  'scene-paper-string-4': '#9333EA',
  'scene-paper-string-5': '#B91C5C',
  'scene-paper-string-6': '#0E7490',
  // The customer's page and the plates of a site: solar power, the grid's power and a switch to turn, what helps a fire
  // crew, each dark enough for white words on it, and the yellow of the triangle that warns of a shock.
  'scene-paper-sun': '#A86300',
  'scene-paper-act': '#1B5FA8',
  'scene-paper-safe': '#17803D',
  'scene-paper-shock': '#FFD23C',
  // The grid's side of the wiring, the earth's wire, and what a person should look at.
  'scene-wire-grid': '#F0B429',
  'scene-wire-earth': '#37B24D',
  'scene-look': '#E39A1C',
  // A cable cut across, on the card that picks its size: copper in its red sheath.
  'scene-wire-copper': '#E08A45',
  'scene-wire-sheath': '#CF3B2C',
  // The dark line under each cable, so it reads on a light wall and on a dark panel.
  'scene-wire-under': '#0B1626',
  // A wall by its hours of sun, while an inverter is in hand: cool, warm, hot. Never red: it may stand there.
  'scene-wall-cool': '#2C6FD6',
  'scene-wall-warm': '#F08A24',
  'scene-wall-hot': '#A85414',
  // An inverter, a breaker box and a meter: their case, their front, a display and its light.
  'scene-box-case': '#F3F4F4',
  'scene-box-front': '#2C333A',
  'scene-box-screen': '#8FD3FF',
  'scene-board-case': '#D8DDE1',
  'scene-board-window': '#8FA3B0',
  'scene-meter-case': '#E8E6DF',
  'scene-meter-screen': '#9FB49A',
} as const;

/** The roofs' glows, in the order roofs take them. */
export const ROOF_TINTS = [
  'scene-tint-1',
  'scene-tint-2',
  'scene-tint-3',
  'scene-tint-4',
  'scene-tint-5',
  'scene-tint-6',
] as const satisfies readonly (keyof typeof DAYLIGHT)[];

/** The strings' colours, in the order strings take them. */
export const STRING_COLOURS = [
  'scene-string-1',
  'scene-string-2',
  'scene-string-3',
  'scene-string-4',
  'scene-string-5',
  'scene-string-6',
  'scene-string-7',
  'scene-string-8',
  'scene-string-9',
] as const satisfies readonly (keyof typeof DAYLIGHT)[];

/** The strings' colours on a drawing, in the order its strings take them. */
export const PAPER_STRING_COLOURS = [
  'scene-paper-string-1',
  'scene-paper-string-2',
  'scene-paper-string-3',
  'scene-paper-string-4',
  'scene-paper-string-5',
  'scene-paper-string-6',
] as const satisfies readonly (keyof typeof DAYLIGHT)[];

/**
 * Every scene colour's name: daylight's; the roof's line, which steps brighter in dark; and the light
 * zinc of the hot-dip steel under the panels, a little lighter in dark so a thin bar
 * still reads.
 */
export const SCENE_TOKENS = [
  ...(Object.keys(DAYLIGHT) as (keyof typeof DAYLIGHT)[]),
  'scene-line',
  'scene-steel',
] as const;
