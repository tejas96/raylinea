import type { StudioDocument, WiringStepState } from '@raylinea/domain';
import type { StepsInHand } from './use-step-in-hand';

/** The steps that show the inverters and batteries where they stand: they cast their shade, and a row or a thing may meet one. */
const BOXES_SHOW: ReadonlySet<StepsInHand['step']> = new Set([
  'objects',
  'panels',
  'structure',
  'result',
]);

/** What the studio says of the step in hand and of the person at it. */
export interface WiringPlace {
  readonly steps: StepsInHand;
  readonly document: StudioDocument | null;
  readonly editable: boolean;
  readonly lidarOn: boolean;
  /** The step in hand says what the panels give in a year, less what the cables lose. */
  readonly yearRead: boolean;
  /** The Result step asks what there is to check: a person there may sign. */
  readonly signing: boolean;
}

/** What of the wiring the step in hand shows. */
export function shownIn(
  { steps, document, editable: may, lidarOn, signing, yearRead }: WiringPlace,
  state: WiringStepState,
  /** Panels laid anew left no string of the one that stands: it is offered as the first one was. */
  bare: boolean,
) {
  const here = steps.step === 'wiring';
  const editable = may && !lidarOn;
  const wired = document?.wiring !== undefined;
  const panelled = (document?.panels?.rows.length ?? 0) > 0;
  /** The step is in hand, and there are panels to wire: with none its parts open nothing. */
  const wires = here && panelled;
  const inHere = wires && !lidarOn;
  const offering = inHere && editable && (state.renewing || ((!wired || bare) && !state.declined));
  const plain = wired && BOXES_SHOW.has(steps.step);
  const shown = wired && steps.step === 'result';
  const counts = shown || (wired && yearRead);
  /** With no panels Wiring and Result show the bare house: a case on its wall wires nothing. */
  const bareHouse = !panelled && (here || steps.step === 'result');
  const signed = shown && signing;
  return {
    here,
    editable,
    wired,
    plain,
    shown,
    counts,
    signed,
    wires,
    inHere,
    offering,
    bareHouse,
  };
}
