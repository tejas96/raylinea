import { WALK_PART_NAMES, type WalkPartName } from './steel-walks-count';

/** The name of each part of a walkway where a line of the BOM is stored or sent: a small word, as every name there. */
const WALK_PART_WORDS = {
  metres: 'metres',
  gratings: 'gratings',
  stringerBars: 'stringer_bars',
  brackets: 'brackets',
  posts: 'posts',
  hangers: 'hangers',
  shortRails: 'short_rails',
  screws: 'screws',
  clamps: 'clamps',
  hookBolts: 'hook_bolts',
  clips: 'clips',
  steps: 'steps',
  railM: 'rail_m',
  railPosts: 'rail_posts',
  toeM: 'toe_m',
  gates: 'gates',
  ladders: 'ladders',
  stairs: 'stairs',
  bridges: 'bridges',
  kg: 'kg',
} as const satisfies Readonly<Record<WalkPartName, Lowercase<string>>>;
export type WalkPartWord = (typeof WALK_PART_WORDS)[WalkPartName];

export const walkPartWord = (part: WalkPartName): WalkPartWord => WALK_PART_WORDS[part];

const PARTS_OF_WORDS = new Map<WalkPartWord, WalkPartName>(
  WALK_PART_NAMES.map((part) => [WALK_PART_WORDS[part], part]),
);

/** The part of its word. */
export function walkPartOf(word: WalkPartWord): WalkPartName {
  const part = PARTS_OF_WORDS.get(word);
  if (part === undefined) throw new Error(`No part of a walkway is called ${word}.`);
  return part;
}
