import type { Presses, SettingWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import type { DrawingFigures } from './drawing-figures';

type T = Translator['t'];

/** What the setting-out plan of a ground site says: the points a surveyor puts in the ground. */

const SETTING = {
  under: /*i18n*/ { id: 'Where each corner and each row stands. From the map, not surveyed.' },
  underBare: /*i18n*/ {
    id: 'Where each corner and each row stands. From the design, not surveyed.',
  },
  part: /*i18n*/ { id: 'One part of the field, with each post.' },
} as const;

const POINTS = {
  title: /*i18n*/ { id: 'Points' },
  next: /*i18n*/ { id: 'Points: the rows are on the next sheets' },
  name: /*i18n*/ { id: 'Point' },
  east: /*i18n*/ { id: 'East, m' },
  north: /*i18n*/ { id: 'North, m' },
  right: /*i18n*/ { id: 'Right of A, m' },
  up: /*i18n*/ { id: 'Up from A, m' },
} as const;

const SITE = {
  title: /*i18n*/ { id: 'The field' },
  system: /*i18n*/ { id: 'System' },
  fromA: /*i18n*/ { id: 'Measured from A' },
  field: /*i18n*/ { id: 'A to B × A to D' },
  tables: /*i18n*/ { id: 'Tables, posts' },
  panels: /*i18n*/ { id: 'Panels, power' },
  across: /*i18n*/ { id: 'A to C and B to D' },
  rowToRow: /*i18n*/ { id: 'Row to row' },
  tableToTable: /*i18n*/ { id: 'Table to table' },
  span: /*i18n*/ { id: '{low} to {high}' },
} as const;

const LEGEND = {
  corner: /*i18n*/ { id: 'Corner of the field' },
  end: /*i18n*/ { id: 'First and last post of a row' },
  endBare: /*i18n*/ { id: 'First and last corner of a row' },
  post: /*i18n*/ { id: 'Post' },
} as const;

const POSTS = {
  title: /*i18n*/ {
    id: '{count, plural, one {Table {tables}: # post} other {Table {tables}: # posts}}',
  },
  noScale: /*i18n*/ { id: 'Not to scale. Lengths in metres.' },
  section: /*i18n*/ { id: 'Post: {names}.' },
  near: /*i18n*/ { id: 'Put a post at most {size} off its point.' },
  string: /*i18n*/ { id: 'All posts of a line stand on one string.' },
  others: /*i18n*/ { id: 'The posts of table {tables} are on the next sheets.' },
} as const;

const FOOT: Readonly<Record<Presses, { readonly id: string }>> = {
  block: /*i18n*/ { id: 'Block under a post: {sizes}.' },
  share: /*i18n*/ { id: 'The posts stand on joined blocks.' },
  plate: /*i18n*/ {
    id: 'Base plate of a post: {sizes}. What is under it comes from the soil test.',
  },
  foot: /*i18n*/ { id: 'The depth in the ground comes from the soil test.' },
};

const NOTES = {
  map: /*i18n*/ { id: 'The points come from the map. A surveyor checks them on the ground.' },
  design: /*i18n*/ {
    id: 'The points come from the design. A surveyor checks them on the ground.',
  },
  pegs: /*i18n*/ { id: 'The surveyor sets two fixed pegs first, and the levels.' },
  diagonals: /*i18n*/ { id: 'Check A to C and B to D first: they are the same.' },
  corners: /*i18n*/ { id: 'A, B, C and D stand {length} outside the tables.' },
  noPin: /*i18n*/ { id: 'The site has no place on the map yet. All is measured from A.' },
  tool: /*i18n*/ { id: 'Get the east and north from a survey tool, not from a phone.' },
  same: /*i18n*/ {
    id: 'Lengths are true on the ground, and the same between two points of the list.',
  },
  more: /*i18n*/ {
    id: 'Lengths are true on the ground. Between two points of the list they read {share} more.',
  },
  less: /*i18n*/ {
    id: 'Lengths are true on the ground. Between two points of the list they read {share} less.',
  },
  noSteel: /*i18n*/ {
    id: 'The tables have no posts yet. The points of a row are the corners of its tables.',
  },
  highVoltage: /*i18n*/ { id: 'The high-voltage side is not here: your engineer draws it.' },
  bare: /*i18n*/ { id: 'Table {tables} has no posts yet: its point is its corner.' },
} as const;

const EXACT = 3;
/** A share of a length, in hundredths of a percent: 1 cm in 100 m. */
const PER_SHARE = 10_000;
const HUNDREDTHS = { maximumFractionDigits: 2 };

export function drawingSettingWords(
  t: T,
  { length, lengthUnit, unit }: DrawingFigures,
): SettingWords {
  const plain = (metres: number, digits: number) => assembled(metres.toFixed(digits));
  return {
    under: (map) => t(map ? SETTING.under : SETTING.underBare),
    part: t(SETTING.part),
    points: {
      ...{ title: t(POINTS.title), next: t(POINTS.next), name: t(POINTS.name) },
      ...{ east: t(POINTS.east), north: t(POINTS.north) },
      ...{ right: t(POINTS.right), up: t(POINTS.up) },
      metres: (metres) => plain(metres, 2),
    },
    site: {
      ...{ title: t(SITE.title), system: t(SITE.system), fromA: t(SITE.fromA) },
      ...{ field: t(SITE.field), tables: t(SITE.tables), panels: t(SITE.panels) },
      ...{ across: t(SITE.across), rowToRow: t(SITE.rowToRow) },
      tableToTable: t(SITE.tableToTable),
      utm: ({ zone, north }) => assembled(`WGS 84, UTM ${zone}${north ? 'N' : 'S'}`),
      span: (low, high) =>
        low === high ? lengthUnit(low) : t(SITE.span, { low: length(low), high: lengthUnit(high) }),
    },
    legend: {
      ...{ corner: t(LEGEND.corner), end: t(LEGEND.end) },
      ...{ endBare: t(LEGEND.endBare), post: t(LEGEND.post) },
    },
    posts: {
      title: (tables, count) => t(POSTS.title, { tables, count }),
      noScale: t(POSTS.noScale),
      exact: (metres) => plain(metres, EXACT),
      section: (names) => t(POSTS.section, { names }),
      near: (mm) => t(POSTS.near, { size: unit(mm, 'mm', { maximumFractionDigits: 0 }) }),
      string: t(POSTS.string),
      foot: (of, sizes) => t(FOOT[of], { sizes }),
      others: (tables) => t(POSTS.others, { tables }),
    },
    notes: {
      ...{ map: t(NOTES.map), design: t(NOTES.design), pegs: t(NOTES.pegs) },
      ...{ diagonals: t(NOTES.diagonals), noPin: t(NOTES.noPin), tool: t(NOTES.tool) },
      grid: (more) => {
        const hundredths = Math.round(more * PER_SHARE);
        const share = assembled(unit(Math.abs(hundredths) / 100, '%', HUNDREDTHS));
        if (hundredths === 0) return t(NOTES.same);
        return t(hundredths > 0 ? NOTES.more : NOTES.less, { share });
      },
      ...{ noSteel: t(NOTES.noSteel), highVoltage: t(NOTES.highVoltage) },
      bare: (tables) => t(NOTES.bare, { tables }),
      corners: (metres) => t(NOTES.corners, { length: lengthUnit(metres) }),
    },
  };
}
