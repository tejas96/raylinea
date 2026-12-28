import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { DocumentAudience, PagedDocumentWords, PageGeometry } from './PagedDocument.types';
import { COLUMN_GAP, FOOT_H, HEAD_H } from './page-geometry';

interface DocumentSheetProps {
  geometry: PageGeometry;
  /** 0-based. The sheet prints `index + 1`. */
  index: number;
  count: number;
  label: TranslatedText;
  head: ReactNode;
  audience: DocumentAudience;
  footNote: ReactNode;
  footText: TranslatedText;
  words: Pick<PagedDocumentWords, 'sheetName' | 'internalCopy'>;
  /** The document's own foot, in place of the running head and the foot; `null` without one. */
  sheetFoot: ReactNode;
  /** The columns of the flow. */
  children: ReactNode;
}

/**
 * One emitted sheet at real paper size. print.css puts one sheet on one page by this class: never
 * `hg-sheet`, which is the sheet that opens over a screen and is fixed to its foot. The head, foot and flow gap take their heights from the
 * same constants the cut measures against; a second copy of those numbers in CSS would let the
 * layout and the arithmetic disagree.
 */
export function DocumentSheet({
  geometry,
  index,
  count,
  label,
  head,
  audience,
  footNote,
  footText,
  words,
  sheetFoot,
  children,
}: DocumentSheetProps) {
  return (
    <section
      className="hg-paged-document-sheet"
      data-paper=""
      data-screen-label={`Sheet ${index + 1}`}
      aria-label={words.sheetName(label, index + 1, count)}
      style={{
        width: geometry.width,
        height: geometry.height,
        padding: `${geometry.margin.top}px ${geometry.margin.right}px ${geometry.margin.bottom}px ${geometry.margin.left}px`,
      }}
    >
      {sheetFoot === null && (
        <div className="hg-paged-document-head" style={{ height: HEAD_H }}>
          <span className="hg-paged-document-head-title">{head}</span>
          {audience === 'internal' && (
            <span className="hg-paged-document-head-internal">{words.internalCopy}</span>
          )}
        </div>
      )}
      <div className="hg-paged-document-columns" style={{ gap: COLUMN_GAP }}>
        {children}
      </div>
      {sheetFoot ?? (
        <div className="hg-paged-document-foot" style={{ height: FOOT_H }}>
          <span className="hg-paged-document-foot-note">{footNote}</span>
          {/* COUNTED. `count` is sheets.length; there is no second number to disagree. */}
          <span className="hg-paged-document-foot-number">{footText}</span>
        </div>
      )}
    </section>
  );
}
