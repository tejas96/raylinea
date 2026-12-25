import type { TranslatedText } from '@raylinea/contracts';
import type { SteadyStudio } from '@raylinea/data/react';
import type { NoWallWhy, RoofBar, StudioView } from '@raylinea/domain';
import type { RoofWordsShown, StudioCanvasWords } from '@raylinea/i18n';

/** What the roofs' moment is chosen from. */
export interface RoofStatusFacts {
  readonly studio: SteadyStudio;
  readonly view: StudioView;
  readonly words: StudioCanvasWords;
  /** The corner held is crowded by another on the screen. */
  readonly crowded: boolean;
  /** Where another roof takes the picked roof's side, so it has no parapet there; else `null`. */
  readonly noWall: NoWallWhy | null;
}

/** What a roof became as it closed: the top view's card says it, with its chips. */
const KIND_SAID: ReadonlySet<string> = new Set(['closed', 'made', 'cut', 'joined']);

/**
 * A moment's words in the bar, once a roof stands: a refusal, what an act just did, or why the
 * picked roof has no parapet where another roof takes its side. `null` at rest: the bar never
 * names a roof, its area or the count, which Roofs holds.
 */
export function roofsMoment(
  bar: Extract<RoofBar, { kind: 'roofs' }>,
  facts: RoofStatusFacts,
  shown: RoofWordsShown,
): TranslatedText | null {
  const { words, studio } = facts;
  if (bar.live !== null) return words.editRefusal(bar.live, shown);
  const dragging = studio.job === 'dragging' || studio.job === 'moving';
  if (facts.crowded && dragging) return words.dragCrowded;
  // What a roof became is the top view's card; in 3D it has no chips and says nothing.
  if (facts.view !== 'top' && bar.said !== null && KIND_SAID.has(bar.said.kind)) return null;
  // A roof picked with nothing more to say: where another roof takes its side, the line says why
  // it has no parapet there.
  const taken = bar.picked === null ? null : facts.noWall;
  if (bar.said === null && bar.sizing === null && taken !== null) return words.noWallWhy(taken);
  return words.roofLine(bar.said, bar.sizing, shown);
}
