/**
 * The words of the design studio's tables. The studio is its own app now, in its own repository, and
 * the running product still reads and writes these tables, so they stay as they are until a release
 * drops them. No other package here knows these words, so they stand in this one file; it goes with
 * the tables.
 */
export const DESIGN_MOUNTS = ['roof', 'ground'] as const;
export const DESIGN_STATUSES = ['draft'] as const;
export const DESIGN_PICTURE_KINDS = ['photo', 'drone', 'plan'] as const;
export const DESIGN_PICTURE_STATES = ['reading', 'ready', 'refused'] as const;
export const DESIGN_PICTURE_REFUSALS = ['broken', 'no_lines'] as const;
export const DESIGN_PICTURE_FILE_ROLES = ['piece', 'lines'] as const;
export const DESIGN_SIGN_KINDS = ['steel', 'electric'] as const;
export const SIGN_OFF_DECISIONS = ['approved', 'returned', 'taken_back'] as const;
export const COAST_LEVELS = ['fine', 'coarse'] as const;
export const STEEL_NAME_MAX = 60;
/** On the person's account: the drawing helpers they turned off, and how they set a number. */
export const STUDIO_HELPERS = ['square', 'line_up', 'buildings'] as const;
export const NUMBER_ENTRIES = ['slider', 'box'] as const;
