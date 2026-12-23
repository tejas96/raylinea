import type { PanelPlan } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import { memo } from 'react';

type Ring = readonly GroundPoint[];

/** Centimetres are enough for a picture two fingers wide, and keep its path short. */
const at = (point: GroundPoint) => `${point.east.toFixed(2)} ${(-point.north).toFixed(2)}`;
const ringOf = (ring: Ring) => `M${ring.map(at).join('L')}Z`;
const pathOf = (rings: readonly Ring[]) => rings.map(ringOf).join('');

/**
 * The person's own roofs from above, with the panels on them: what each picture of the
 * card shows. Every panel of a picture is one path, so a roof of hundreds draws as fast as one of ten.
 */
export const StudioPanelsPlan = memo(function StudioPanelsPlan({
  plan,
  lit = [],
  panels,
  free = [],
  pale = [],
}: {
  plan: PanelPlan;
  /** The side of the roof this picture is about. */
  lit?: readonly Ring[];
  panels: readonly Ring[];
  /** The places past the panels on offer. */
  free?: readonly Ring[];
  /** The panels that stay as they are, beside the ones this picture is about. */
  pale?: readonly Ring[];
}) {
  const { west, east, south, north } = plan.box;
  const raised = plan.roofs.filter((roof) => roof.raised).map((roof) => roof.corners);
  const opens = plan.things.filter((thing) => thing.opens).map((thing) => thing.corners);
  const solid = plan.things.filter((thing) => !thing.opens).map((thing) => thing.corners);
  return (
    <svg
      className="hg-panels-plan"
      viewBox={`${west} ${-north} ${east - west} ${north - south}`}
      aria-hidden="true"
    >
      <path data-is="roof" d={pathOf(plan.roofs.map((roof) => roof.corners))} />
      {plan.faces.length === 0 ? null : <path data-is="face" d={pathOf(plan.faces)} />}
      {lit.length === 0 ? null : <path data-is="lit" d={pathOf(lit)} />}
      {raised.length === 0 ? null : <path data-is="raised" d={pathOf(raised)} />}
      {opens.length === 0 ? null : <path data-is="opens" d={pathOf(opens)} />}
      {free.length === 0 ? null : <path data-is="free" d={pathOf(free)} />}
      {pale.length === 0 ? null : <path data-is="pale" d={pathOf(pale)} />}
      {solid.length === 0 ? null : <path data-is="solid" d={pathOf(solid)} />}
      {/* A raised row stands over the things: nothing hides a panel. */}
      {panels.length === 0 ? null : <path data-is="panels" d={pathOf(panels)} />}
    </svg>
  );
});
