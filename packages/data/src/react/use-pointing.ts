import {
  type GroundPoint,
  houseTopAt,
  type ScreenPoint,
  type SiteLineUp,
  type StepInHand,
  type StudioView,
  showsSteel,
} from '@raylinea/domain';
import type { SiteGrids } from '@raylinea/domain/studio-kernel';
import type { PanelsDrawn } from './panels-drawn';
import { type PointedScene, pointedAt } from './pointed-at';
import { useStableMoves } from './stable-moves';
import type { SteelPartsDrawn } from './steel-drawn';
import type { PointingLine, SteelScreenOf, StudioPointing } from './studio-pointing';

export function usePointing({
  step,
  view,
  panels,
  steel,
  scan,
  ...stands
}: Pick<PointedScene, 'document' | 'scene' | 'things'> & {
  readonly step: StepInHand;
  readonly view: StudioView;
  readonly panels: PanelsDrawn;
  readonly steel: SteelPartsDrawn | null;
  readonly scan: {
    readonly on: boolean;
    readonly grids: SiteGrids | null;
    readonly lineUp: SiteLineUp;
  };
}): StudioPointing {
  return useStableMoves({
    houseTopAt: (at: GroundPoint) => houseTopAt(stands.scene, at),
    pointedAt: (line: PointingLine, screenOf: SteelScreenOf, on: ScreenPoint) =>
      pointedAt(
        {
          ...stands,
          rows: panels.hand === null ? panels.rows : [...panels.rows, panels.hand.row],
          steel: showsSteel(step) ? steel : null,
          scan:
            scan.on && view !== 'top' && scan.grids !== null
              ? { grids: scan.grids, lineUp: scan.lineUp }
              : null,
        },
        line,
        screenOf,
        on,
      ),
  });
}
