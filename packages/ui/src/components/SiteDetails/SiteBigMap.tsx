import { useRef } from 'react';
import { Text } from '../../primitives/Text/Text';
import { useOverlay } from '../../primitives/use-overlay';
import { Dialog, DialogScreen } from '../../shadcn/dialog';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { MapSurface } from '../MapSurface/MapSurface';
import { SITE_PIN_PLACEMENT, type SiteBigMapProps, sitePinOf } from './SiteDetails.logic';
import './SiteBigMap.css';

/**
 * The bigger map: the same map and pin on the whole screen, for a sure pick, with the way back at
 * its top, and the pin's figure beside *Use this point* at its foot. The way back and Esc leave the
 * pin as it stood; either way out returns the focus to the button that opened it.
 */
export function SiteBigMap({ form, pin, map, words, opener }: SiteBigMapProps) {
  const layer = useRef<HTMLDivElement>(null);
  return (
    <Dialog {...useOverlay(true, map.onBack)}>
      <DialogScreen
        ref={layer}
        initialFocus={layer}
        // Named, for Safari gives a pressed button no focus to go back to.
        finalFocus={opener}
        aria-label={words.pinLabel[form.mount]}
        className="hg-site-bigmap"
      >
        <MapSurface
          className="hg-site-bigmap-surface"
          read={map.read}
          words={words.map}
          placement={SITE_PIN_PLACEMENT}
          pin={sitePinOf(form.mount, words)}
          controls={false}
          /* No height of its own: SiteBigMap.css makes it the screen's. */
          height={0}
          radius={0}
          overlay={
            <div className="hg-site-bigmap-bar">
              {pin === null ? null : (
                <span className="hg-site-bigmap-figure">
                  <Text variant="body-sm" color="primary">
                    {pin}
                  </Text>
                </span>
              )}
              <Button
                variant="primary"
                size="md"
                iconRight={<ShellGlyph name="check" size="md" tone="inverse" />}
                onClick={map.onUse}
              >
                {words.usePoint}
              </Button>
            </div>
          }
        >
          {map.tiles}
        </MapSurface>
        <div className="hg-site-bigmap-top">
          <IconButton label={words.closeMap} onClick={map.onBack}>
            <ShellGlyph name="chevron-left" size="md" tone="primary" />
          </IconButton>
          <div className="hg-site-bigmap-tip">
            <Text variant="caption" color="primary">
              {words.pinHint}
            </Text>
          </div>
        </div>
      </DialogScreen>
    </Dialog>
  );
}
