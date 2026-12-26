import type { TranslatedText } from '@raylinea/contracts';
import type {
  CardFrame,
  ReadyAsk,
  ReadyNone,
  ReadyOff,
  ReadyWord,
  RoofFrame,
  RoofMaterial,
  RoofName,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { roofNameWord } from './studio-roof-kinds';
import { roofMaterialWord } from './studio-roof-list';
import { KIT_FRAME } from './studio-steel-kits';
import { saidRoofsOf } from './studio-steel-rows-named';
import { studioSteelSheetsWords } from './studio-steel-sheets';

type T = Translator['t'];

/**
 * The Structure step's card on every roof: each roof frame's name, the honest words on
 * its tile, why one stands grey, the questions that come first, a roof that takes no steel, and the
 * yes. Never strong, safe, enough or passed; MNRE, mm and kg are never translated.
 */

/** A frame's name is a name, never a phrase: it stands alone on a tile and inside "Use {frame}". */
const FRAME: Readonly<Record<Exclude<RoofFrame, 'long_rail'>, { id: string }>> = {
  short_rail: /*i18n*/ { id: 'Short rails' },
  hook: /*i18n*/ { id: 'Hooks under the tiles' },
  clamp: /*i18n*/ { id: 'Clamps on the seams' },
  flashed: /*i18n*/ { id: 'Flashed feet' },
  railless: KIT_FRAME.railless,
  cable: KIT_FRAME.cable,
  in_roof: KIT_FRAME.in_roof,
  pergola: KIT_FRAME.pergola,
};

/** Long rails stand on what the roof gives: a sheet's purlins, a cover's sealed posts, else hanger bolts. */
const LONG_RAIL = {
  purlins: /*i18n*/ { id: 'Rails on the purlins' },
  posts: /*i18n*/ { id: 'Rails on posts, sealed' },
  hangers: /*i18n*/ { id: 'Rails on hanger bolts' },
} as const;
const ON_PURLINS: ReadonlySet<RoofMaterial> = new Set([
  'trapezoidal_sheet',
  'corrugated_gi',
  'puf_panel',
  'fibre_cement',
]);

export const READY_SAYS: Readonly<Record<ReadyWord, { id: string }>> = {
  not_on_purlins: /*i18n*/ { id: 'Not on the purlins: MNRE asks it' },
  subsidy_no: /*i18n*/ { id: 'For the subsidy: no' },
  engineer_draws: /*i18n*/ { id: 'An engineer draws it' },
  engineer_beams: /*i18n*/ { id: 'An engineer sizes the beams' },
  turn_panels: /*i18n*/ { id: 'Needs the panels turned' },
  no_frame_roof: /*i18n*/ { id: 'No frame: these panels are the roof' },
  solar_tiles_later: /*i18n*/ { id: 'Solar tiles: when the panel catalog has them' },
  cover_by_others: /*i18n*/ {
    id: 'Old cover taken off and the roof made good round the panels: by others',
  },
  runs_hotter: /*i18n*/ { id: 'No air behind the panels: they run hotter' },
  spare_tiles: /*i18n*/ { id: 'Take spare tiles: they break under a foot' },
  slate_roofer: /*i18n*/ { id: 'A slate roofer must do this' },
  old_shake: /*i18n*/ { id: 'Older than 15 years? Plan a new roof first' },
  no_hook_fits: /*i18n*/ { id: 'No standard hook fits a hand-made tile' },
  sealed_by_roofer: /*i18n*/ { id: 'A roofer seals each one' },
  soil_weight: /*i18n*/ { id: 'Wet soil weighs about {kg} a square metre, {depth} deep' },
  gravel_cleared: /*i18n*/ { id: 'Clear the gravel under each tray' },
  bolt_in_brick: /*i18n*/ {
    id: 'A 100 mm bolt ends in the brick. Open one spot and measure, or use blocks',
  },
  slab_has_bolts_off: /*i18n*/ { id: 'Cables or hollows in the slab: no bolts' },
  pull_unknown: /*i18n*/ { id: 'The cables pull on the roof’s edge: an engineer checks it' },
  ask_rail_maker: /*i18n*/ { id: 'A side this steep: ask the rail maker' },
};

export const READY_OFF: Readonly<Record<ReadyOff, { id: string }>> = {
  rib_wide: /*i18n*/ { id: 'The ribs are wider than the bracket takes' },
  sheet_thin: /*i18n*/ { id: 'The sheet is thinner than it takes' },
  brick: /*i18n*/ { id: 'A brick parapet takes no pull' },
  too_flat: /*i18n*/ { id: 'Needs a sloped roof' },
  too_steep: /*i18n*/ { id: 'Steeper than its maker allows' },
  kit_size: /*i18n*/ { id: 'The panel is outside the kit’s sizes' },
  no_weights: /*i18n*/ { id: 'Your engineer says this roof carries no weights' },
  slab_has: /*i18n*/ { id: 'Cables or hollows in the slab' },
};

export const READY_ASK: Readonly<Record<ReadyAsk, { id: string }>> = {
  like: /*i18n*/ { id: 'What is it like?' },
  slab_mm: /*i18n*/ { id: 'How thick is the slab?' },
  tile_mm: /*i18n*/ { id: 'How thick are the tiles and screed?' },
  coba_mm: /*i18n*/ { id: 'How thick is the coba?' },
  beams: /*i18n*/ { id: 'Where are the beams below?' },
  tiles_hold: /*i18n*/ { id: 'The tiles under each block come off first' },
  rafters: /*i18n*/ { id: 'How far apart are the rafters, the bars under the tiles?' },
  seams: /*i18n*/ { id: 'How far apart are the seams?' },
  ribs: /*i18n*/ { id: 'How far apart are the ribs?' },
  purlins: /*i18n*/ { id: 'How far apart are the purlins?' },
  purlin_kind: /*i18n*/ { id: 'What are the purlins?' },
  sheet_mm: /*i18n*/ { id: 'How thick is the sheet?' },
  rib_wide: /*i18n*/ { id: 'How wide is a rib at the top?' },
  clamp_range: /*i18n*/ { id: 'Where may a clamp hold this panel?' },
  asbestos: /*i18n*/ { id: 'Prove there is no asbestos' },
  solid_board: /*i18n*/ { id: 'Is there a solid board or concrete under the tiles?' },
  maker_letter: /*i18n*/ { id: 'Ask the panel’s maker in writing' },
  takes_weights: /*i18n*/ { id: 'Can this roof carry weights? Your engineer says' },
  cable_anchor: /*i18n*/ { id: 'Where do the cables pull?' },
  maker: /*i18n*/ { id: 'Add your maker first' },
  frame_mm: /*i18n*/ { id: 'How tall is the panel’s frame?' },
};

/** A frame on legs with a section smaller than the market's table names for its height (`steelCodeSizesOf`). */
const UNDER_CODE = /*i18n*/ { id: 'Sizes under {code}’s for this height' };

export const ASK_SAID = {
  waits: /*i18n*/ { id: 'Not known yet: set it before your yes.' },
  blocks: /*i18n*/ { id: 'No steel until you answer.' },
  taken: /*i18n*/ { id: 'Taken as {value}. Set it.' },
  setIt: /*i18n*/ { id: 'Set it.' },
  purlinsTaken: /*i18n*/ { id: 'Purlins taken as {value} apart' },
} as const;

export const READY_NONE: Readonly<
  Record<ReadyNone, { title: { id: string }; why: { id: string } }>
> = {
  asbestos: {
    title: /*i18n*/ { id: 'Do not drill this sheet' },
    why: /*i18n*/ {
      id: 'Asbestos cement breaks under a person, and its dust harms the lungs. Replace the sheet first, or let an engineer draw a frame that stands on the building’s own columns.',
    },
  },
  no_panels: {
    title: /*i18n*/ { id: 'No panels on this roof' },
    why: /*i18n*/ { id: 'It has no flat place for a panel, so there is nothing to hold.' },
  },
  people_fall: {
    title: /*i18n*/ { id: 'People fall through these' },
    why: /*i18n*/ { id: 'Keep {gap} clear round it, and put the panels on another roof.' },
  },
  thatch_burns: {
    title: /*i18n*/ { id: 'Thatch burns' },
    why: /*i18n*/ { id: 'Use the ground or another roof.' },
  },
  engineer_draws: {
    title: /*i18n*/ { id: 'An engineer draws this frame' },
    why: /*i18n*/ { id: 'No rail lies on this roof, so an engineer draws the frame over it.' },
  },
};

const CARD = {
  line: /*i18n*/ { id: '{roof}: {frame}' },
  lineFigures: /*i18n*/ {
    id: '{count, plural, one {# panel} other {# panels}}, {holds}, {kg}',
  },
  linePanels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  noDrill: /*i18n*/ { id: 'No steel: do not drill' },
  noneLine: /*i18n*/ { id: 'No steel here' },
  backToLines: /*i18n*/ { id: 'All roofs' },
  open: /*i18n*/ { id: 'Open the frames of {roof}' },
  useRails: /*i18n*/ { id: 'Use these rails' },
  useHooks: /*i18n*/ { id: 'Use these hooks' },
  useBrackets: /*i18n*/ { id: 'Use the brackets' },
  useFrame: /*i18n*/ { id: 'Use this frame' },
  useKit: /*i18n*/ { id: 'Use the in-roof kit' },
  useAll: /*i18n*/ { id: 'Use these {count}' },
  /** `roof` is the roof's name, as the card's own lines name each kind of roof. */
  useFor: /*i18n*/ { id: 'Use it for {roof}' },
  turn: /*i18n*/ { id: 'Turn them in Panels' },
  turnNone: /*i18n*/ { id: 'Nothing turns before your yes.' },
  noHole: /*i18n*/ { id: 'No hole' },
  brackets: /*i18n*/ { id: 'Brackets on the ribs' },
  newSheet: /*i18n*/ { id: 'Plan a new metal sheet' },
  labPaper: /*i18n*/ { id: 'I have a lab paper' },
  changeRoof: /*i18n*/ { id: 'Change the roof type' },
  backToPanels: /*i18n*/ { id: 'Back to Panels' },
} as const;

/** The yes's words for one frame. */
function yesWord(t: T, ready: CardFrame): TranslatedText | null {
  if (ready === 'hook') return t(CARD.useHooks);
  if (ready === 'railless') return t(CARD.useBrackets);
  if (ready === 'in_roof') return t(CARD.useKit);
  if (ready === 'weights' || ready === 'cable' || ready === 'pergola') return t(CARD.useFrame);
  const rails: readonly CardFrame[] = ['long_rail', 'short_rail', 'clamp', 'flashed'];
  return rails.includes(ready) ? t(CARD.useRails) : null;
}

export function studioSteelRoofsWords(t: T) {
  const material = (type: RoofMaterial) => roofMaterialWord(t, type);
  /** A roof frame's name on a roof of this material; `null` for a frame on legs or weights. */
  const roofFrame = (ready: CardFrame, on: RoofMaterial): TranslatedText | null => {
    if (ready === 'long_rail') {
      const kind = ON_PURLINS.has(on) ? 'purlins' : on === 'membrane' ? 'posts' : 'hangers';
      return t(LONG_RAIL[kind]);
    }
    const own = (FRAME as Readonly<Record<string, { id: string }>>)[ready];
    return own === undefined ? null : t(own);
  };
  return {
    material,
    /** "Roof 1", "Stair room". */
    roofName: (name: RoofName) => roofNameWord(t, name),
    /** The roofs a question is asked of: "Roof 1 and Roof 3". */
    roofNames: (names: readonly RoofName[]) => saidRoofsOf(t, names),
    roofFrame,
    /** A frame's honest words; the wet soil's figures already in the reader's format. */
    says: (word: ReadyWord, soil?: { readonly kg: string; readonly depth: string }) =>
      t(READY_SAYS[word], soil ?? {}),
    /** "Sizes under MNRE 318/17/2024’s for this height": `code` as the pack names it. */
    underCode: (code: string) => t(UNDER_CODE, { code }),
    off: (off: ReadyOff) => t(READY_OFF[off]),
    ask: (ask: ReadyAsk) => t(READY_ASK[ask]),
    /** The second line of a question on the card: it waits, it blocks, or what the steel takes meanwhile. */
    askSaid: (said: { waits: boolean; blocks: boolean; start: string | null }) =>
      said.blocks
        ? t(ASK_SAID.blocks)
        : said.waits
          ? t(ASK_SAID.waits)
          : said.start === null
            ? t(ASK_SAID.setIt)
            : t(ASK_SAID.taken, { value: said.start }),
    purlinsTaken: (value: string) => t(ASK_SAID.purlinsTaken, { value }),
    noneTitle: (none: ReadyNone) => t(READY_NONE[none].title),
    /** Why a roof takes no steel; `gap`, how far people keep clear round a fragile one, already in its unit. */
    noneWhy: (none: ReadyNone, gap: string) => t(READY_NONE[none].why, { gap }),
    /** "Roof 1: C section"; a company frame by its name as typed. */
    line: (roof: TranslatedText, frame: TranslatedText | string) => t(CARD.line, { roof, frame }),
    /** "20 panels, 30 legs, 366 kg", "3 panels, 17 rails, 17 kg": `holds` and `kg` already in words. */
    lineFigures: (panels: number, holds: string, kg: string) =>
      t(CARD.lineFigures, { count: panels, holds, kg }),
    linePanels: (panels: number) => t(CARD.linePanels, { count: panels }),
    noDrill: t(CARD.noDrill),
    noneLine: t(CARD.noneLine),
    backToLines: t(CARD.backToLines),
    open: (roof: TranslatedText) => t(CARD.open, { roof }),
    yesWith: (ready: CardFrame) => yesWord(t, ready),
    yesAll: (count: number) => t(CARD.useAll, { count }),
    /** "Use it for Roof 2": `roof` already the name the card's line says. */
    yesFor: (roof: TranslatedText) => t(CARD.useFor, { roof }),
    turn: t(CARD.turn),
    turnNone: t(CARD.turnNone),
    noHole: t(CARD.noHole),
    brackets: t(CARD.brackets),
    newSheet: t(CARD.newSheet),
    labPaper: t(CARD.labPaper),
    changeRoof: t(CARD.changeRoof),
    backToPanels: t(CARD.backToPanels),
    sheets: studioSteelSheetsWords(t),
  };
}
