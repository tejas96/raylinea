import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import { OverlayClose } from '../Sheet/OverlayClose';
import type { OverlayStatus } from '../Sheet/Sheet.types';
import { StatusChip } from '../StatusChip/StatusChip';

interface PanelHeaderProps {
  /** Leading node, usually an IconCircle or Avatar. */
  leading?: ReactNode;
  closeLabel: TranslatedText;
  onClose?: () => void;
  overline?: TranslatedText;
  /** The scroll shadow — luminance, never a divider line. */
  scrolled: boolean;
  showClose: boolean;
  status?: OverlayStatus;
  /** Words, or a job ID, coordinates, an invoice number. */
  subtitle?: string;
  title?: string;
  titleId: string;
}

/** The panel's sticky header: a leading node, the heading block and the 44×44 dismissal. */
export function PanelHeader({
  leading,
  closeLabel,
  onClose,
  overline,
  scrolled,
  showClose,
  status,
  subtitle,
  title,
  titleId,
}: PanelHeaderProps) {
  return (
    <div className="hg-detail-panel-header" data-scrolled={scrolled ? 'true' : 'false'}>
      <div className="hg-detail-panel-lead">
        {leading}
        <div className="hg-detail-panel-heading">
          {overline === undefined ? null : (
            <div className="hg-detail-panel-overline hg-overline">{overline}</div>
          )}
          {title === undefined ? null : (
            <div className="hg-overlay-title-line">
              <h2 className="hg-detail-panel-title" id={titleId}>
                {title}
              </h2>
              {status === undefined ? null : (
                <StatusChip
                  status={status.label}
                  label={status.label}
                  tone={status.tone}
                  density="functional"
                />
              )}
            </div>
          )}
          {subtitle === undefined ? null : (
            <div className="hg-detail-panel-subtitle">{subtitle}</div>
          )}
        </div>
      </div>
      {showClose ? <OverlayClose label={closeLabel} offset="sheet" onClick={onClose} /> : null}
    </div>
  );
}
