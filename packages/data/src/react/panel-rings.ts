import type { ModelPoint, RoofScene, StudioDocument } from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';
import { rowsStanding } from './panels-shown';

const HALF = 0.5;

/** Each panel of a row, its corners in turn. */
export const panelRingsIn = ({ model, size }: PanelRowShown): readonly (readonly ModelPoint[])[] =>
  model.panels.flatMap(({ at, side }) => {
    const ways = model.sides[side];
    if (ways === undefined) return [];
    const { along, up } = ways;
    const corner = (a: number, u: number): ModelPoint => ({
      east: at.east + along.east * a * size.alongM + up.east * u * size.upM,
      north: at.north + along.north * a * size.alongM + up.north * u * size.upM,
      up: at.up + along.up * a * size.alongM + up.up * u * size.upM,
    });
    return [[corner(-HALF, -HALF), corner(HALF, -HALF), corner(HALF, HALF), corner(-HALF, HALF)]];
  });

/** Round every panel placed: what the steps before the Panels step show of them. */
export const panelRingsOf = (shown: StudioDocument | null, scene: RoofScene) =>
  rowsStanding(shown, scene).flatMap(panelRingsIn);
