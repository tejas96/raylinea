import {
  type FormatPack,
  type History,
  historyAfter,
  panelsReadable,
  type StudioDocument,
  steelReadable,
  type WiringRules,
  wiringReadable,
  wiringRulesOf,
} from '@raylinea/domain';
import type { SteelBayQuestion } from './steel-held-ask';

/**
 * One change of the design; `false` where nothing was written: refused (a reader, the save's size, a
 * limit, a question still waiting) or nothing to do. `make` gives the design after it: `null` refuses it
 * as past a limit, and only then does the person hear the design is full; with nothing to do it gives
 * the design as it is, and nothing is said. `rules`: what the strings on the panels are cut by, for a
 * change that takes a panel, adds one or numbers them anew (`T-M05-006`). `asks`: a question the step
 * asks of the change itself — it is shown, and saved only with its answer (`steel-held.ts`).
 */
export type PanelsCommit = (
  make: (now: StudioDocument, rules: WiringRules) => StudioDocument | null,
  asks?: SteelBayQuestion,
) => boolean;

/** A person's change of the whole design, with the question the step asks of it itself, if any. */
export type DesignChange = (next: History<StudioDocument>, asks?: SteelBayQuestion) => boolean;

/** The part of the design a step changes: the panels, the steel, or the wiring. */
type StepPart = 'panels' | 'steel' | 'wiring';

/**
 * The part as a person sees it: who set a number changes nothing on the screen. Of the wiring it does: a
 * string or a place that is now a person's own stays when the roof is shared anew.
 */
const seen = (document: StudioDocument, part: StepPart): string =>
  JSON.stringify(document[part] ?? null, (key, value) =>
    key === 'setBy' && part !== 'wiring' ? undefined : value,
  );

/** Only the part was made anew, and it is what it was: a slider moved and put back. */
const sameSeen = (was: StudioDocument, next: StudioDocument, part: StepPart): boolean =>
  (Object.keys(next) as (keyof StudioDocument)[]).every(
    (key) => key === part || was[key] === next[key],
  ) && seen(was, part) === seen(next, part);

/**
 * Each yes, each release of a hand is one change, one Undo step (`T-M05-004`, `T-M05-005`): the
 * Panels step's, and with `part` the Structure step's.
 */
export const panelsCommitOf =
  (
    context: {
      readonly latest: { readonly current: History<StudioDocument> | null };
      readonly change: DesignChange;
      readonly formats: Pick<FormatPack, 'wiring' | 'proposal'>;
      /** A change past a limit of the design: it is full. */
      readonly setFull: (full: boolean) => void;
    },
    part: StepPart = 'panels',
  ): PanelsCommit =>
  (make, asks) => {
    const at = context.latest.current;
    if (at === null) return false;
    const made = make(at.present, wiringRulesOf(context.formats));
    const reads =
      made !== null && panelsReadable(made) && steelReadable(made) && wiringReadable(made);
    const next = reads ? made : null;
    context.setFull(next === null);
    if (next === null || next === at.present) return false;
    return sameSeen(at.present, next, part) || context.change(historyAfter(at, next), asks);
  };
