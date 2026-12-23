import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import { useFormat } from '../MarketProvider/market-context';
import { DocumentItemsBand, DocumentSectionsBand, DocumentTranchesBand } from './DocumentBands';
import { DocumentBandHeader, DocumentCover, DocumentFooter } from './DocumentHeader';
import { shownBands } from './DocumentPreview.logic';
import type { DocumentPreviewProps } from './DocumentPreview.types';
import { DOCUMENT_DESIGN_WIDTH } from './DocumentPreview.types';
import { DocumentTermsBand } from './DocumentTerms';
import { bandFails, resolveDocument } from './document-model';
import { useSheetHeight } from './use-sheet-height';

/** Per-instance geometry and the gated brand colours ride into DocumentPreview.css. */
type CssVars = CSSProperties & Record<`--${string}`, string>;

type WebDocumentPreviewProps = DocumentPreviewProps & {
  className?: string;
  style?: CSSProperties;
};

/** A content fit's window takes the MEASURED sheet times the scale: CSS scaling leaves layout unscaled. */
function windowVars(
  doc: ReturnType<typeof resolveDocument>,
  contentHeight: number | undefined,
): CssVars {
  if (doc.sheetHeight !== undefined) {
    return {
      '--hg-doc-sheet-height': `${doc.sheetHeight}px`,
      '--hg-doc-window-height': `${doc.sheetHeight * doc.scale}px`,
    };
  }
  return contentHeight === undefined
    ? {}
    : { '--hg-doc-window-height': `${contentHeight * doc.scale}px` };
}

function sheetVars(
  doc: ReturnType<typeof resolveDocument>,
  contentHeight: number | undefined,
  style: CSSProperties | undefined,
): CssVars {
  return {
    '--hg-doc-width': `${doc.width}px`,
    '--hg-doc-design-width': `${DOCUMENT_DESIGN_WIDTH}px`,
    '--hg-doc-scale': `${doc.scale}`,
    '--hg-doc-brand': doc.brandHex,
    '--hg-doc-band-text': doc.bandTextColor,
    '--hg-doc-ink': doc.ink,
    '--hg-doc-rule-opacity': doc.ruleOpaque ? '1' : '0.55',
    ...windowVars(doc, contentHeight),
    ...style,
  };
}

/**
 * The customer-facing document, drawn with the tenant's brand — the subject a settings screen's
 * `PreviewFrame` hosts.
 *
 * It is ONE OF THE TWO SURFACES that carry the tenant's brand, not the boundary of tenant branding; the other
 * is the customer-link page, scoped by `CustomerSurface`. What both have in common is that the
 * operator application is never restyled.
 *
 * FRAMING IS NOT ITS JOB. `width` still works standalone, but the scaling, cropping, caption and
 * non-interactive guarantee of a preview belong to `PreviewFrame`. Pass no `caption` inside one.
 *
 * It shares the contrast maths with `CustomerSurface`, so the two never disagree about which
 * text colour the header takes — and when a colour can't carry text it previews the honest
 * consequence (white header, brand rule) instead of a flattering mock.
 */
export function DocumentPreview({ className, style, ...props }: WebDocumentPreviewProps) {
  const doc = resolveDocument(props, useFormat());
  const bands = shownBands(doc);
  const captionNote = doc.bandOk ? undefined : doc.bandFailsNote;
  const [sheetRef, contentHeight] = useSheetHeight(doc.sheetHeight === undefined);

  return (
    <figure
      className={classNames('hg-doc', className)}
      style={sheetVars(doc, contentHeight, style)}
    >
      {/* Paper is light in every scheme, as it prints (`[data-paper]`). */}
      <div className="hg-doc-window" data-paper="">
        <div ref={sheetRef} className="hg-doc-sheet">
          <DocumentBandHeader doc={doc} />
          {bands.cover ? <DocumentCover doc={doc} /> : null}
          <div className="hg-doc-body">
            {bands.items ? <DocumentItemsBand doc={doc} /> : null}
            {bands.sections ? <DocumentSectionsBand doc={doc} /> : null}
            {bands.tranches ? <DocumentTranchesBand doc={doc} /> : null}
            {bands.terms ? (
              <DocumentTermsBand
                title={doc.termsTitle}
                value={props.terms}
                logoSrc={doc.logoSrc}
                logoLabel={doc.logoLabel}
                emptyText={doc.termsEmptyText}
              />
            ) : null}
          </div>
          <DocumentFooter doc={doc} />
        </div>
      </div>
      {doc.caption === undefined ? null : (
        <figcaption className="hg-doc-caption">
          {doc.caption}
          {captionNote === undefined ? null : (
            <span className="hg-doc-caption-note">{captionNote}</span>
          )}
        </figcaption>
      )}
    </figure>
  );
}

/** Does this colour force the white-header consequence? A frame's `note` can say so above the sheet. */
DocumentPreview.bandFails = bandFails;
