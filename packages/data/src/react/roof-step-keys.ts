import {
  KEY_MOVE_M,
  KEY_TURN_DEGREES,
  type MeasurementSystem,
  type RoofFacts,
  type RoofStepEvent,
  type RoofStepState,
  roofMiddle,
  type StudioDocument,
} from '@raylinea/domain';
import type { RefObject } from 'react';
import type { RoofMoves } from './roof-step-view';

/**
 * The roof step's keys: the arrows move or turn the picked roof, each press one change, and Delete
 * takes away what is picked.
 */
export function keyMoves(
  act: (event: RoofStepEvent) => void,
  step: RefObject<RoofStepState>,
  design: () => StudioDocument | undefined,
  units: MeasurementSystem,
  facts: RoofFacts,
  removeLine: () => void,
): Pick<RoofMoves, 'nudgeRoof' | 'deletePicked'> {
  return {
    nudgeRoof: (roof, kind, x, y) => {
      const corners = design()?.roofs[roof]?.corners;
      if (corners === undefined || (kind === 'turn' && x === 0)) return;
      const middle = roofMiddle(corners);
      const { east, north } = middle;
      if (kind === 'move') {
        act({ kind: 'grab', grip: { kind, roof }, at: middle, system: units, magnet: false });
        act({ kind: 'drag', at: { east: east + x * KEY_MOVE_M, north: north + y * KEY_MOVE_M } });
      } else {
        // Right turns clockwise, left anticlockwise, one degree a press.
        const turn = (-x * KEY_TURN_DEGREES * Math.PI) / 180;
        const at = { east: east + 1, north };
        act({ kind: 'grab', grip: { kind, roof }, at, system: units, magnet: false });
        act({ kind: 'drag', at: { east: east + Math.cos(turn), north: north + Math.sin(turn) } });
      }
      act({ kind: 'release' });
    },
    deletePicked: () => {
      const held = step.current.kind === 'idle' ? step.current : null;
      if (held?.stairs === true) act({ kind: 'remove_stairs' });
      else if (held?.line != null) removeLine();
      else if (held?.picked != null) act({ kind: 'remove_corner' });
      else act({ kind: 'delete_roof', facts });
    },
  };
}
