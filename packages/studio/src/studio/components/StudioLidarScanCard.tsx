'use client';
import type { LidarScanCard, StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { type FocusAfter, landFocusOn, useFormat } from '@raylinea/ui';
import { type Ref, useId } from 'react';
import { StudioPanelHead } from './StudioPanelHead';

/**
 * A scan building no roof is drawn on, tapped in LiDAR: a small card at the foot with
 * its height from the ground as the scan reads it — one where one roof plane fits it, else its low
 * and high, as a sloped roof's sheet says — read only, drawn as LiDAR's roof sheet is.
 */
export function StudioLidarScanCard({
  footRef,
  card,
  studio,
  words,
  map,
}: {
  footRef: Ref<HTMLDivElement> | null;
  card: LidarScanCard;
  studio: StudioScreen;
  words: StudioCanvasWords;
  /** The map, where focus goes when the card closes. */
  map: FocusAfter;
}) {
  const title = useId();
  const format = useFormat();
  const heightOf = (metres: number) => format.roofHeight(metres, studio.units);
  const close = () => {
    studio.lidar.moves.closeScan();
    landFocusOn(map);
  };
  return (
    <div ref={footRef} className="hg-lidar-sheet">
      <section
        className="hg-studio-glass hg-studio-view-panel hg-lidar-move"
        aria-labelledby={title}
      >
        <div className="hg-lidar-move-head">
          <StudioPanelHead
            id={title}
            title={words.lidarScanBuilding}
            closeLabel={words.sheetClose}
            onClose={close}
          />
        </div>
        <div className="hg-lidar-move-body hg-lidar-part">
          {card.read?.kind === 'range' ? (
            <p className="hg-lidar-stack">
              <span>{words.lidarCardHeight}</span>
              <span>
                {words.lidarScanRange(heightOf(card.read.lowM), heightOf(card.read.highM))}
              </span>
            </p>
          ) : (
            <dl className="hg-lidar-facts">
              <dt>{words.lidarCardHeight}</dt>
              <dd>{card.read === null ? words.lidarCardNoRoof : heightOf(card.read.heightM)}</dd>
            </dl>
          )}
        </div>
      </section>
    </div>
  );
}
