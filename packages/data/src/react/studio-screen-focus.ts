import {
  type FocusJob,
  type FocusParts,
  focusOf,
  type StepInHand,
  type StudioView,
  studioJobOf,
  type UndoSlots,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { StudioSaveState } from './studio-save-queue';

/** The studio's facts that focus mode reads. */
export interface StudioFocusFacts {
  readonly job: FocusJob;
  readonly open: {
    readonly roofs: boolean;
    readonly sheet: boolean;
    readonly picture: boolean;
    /** The picture panel: on a phone it opens at the foot. */
    readonly menu: boolean;
    /** The line-up sheet, or its Match a corner; `null` while closed. */
    readonly lining: 'sheet' | 'match' | null;
  };
  readonly view: StudioView;
  readonly canEdit: boolean;
  readonly hasRoof: boolean;
  readonly saving: StudioSaveState;
  readonly slots: UndoSlots;
  readonly lidar: boolean;
  /** The time strip is open, and whether LiDAR holds it so (`lidarHoldsStrip`). */
  readonly sunOpen: boolean;
  readonly sunHeld: boolean;
  /** Something of LiDAR's holds a phone's foot alone (`lidarHoldsFoot`). */
  readonly lidarFoot: boolean;
  /** The road view: closed, beside the design or big; `null` where it is not offered. */
  readonly road: 'closed' | 'beside' | 'big' | null;
  /** The step in hand: the Objects step keeps only its own tools. */
  readonly step: StepInHand;
  /** The Objects step shows the roofs' edge lengths (Dims). */
  readonly objectsLengths: boolean;
  /** Something of the Panels step stands open at the foot. */
  readonly panelsFoot: boolean;
  /** Something of it stands open beside its tool: at a phone's foot it takes the tools' place. */
  readonly panelsBeside: boolean;
  /** Measure is the job in hand. */
  readonly measuring: boolean;
}

/**
 * Which parts the studio shows (focus mode, part b): the roof step's job, what is open
 * over it, the view and LiDAR, on a phone-width screen or a wider one.
 */
export function studioFocusOf(input: StudioFocusFacts): (phone: boolean) => FocusParts {
  const { saving } = input;
  return (phone) =>
    focusOf({
      // A drawing left in hand waits for the Roof step: it takes no part from another step.
      // Beside its button a panel moves nothing else; at a phone's foot it takes the tools' place.
      job: studioJobOf(input.step === 'roof' ? input.job : 'looking', {
        ...input.open,
        menu: phone && input.open.menu,
        lineUp: input.open.lining,
      }),
      view: input.view,
      phone,
      canEdit: input.canEdit,
      hasRoof: input.hasRoof,
      slots: input.slots,
      lidar: input.lidar,
      sunOpen: input.sunOpen,
      sunHeld: input.sunHeld,
      lidarFoot: input.lidarFoot,
      road: input.road,
      step: input.step,
      objectsLengths: input.objectsLengths,
      panelsFoot: input.panelsFoot || (phone && input.panelsBeside),
      measuring: input.measuring,
      saveAsks: saving.kind !== 'saved' && saving.kind !== 'saving',
    });
}

/** The studio's focus, the same function while none of its facts changed. */
export function useStudioFocus(facts: StudioFocusFacts): (phone: boolean) => FocusParts {
  const { job, open, view, canEdit, hasRoof, saving, slots, lidar, sunOpen, sunHeld } = facts;
  const { lidarFoot, road, step, objectsLengths, panelsFoot, panelsBeside, measuring } = facts;
  const { roofs, sheet, picture, menu, lining } = open;
  return useMemo(
    () =>
      studioFocusOf({
        job,
        open: { roofs, sheet, picture, menu, lining },
        view,
        canEdit,
        hasRoof,
        saving,
        slots,
        lidar,
        sunOpen,
        sunHeld,
        lidarFoot,
        road,
        step,
        objectsLengths,
        panelsFoot,
        panelsBeside,
        measuring,
      }),
    [
      objectsLengths,
      panelsFoot,
      panelsBeside,
      measuring,
      job,
      roofs,
      sheet,
      picture,
      menu,
      lining,
      view,
      canEdit,
      hasRoof,
      saving,
      slots,
      lidar,
      sunOpen,
      sunHeld,
      lidarFoot,
      road,
      step,
    ],
  );
}
