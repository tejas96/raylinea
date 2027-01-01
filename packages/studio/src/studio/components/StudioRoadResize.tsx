'use client';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable } from '@raylinea/ui';
import { type RoadBoxSized, useRoadBoxSize } from '../hooks/use-road-box-size';

/**
 * The grip that sizes one of the road view's small boxes: a dot on the corner
 * away from where the box is held — a handle on the top edge of a phone's foot box. It stands in a
 * frame that takes the box's own place and size on the studio's grid, over the box and clear of what
 * the box cuts off, so most of its target lies outside the box: the provider's marks in the photo's
 * corners stay in reach.
 */
export function StudioRoadResize({
  box,
  phone,
  words,
}: {
  box: RoadBoxSized;
  /** An upright phone: its small design keeps its own size. */
  phone: boolean;
  words: StudioCanvasWords;
}) {
  const size = useRoadBoxSize(box, phone);
  return (
    <div ref={size.holder} className="hg-road-size" data-road-part="size" data-box={box}>
      <span className="hg-road-size-grip" {...size.acts}>
        <Pressable
          className="hg-road-size-hit"
          accessibilityLabel={box === 'small' ? words.roadDesignResize : words.roadResize}
          ripple="none"
        >
          <span className="hg-road-grip-dot hg-road-size-dot" />
        </Pressable>
      </span>
    </div>
  );
}
