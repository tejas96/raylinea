import type { DrawnSheet } from '@raylinea/domain';
import type { DrawingsPaperAsk, DrawingsPaperScreen } from './drawings-view';

/** Whether two presses are for the same thing: each sheet has a picture of its own. */
export const isSameAsk = (one: DrawingsPaperAsk, other: DrawingsPaperAsk): boolean =>
  one.use === 'png' && other.use === 'png'
    ? one.sheet.code === other.sheet.code && one.sheet.part === other.sheet.part
    : one.use === other.use;

/** Where the last press stands, for one who looks at `sheet`, or at none: the end of a picture is told on its own sheet. */
export function pressSeenOn(
  out: DrawingsPaperScreen['out'],
  sheet: Pick<DrawnSheet, 'code' | 'part'> | undefined,
): DrawingsPaperScreen['out'] {
  if (out.kind === 'idle' || out.kind === 'making' || out.ask.use !== 'png') return out;
  const isOwn = sheet !== undefined && isSameAsk(out.ask, { use: 'png', sheet });
  return isOwn ? out : { kind: 'idle' };
}
